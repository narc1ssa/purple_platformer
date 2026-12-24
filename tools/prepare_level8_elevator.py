#!/usr/bin/env python3
"""Separate the original level 8 lift and its chain from the painted map.

Requires Pillow, numpy and OpenCV. The inpainted background replaces just the
old stationary silhouette; no other scenes or artwork are modified.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
image = Image.open(root / 'уровень8.png').convert('RGB')
if image.size != (1024, 1536):
    raise ValueError(f'Unexpected map dimensions: {image.size}')
out = root / 'sprites'
out.mkdir(exist_ok=True)
# Trace the silhouette at the original map coordinates. The small top bracket
# is part of the cabin; the chain above it is rendered separately.
polygon = [(600,1109),(599,987),(600,982),(603,978),(603,973),(606,968),
           (611,966),(617,967),(620,971),(621,982),(639,982),(640,977),
           (644,973),(647,972),(647,968),(660,968),(660,972),(664,974),
           (666,982),(683,982),(684,973),(687,968),(692,966),(698,967),
           (702,972),(702,980),(706,985),(706,1109),(703,1113),(602,1113)]
scale = 4
alpha = Image.new('L', (image.width*scale, image.height*scale))
ImageDraw.Draw(alpha).polygon([(x*scale,y*scale) for x,y in polygon], fill=255)
alpha = alpha.resize(image.size, Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.35))
lift = image.convert('RGBA'); lift.putalpha(alpha)
lift.crop((598,965,708,1115)).save(out/'level8_elevator.png', optimize=True)
# Sample the links from the same chain and keep their silhouette transparent.
chain = image.convert('RGBA').crop((645,848,664,969))
chain_alpha = Image.new('L',chain.size)
ImageDraw.Draw(chain_alpha).rounded_rectangle((1,0,17,120),radius=3,fill=255)
chain.putalpha(chain_alpha.filter(ImageFilter.GaussianBlur(.5)))
chain.save(out/'level8_elevator_chain.png', optimize=True)
# Remove both old chain and old cabin before drawing their movable copies.
mask=np.zeros((image.height,image.width),np.uint8)
cv2.fillPoly(mask,[np.array(polygon,np.int32)],255)
cv2.rectangle(mask,(645,831),(664,969),255,-1)
mask=cv2.dilate(mask,np.ones((3,3),np.uint8),iterations=2)
# Do not erase the adjoining solid platform on the left.
mask[1008:1116,:599]=0
clean=cv2.inpaint(np.asarray(image),mask,4,cv2.INPAINT_TELEA)
# Large inpainting regions can extrapolate the adjoining dark metal wall as a
# triangular shadow. Continue the unobstructed background above the lift down
# behind its silhouette instead; feather the boundary back into the map.
continuation = Image.fromarray(clean).crop((590,831,716,960)).resize((126,165), Image.Resampling.BILINEAR)
clean_image = Image.fromarray(clean)
soft = Image.fromarray(mask).crop((590,960,716,1125)).filter(ImageFilter.GaussianBlur(4))
clean_image.paste(continuation,(590,960),soft)
clean_image.crop((590,825,716,1125)).save(out/'level8_elevator_background.png', optimize=True)
print('Prepared level 8 elevator, chain and background.')
