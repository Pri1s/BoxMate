import asyncio
import unittest
from unittest.mock import patch

import match as match_module
from match import Match

FAST = {"COUNTDOWN_MS": 0, "MOVE_WINDOW_MS": 20, "NETWORK_GRACE_MS": 20, "RESULT_PAUSE_MS": 0}


class FakeSocket:
    def __init__(self):
        self.inbox = asyncio.Queue()

    async def send_json(self, msg):
        self.inbox.put_nowait(msg)

    async def next(self):
        return await asyncio.wait_for(self.inbox.get(), 1)


class MatchTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        for patcher in (
            patch.multiple(match_module, **FAST),
            patch.object(match_module.random, "randrange", return_value=0),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)
        self.a, self.b = FakeSocket(), FakeSocket()
        self.match = Match(self.a, self.b)
        self.addCleanup(self.match.stop)

    async def start(self):
        await self.match.handle(self.a, {"type": "ready"})
        self.assertEqual(await self.b.next(), {"type": "opponent-ready"})
        await self.match.handle(self.b, {"type": "ready"})

    async def move(self, ws, turn, direction):
        await self.match.handle(ws, {"type": "move", "turn": turn, "direction": direction})

    async def play_turn(self, a, b):
        turn = await self.a.next()
        await self.b.next()
        await self.move(self.a, turn["turn"], a)
        await self.move(self.b, turn["turn"], b)
        return await self.a.next(), await self.b.next()

    async def test_does_not_start_until_both_are_ready(self):
        await self.match.handle(self.a, {"type": "ready"})
        await self.match.handle(self.a, {"type": "ready"})
        await asyncio.sleep(0.02)
        self.assertTrue(self.a.inbox.empty())

    async def test_full_game_and_rematch(self):
        await self.start()
        for combo in (1, 2, 3):
            mine, theirs = await self.play_turn("left", "right")
            self.assertEqual((mine["outcome"], mine["combo"]), ("hit", combo))
            # Each player sees a hit as two arrows pointing the same way.
            self.assertEqual((mine["yourMove"], mine["theirMove"]), ("left", "left"))
            self.assertEqual((theirs["yourMove"], theirs["theirMove"]), ("right", "right"))
        self.assertEqual((mine["winner"], theirs["winner"]), ("you", "opponent"))

        await self.start()
        turn = await self.a.next()
        self.assertEqual((turn["type"], turn["turn"], turn["combo"]), ("turn", 4, 0))

    async def test_roles_swap_after_a_miss(self):
        await self.start()
        first = await self.a.next()
        self.assertEqual(first["role"], "attacker")
        self.assertEqual((await self.b.next())["role"], "defender")
        await self.move(self.a, 1, "up")
        await self.move(self.b, 1, "down")
        self.assertEqual((await self.a.next())["outcome"], "miss")
        self.assertEqual((await self.a.next())["role"], "defender")

    async def test_bad_moves_are_ignored_and_the_first_move_sticks(self):
        await self.start()
        await self.a.next()
        await self.move(self.a, 99, "up")
        await self.move(self.a, 1, "sideways")
        await self.move(self.a, 1, "up")
        await self.move(self.a, 1, "down")
        await self.move(self.b, 1, "up")
        result = await self.a.next()
        self.assertEqual((result["yourMove"], result["outcome"]), ("up", "hit"))

    async def test_silent_player_does_not_freeze_the_game(self):
        await self.start()
        await self.a.next()
        await self.move(self.a, 1, "up")
        result = await self.a.next()
        self.assertEqual((result["outcome"], result["theirMove"]), ("hit", None))

    async def test_opponents_move_is_not_revealed_early(self):
        with patch.object(match_module, "NETWORK_GRACE_MS", 500):
            await self.start()
            await self.b.next()
            await self.move(self.a, 1, "up")
            await asyncio.sleep(0.02)
            self.assertTrue(self.b.inbox.empty())


if __name__ == "__main__":
    unittest.main()
