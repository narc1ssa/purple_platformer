#!/usr/bin/env python3
"""Extract the complete poses of the upper window figure on level 8.

Requires Pillow. The rightmost column of the supplied sheet is cut off; the
five complete cells in each row are isolated from the black grid. A feathered
window-shaped mask preserves the map's existing foreground chain and platform.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
sheet = Image.open(root / 'sprites_icons/фигура1.png').convert('RGBA')
if sheet.size != (1664, 945):
    raise ValueError(f'Unexpected figure sheet size: {sheet.size}')
cols = [(0, 297), (303, 599), (606, 889), (896, 1177), (1185, 1434)]
rows = [(0, 305), (310, 611), (616, 921)]
size = 3
mask = Image.new('L', (295 * size, 300 * size))
draw = ImageDraw.Draw(mask)
draw.ellipse((10*size, 7*size, 260*size, 291*size), fill=255)
# This area is already covered by the hanging platform in the original map.
draw.rectangle((160*size, 226*size, 295*size, 300*size), fill=0)
mask = mask.filter(ImageFilter.GaussianBlur(2*size)).resize((295, 300), Image.Resampling.LANCZOS)
out = root / 'sprites'
out.mkdir(exist_ok=True)
for row, (top, bottom) in enumerate(rows):
    for col, (left, right) in enumerate(cols):
        frame = sheet.crop((left, top, right, bottom)).resize((295, 300), Image.Resampling.LANCZOS)
        frame.putalpha(mask)
        frame.save(out / f'level8_figure_{row*len(cols)+col}.png', optimize=True)
print('Extracted 15 complete figure poses.')
