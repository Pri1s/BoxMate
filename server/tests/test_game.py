import unittest

from game import HITS_TO_WIN, Game, mirror


class ResolveTest(unittest.TestCase):
    def turn(self, game, point, look):
        """Play one turn. `look` is from the defender's own point of view."""
        moves = [None, None]
        moves[game.attacker] = point
        moves[game.defender] = look
        return game.resolve(moves)

    def test_players_face_each_other_so_left_and_right_swap(self):
        for point, look in [("left", "right"), ("right", "left"), ("up", "up"), ("down", "down")]:
            with self.subTest(point=point):
                game = Game(attacker=0)
                self.assertEqual(self.turn(game, point, look), "hit")
                self.assertEqual((game.attacker, game.combo), (0, 1))

    def test_every_other_look_is_a_dodge_and_swaps_the_attack(self):
        for point in ("left", "right", "up", "down"):
            for look in ("left", "right", "up", "down"):
                if look == mirror(point):
                    continue
                with self.subTest(point=point, look=look):
                    game = Game(attacker=0, combo=2)
                    self.assertEqual(self.turn(game, point, look), "miss")
                    self.assertEqual((game.attacker, game.combo, game.winner), (1, 0, None))

    def test_three_hits_in_a_row_wins_even_with_the_same_direction(self):
        game = Game(attacker=1)
        for hit in range(1, HITS_TO_WIN + 1):
            self.assertIsNone(game.winner)
            self.assertEqual(self.turn(game, "up", "up"), "hit")
            self.assertEqual(game.combo, hit)
        self.assertEqual(game.winner, 1)

    def test_a_miss_restarts_the_count(self):
        game = Game(attacker=0)
        self.turn(game, "up", "up")
        self.turn(game, "up", "up")
        self.turn(game, "up", "down")
        self.turn(game, "up", "up")
        self.assertEqual((game.attacker, game.combo, game.winner), (1, 1, None))

    def test_no_clear_move(self):
        game = Game(attacker=0, combo=1)
        self.assertEqual(self.turn(game, None, None), "redo")
        self.assertEqual((game.attacker, game.combo), (0, 1))

        self.assertEqual(self.turn(game, "up", None), "hit")
        self.assertEqual((game.attacker, game.combo), (0, 2))

        self.assertEqual(self.turn(game, None, "up"), "miss")
        self.assertEqual((game.attacker, game.combo), (1, 0))


if __name__ == "__main__":
    unittest.main()
