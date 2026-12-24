#!/usr/bin/env python3
"""Prepare level 8's animated fan, gear, lower figure and claw backgrounds.
Requires Pillow, numpy and OpenCV. Cell bounds avoid adjacent sprite frames.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root=Path(__file__).resolve().parent.parent
out=root/'sprites';out.mkdir(exist_ok=True)
def sheet(name, size):
    im=Image.open(root/'sprites_icons'/name).convert('RGBA')
    if im.size!=size: raise ValueError(f'Unexpected {name}: {im.size}')
    return im
def make_mask(size, shape, box, blur=3):
    mask=Image.new('L',size);draw=ImageDraw.Draw(mask)
    if shape=='ellipse': draw.ellipse(box,fill=255)
    else: draw.rounded_rectangle(box,radius=10,fill=255)
    return mask.filter(ImageFilter.GaussianBlur(blur))
fan=sheet('вентилятор.png',(2182,721))
# The final column is cut off on the sheet. Both rows contain five complete fan interiors.
fan_cols=[(1,393),(395,776),(778,1159),(1162,1542),(1545,1925)]
fan_mask=make_mask((300,300),'rect',(2,2,297,297),3)
for row,top in enumerate((0,384)):
    for col,(left,right) in enumerate(fan_cols):
        width=right-left
        tile=fan.crop((left+int(width*.13),top+55,left+int(width*.87),top+334)).resize((300,300),Image.Resampling.LANCZOS)
        tile.putalpha(fan_mask);tile.save(out/f'level8_fan_{row*5+col}.png',optimize=True)
gear=sheet('шестеренка.png',(2206,713))
gear_cols=[(1,368),(370,738),(740,1100),(1106,1465),(1472,1832),(1840,2201)]
gear_rows=[(0,352),(358,709)]
gear_mask=make_mask((360,350),'ellipse',(10,10,350,345),4)
for row,(top,bottom) in enumerate(gear_rows):
    for col,(left,right) in enumerate(gear_cols):
        tile=gear.crop((left,top,right,bottom)).resize((360,350),Image.Resampling.LANCZOS)
        tile.putalpha(gear_mask);tile.save(out/f'level8_gear_{row*6+col}.png',optimize=True)
figure=sheet('фигура3.jpeg',(1344,756))
figure_mask=Image.new('L',(243,365));d=ImageDraw.Draw(figure_mask)
d.rounded_rectangle((3,3,240,362),radius=10,fill=255)
# The column on the map partly covers the lower left of this tank.
d.rectangle((0,230,31,365),fill=0)
figure_mask=figure_mask.filter(ImageFilter.GaussianBlur(3))
for row,(top,bottom) in enumerate(((8,375),(391,752))):
    for col in range(4):
        tile=figure.crop((col*336+42,top,col*336+285,bottom)).resize((243,365),Image.Resampling.LANCZOS)
        tile.putalpha(figure_mask);tile.save(out/f'level8_figure3_{row*4+col}.png',optimize=True)
# Erase the painted fixed claws, leaving their metal ceiling mounts intact.
image=Image.open(root/'уровень8.png').convert('RGB')
if image.size!=(1024,1536): raise ValueError('Unexpected level 8 map')
mask=np.zeros((image.height,image.width),np.uint8)
for x1,y1,x2,y2 in [(334,565,416,652),(445,931,529,1019)]:
    cv2.rectangle(mask,(x1,y1),(x2,y2),255,-1)
clean=Image.fromarray(cv2.inpaint(np.asarray(image),mask,4,cv2.INPAINT_TELEA))
for i,box in enumerate(((332,563,419,655),(443,929,532,1022))):
    clean.crop(box).save(out/f'level8_claw_bg_{i}.png',optimize=True)
print('Prepared 10 fan, 12 gear, 8 figure frames and two claw backgrounds.')
