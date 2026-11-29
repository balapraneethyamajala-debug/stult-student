"""
Sunrise High Arena Balance & Tournament Simulator (Python 3)
Simulates real-time Shadow Fight + Pokemon/DBZ elemental move matchups across the 8-fighter roster.
"""

from dataclasses import dataclass
from typing import List


@dataclass
class FighterProfile:
    name: str
    hp: int
    attack: int
    defense: int
    speed: int


ROSTER: List[FighterProfile] = [
    FighterProfile("Ren", 180, 26, 12, 310),
    FighterProfile("Kenji", 210, 31, 15, 275),
    FighterProfile("Maya", 165, 24, 10, 345),
    FighterProfile("Leo", 170, 25, 11, 325),
    FighterProfile("Daiki", 235, 32, 20, 245),
    FighterProfile("Sora", 175, 27, 11, 335),
    FighterProfile("Takeshi", 205, 30, 14, 315),
    FighterProfile("Sensei Yamada", 220, 33, 17, 300),
]


def compute_power_index(f: FighterProfile) -> float:
    return round(f.hp * 0.45 + f.attack * 2.6 + f.defense * 1.4 + f.speed * 0.12, 2)


if __name__ == "__main__":
    for fighter in sorted(ROSTER, key=compute_power_index, reverse=True):
        print(f"{fighter.name:15s} | Power Index: {compute_power_index(fighter)}")
