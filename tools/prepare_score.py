#!/usr/bin/env python3
"""Вырезать элементы интерфейса из пользовательского score.png без изменения рисунка."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
image = Image.open(root / "score.png").convert("RGBA")
if image.size != (1869, 842):
    raise ValueError("Неожиданный размер score.png")
parts = {
    "avatar": (67, 42, 802, 785),
    "heart_0": (823, 148, 1141, 431),
    "heart_1": (1145, 148, 1461, 431),
    "heart_2": (1465, 148, 1781, 431),
    "coin": (822, 453, 1123, 760),
    "multiply": (1132, 549, 1266, 686),
}
for name, box in parts.items():
    image.crop(box).save(root / "sprites" / f"score_{name}.png", optimize=True)
