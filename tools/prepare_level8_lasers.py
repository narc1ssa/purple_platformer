#!/usr/bin/env python3
"""Prepare unlit versions of the four painted laser beams on level 8.

Requires Pillow, numpy and OpenCV. Inpaint only each beam and its brightest
edges; retain the map, emitter housings, platforms and spikes around them.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
image = Image.open(root / 'уровень8.png').convert('RGB')
if image.size != (1024, 1536):
    raise ValueError(f'Unexpected level 8 map size: {image.size}')
mask = np.zeros((image.height, image.width), np.uint8)
# Inclusive-exclusive rectangles, including the last beam's end flare.
rects = [(420,85,451,181), (637,456,784,491), (783,706,881,741),
         (316,1280,420,1298), (414,1273,422,1302)]
for x1,y1,x2,y2 in rects:
    cv2.rectangle(mask,(x1,y1),(x2-1,y2-1),255,-1)
clean = Image.fromarray(cv2.inpaint(np.asarray(image),mask,4,cv2.INPAINT_TELEA))
# Extra unchanged pixels around the inpainted area make seamless overlays.
boxes = [(418,83,453,183), (635,454,786,493),
         (781,704,883,743), (314,1271,424,1304)]
out = root / 'sprites'
out.mkdir(exist_ok=True)
for i, box in enumerate(boxes):
    clean.crop(box).save(out / f'level8_laser_off_{i}.png', optimize=True)
print('Prepared four unlit laser patches.')
