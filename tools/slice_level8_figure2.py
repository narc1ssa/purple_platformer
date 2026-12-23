#!/usr/bin/env python3
"""Extract and softly mask the 18 poses of level 8's upper-left figure.

Requires Pillow. Cell bounds exclude the sheet's black dividing lines; the
feathered edges leave the original pipes and cobweb visible on the map.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
sheet = Image.open(root / 'sprites_icons/фигура2.png').convert('RGBA')
if sheet.size != (1536, 1024):
    raise ValueError(f'Unexpected figure sheet size: {sheet.size}')
rows = [(2, 338), (343, 679), (684, 1021)]
size = 3
mask = Image.new('L', (252*size, 336*size))
draw = ImageDraw.Draw(mask)
draw.rounded_rectangle((3*size, 3*size, 248*size, 332*size), radius=5*size, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(4*size)).resize((252, 336), Image.Resampling.LANCZOS)
out = root / 'sprites'
out.mkdir(exist_ok=True)
for row, (top, bottom) in enumerate(rows):
    for col in range(6):
        left = col*256+2
        frame = sheet.crop((left, top, left+252, bottom)).resize((252, 336), Image.Resampling.LANCZOS)
        frame.putalpha(mask)
        frame.save(out / f'level8_figure2_{row*6+col}.png', optimize=True)
print('Extracted 18 upper-left figure poses.')
