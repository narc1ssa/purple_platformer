#!/usr/bin/env python3
"""Убрать из фона статичные рисунки врагов и предметов пятой карты.
Игровые объекты рисуются поверх фона. Требуются pillow, numpy, opencv-python.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
img = np.asarray(Image.open(root / 'уровень5.png').convert('RGB'))
if img.shape != (929, 1692, 3):
    raise ValueError('Неожиданный размер уровень5.png')
mask = np.zeros(img.shape[:2], dtype=np.uint8)
# Контуры фигур не затрагивают соседние шипы и опоры.
enemy_areas = [
    (895, 176, 1042, 265), (752, 564, 917, 654),
    (831, 364, 907, 435), (1356, 507, 1434, 578)
]
for x0, y0, x1, y1 in enemy_areas:
    cv2.rectangle(mask, (x0,y0), (x1,y1), 255, -1)
coins=[(758,60),(801,67),(844,60),(290,130),(335,129),(380,129),
       (281,389),(323,375),(365,364),(1239,380),(1281,366)]
for center in coins:
    cv2.ellipse(mask,center,(16,20),0,0,360,255,-1)
cv2.ellipse(mask,(1337,350),(35,38),0,0,360,255,-1)
# Исключаем яркую поверхность острова из нижней границы ретушируемой
# области, чтобы она не вытягивалась вверх в виде светлого конуса.
work=img.copy()
for x0,y0,x1,y1 in enemy_areas:
    work[y1+1:y1+13,x0:x1+1]=img[y0-12:y0,x0:x1+1]
clean=cv2.inpaint(work,mask,5,cv2.INPAINT_TELEA)
for x0,y0,x1,y1 in enemy_areas:
    clean[y1+1:y1+13,x0:x1+1]=img[y1+1:y1+13,x0:x1+1]
out=root/'sprites'/'level5_map.png'
Image.fromarray(clean).save(out,optimize=True)
print('Создан',out)
