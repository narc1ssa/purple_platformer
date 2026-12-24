#!/usr/bin/env python3
"""Separate the level 8 hanging ball and chain from the supplied map.

Requires Pillow, numpy, OpenCV. The small inpainted background patch only
replaces the old stationary ball; the rest of уровень8.png stays untouched.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
image = Image.open(root / 'уровень8.png').convert('RGB')
if image.size != (1024, 1536):
    raise ValueError(f'Unexpected level 8 map size: {image.size}')
# Polygon follows the outside of every visible spike on the original ball.
polygon = [
    (318,100),(321,101),(324,110),(330,112),(338,107),(340,109),
    (340,117),(344,120),(345,124),(353,126),(353,129),(348,135),
    (346,136),(348,139),(347,144),(344,147),(348,153),(347,156),
    (342,156),(338,154),(335,158),(337,165),(333,166),(327,164),
    (321,174),(317,174),(312,167),(308,165),(301,166),(297,168),
    (297,159),(293,155),(287,154),(285,151),(290,144),(292,141),
    (291,138),(285,136),(284,133),(289,129),(290,126),(288,122),
    (287,117),(289,116),(298,118),(301,115),(300,109),(302,107),
    (307,109),(310,111),(313,109),(315,103)
]
scale = 4
alpha = Image.new('L', (image.width*scale, image.height*scale))
ImageDraw.Draw(alpha).polygon([(x*scale,y*scale) for x,y in polygon], fill=255)
alpha = alpha.resize(image.size, Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.35))
ball = image.convert('RGBA')
ball.putalpha(alpha)
out = root / 'sprites'
out.mkdir(exist_ok=True)
ball.crop((284,99,354,175)).save(out / 'level8_spiked_ball.png', optimize=True)

# Remove only the old chain and ball, preserving the edge of the nearby ledge.
mask = np.zeros((image.height,image.width), np.uint8)
cv2.fillPoly(mask, [np.array(polygon, np.int32)], 255)
cv2.rectangle(mask, (303,0), (320,108), 255)
mask = cv2.dilate(mask, np.ones((3,3),np.uint8), iterations=3)
mask[90:150,:285] = 0
cleaned = cv2.inpaint(np.asarray(image), mask, 4, cv2.INPAINT_TELEA)
Image.fromarray(cleaned).crop((280,0,360,180)).save(out / 'level8_ball_background.png', optimize=True)

# The chain's top stays attached to the ceiling. Its lower end is hidden by the ball.
chain = image.convert('RGBA').crop((303,0,321,98))
chain_alpha = Image.new('L',(18,98))
ImageDraw.Draw(chain_alpha).rectangle((2,0,15,97),fill=255)
chain.putalpha(chain_alpha.filter(ImageFilter.GaussianBlur(.55)))
chain.save(out / 'level8_ball_chain.png', optimize=True)
print('Prepared the hanging ball, chain and background patch.')
