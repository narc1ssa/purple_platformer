#!/usr/bin/env python3
"""Нарезать 11 целых кадров ворот из sprites_icons/ворота_sprites.png.

Все кадры непрозрачны: чёрная область открытых ворот закрывает нарисованную
на карте закрытую дверь. Для запуска нужен Pillow.
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
source = root / 'sprites_icons' / 'ворота_sprites.png'
out = root / 'sprites'
image = Image.open(source).convert('RGBA')
if image.size != (2236, 238):
    raise ValueError(f'Неожиданный размер листа ворот: {image.size}')
alpha = image.getchannel('A')
ranges = []
start = None
for x in range(image.width + 1):
    occupied = x < image.width and alpha.crop((x, 0, x + 1, image.height)).getbbox() is not None
    if occupied and start is None:
        start = x
    elif not occupied and start is not None:
        ranges.append((start, x))
        start = None
if len(ranges) != 11 or any(end - start != 170 for start, end in ranges):
    raise ValueError(f'Неожиданные интервалы кадров ворот: {ranges}')
out.mkdir(exist_ok=True)
for i, (start, end) in enumerate(ranges):
    image.crop((start, 0, end, image.height)).save(out / f'robo_gate_{i}.png', optimize=True)
print(f'Ворота: {len(ranges)} кадров по 170×238')
