"""Runs games between two connected players: signals turns, collects moves, sends results."""

import asyncio
import random

from fastapi import WebSocket

from game import MIRROR, Game, mirror

COUNTDOWN_MS = 1800
# Long enough to move on the signal, too short to watch the other player and react.
MOVE_WINDOW_MS = 900
# Extra time for a move to reach the server before it counts as no move.
NETWORK_GRACE_MS = 1000
RESULT_PAUSE_MS = 1800


class Match:
    def __init__(self, a: WebSocket, b: WebSocket):
        self.players = (a, b)
        self._ready: set[int] = set()
        self._playing = False
        self._task: asyncio.Task | None = None
        self._turn = 0
        self._moves: dict[int, str | None] = {}
        self._all_moved = asyncio.Event()

    def partner(self, ws: WebSocket) -> WebSocket:
        return self.players[1 - self.players.index(ws)]

    async def handle(self, ws: WebSocket, msg: dict):
        player = self.players.index(ws)
        if msg.get("type") == "ready":
            await self._on_ready(player)
        elif msg.get("type") == "move":
            self._on_move(player, msg)

    def stop(self):
        if self._task:
            self._task.cancel()

    async def _on_ready(self, player: int):
        if self._playing or player in self._ready:
            return
        self._ready.add(player)
        if len(self._ready) == 2:
            self._ready.clear()
            self._playing = True
            self._task = asyncio.create_task(self._play())
        else:
            await self._send(1 - player, {"type": "opponent-ready"})

    def _on_move(self, player: int, msg: dict):
        if not self._playing or msg.get("turn") != self._turn or player in self._moves:
            return
        direction = msg.get("direction")
        if direction is not None and direction not in MIRROR:
            return
        self._moves[player] = direction
        if len(self._moves) == 2:
            self._all_moved.set()

    async def _play(self):
        game = Game(attacker=random.randrange(2))

        while game.winner is None:
            # Turn numbers keep counting across rematches so a late move from an
            # earlier game can never be taken for a current one.
            self._turn += 1
            self._moves = {}
            self._all_moved.clear()

            for player in (0, 1):
                await self._send(player, {
                    "type": "turn",
                    "turn": self._turn,
                    "role": "attacker" if player == game.attacker else "defender",
                    "combo": game.combo,
                    "countdownMs": COUNTDOWN_MS,
                    "windowMs": MOVE_WINDOW_MS,
                })

            await self._wait_for_moves()
            moves = [self._moves.get(0), self._moves.get(1)]
            outcome = game.resolve(moves)

            if game.winner is not None:
                self._playing = False

            for player in (0, 1):
                await self._send(player, {
                    "type": "result",
                    "outcome": outcome,
                    "yourMove": moves[player],
                    # Mirrored so both arrows match when it was a hit.
                    "theirMove": mirror(moves[1 - player]),
                    "combo": game.combo,
                    "winner": None if game.winner is None
                    else "you" if game.winner == player else "opponent",
                })

            if game.winner is None:
                await asyncio.sleep(RESULT_PAUSE_MS / 1000)

    async def _wait_for_moves(self):
        timeout = (COUNTDOWN_MS + MOVE_WINDOW_MS + NETWORK_GRACE_MS) / 1000
        try:
            await asyncio.wait_for(self._all_moved.wait(), timeout)
        except asyncio.TimeoutError:
            pass

    async def _send(self, player: int, msg: dict):
        try:
            await self.players[player].send_json(msg)
        except Exception:
            # The socket is gone. Its receive loop ends the match.
            pass
