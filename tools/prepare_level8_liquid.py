#!/usr/bin/env python3
"""Extract the complete frames from the supplied level 8 liquid sprite sheet.

The last column is cut off in the original file, so it is intentionally not
used. The mask keeps the existing foreground pillar, pipe, walls and floor.
Requires Pillow.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops

root = Path(__file__).resolve().parent.parent
sheet = Image.open(root / 'sprites_icons' / 'жижа.png').convert('RGBA')
if sheet.size != (2172, 724):
    raise ValueError(f'Unexpected liquid sheet dimensions: {sheet.size}')
out = root / 'sprites'
out.mkdir(exist_ok=True)
# Sprite maps to (590,1370)-(856,1460) on the original 1024x1536 level.
# Its background is feathered into the original smoke just above the waves.
mask = Image.new('L', (266,90))
draw = ImageDraw.Draw(mask)
draw.rectangle((16,21,144,85), fill=255)       # left pool
draw.rectangle((200,21,258,85), fill=255)      # right pool
draw.rectangle((224,18,250,85), fill=255)      # falling liquid
# The large metal upright belongs to the map and must not be animated.
draw.polygon([(143,0),(198,0),(198,28),(199,32),(199,90),(144,90)], fill=0)
mask = mask.filter(ImageFilter.GaussianBlur(2))
floor = Image.new('L', (266,90), 255)
ImageDraw.Draw(floor).rectangle((0,86,265,89), fill=0)
mask = ImageChops.multiply(mask, floor)
# Three complete columns in each of three rows; column four is truncated.
for row, y in enumerate((0,234,467)):
    for col, x in enumerate((0,668,1335)):
        tile = sheet.crop((x,y,x+665,y+225)).resize((266,90), Image.Resampling.LANCZOS)
        tile.putalpha(mask)
        tile.save(out / f'level8_liquid_{row*3+col}.png', optimize=True)
print('Prepared nine complete liquid animation frames.')
