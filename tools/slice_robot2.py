#!/usr/bin/env python3
"""Extract robot2's eight walking poses, with stable feet and transparent background.
Requires Pillow, numpy, and OpenCV. Coordinates are on sprite_robot2.png.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
root = Path(__file__).resolve().parent.parent
image = np.asarray(Image.open(root / 'sprite_robot2.png').convert('RGB'))
if image.shape[:2] != (887, 1774):
    raise ValueError('Unexpected sprite_robot2.png dimensions')
# Rectangles isolate the eight illustrations, excluding sheet labels and borders.
cells = [(18, 70, 443, 300), (451, 70, 883, 300), (889, 70, 1325, 300), (1329, 70, 1755, 300),
         (18, 312, 443, 539), (451, 312, 883, 539), (889, 312, 1325, 539), (1329, 312, 1755, 539)]
tiles=[]
for x0,y0,x1,y1 in cells:
    crop=image[y0:y1,x0:x1]
    light=crop.min(axis=2).astype(np.int16)
    _, labels, stats, _=cv2.connectedComponentsWithStats(np.uint8(light < 180),8)
    main=1+int(np.argmax(stats[1:,4]))
    x,y,w,h=map(int,stats[main,:4]);
    # Keep edge antialiasing, but leave the grey drawn shadow and white paper out.
    silhouette=cv2.dilate(np.uint8(labels==main),np.ones((3,3),np.uint8),iterations=2)
    alpha=(np.clip((245-light)*5,0,255).astype(np.uint8)*silhouette)
    tile=Image.fromarray(np.dstack((crop,alpha))).crop((max(0,x-3),max(0,y-3),min(x1-x0,x+w+3),min(y1-y0,y+h+3)))
    tiles.append(tile)
w=max(t.width for t in tiles)+4;h=max(t.height for t in tiles)+4
out=root/'sprites';out.mkdir(exist_ok=True)
for i,tile in enumerate(tiles):
    frame=Image.new('RGBA',(w,h));frame.alpha_composite(tile,((w-tile.width)//2,h-tile.height));frame.save(out/f'robot2_walk_{i}.png',optimize=True)
print('Extracted',len(tiles),'frames:',w,h)
