"""Shadow boxing rules. No networking or timing in here."""

from dataclasses import dataclass

HITS_TO_WIN = 3

# Directions are always from the player's own point of view. The players face each
# other, so one player's left is the other player's right.
MIRROR = {"left": "right", "right": "left", "up": "up", "down": "down"}


def mirror(direction: str | None) -> str | None:
    return MIRROR.get(direction)


@dataclass
class Game:
    """One game between players 0 and 1."""

    attacker: int
    combo: int = 0
    winner: int | None = None

    @property
    def defender(self) -> int:
        return 1 - self.attacker

    def resolve(self, moves: list[str | None]) -> str:
        """Score one turn and return "hit", "miss" or "redo".

        `moves[p]` is player p's direction, or None if they made no clear move.
        """
        point = moves[self.attacker]
        look = moves[self.defender]

        if point is None and look is None:
            return "redo"

        # Standing still is not a dodge, otherwise never moving would be unbeatable.
        if point is not None and (look is None or look == mirror(point)):
            self.combo += 1
            if self.combo == HITS_TO_WIN:
                self.winner = self.attacker
            return "hit"

        self.attacker = self.defender
        self.combo = 0
        return "miss"
