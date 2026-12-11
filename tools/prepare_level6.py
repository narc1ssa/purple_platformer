#!/usr/bin/env python3
"""Убрать нарисованные монеты и звезду, сохранив фон арены босса.
Игровые предметы рисуются отдельно. Требуются pillow, numpy, opencv-python.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent.parent
img=np.asarray(Image.open(root/'уровень6_босс.png').convert('RGB'))
if img.shape != (929,1692,3): raise ValueError('Неожиданный размер карты')
mask=np.zeros(img.shape[:2],dtype=np.uint8)
for center in [(563,327),(624,327)]: cv2.ellipse(mask,center,(26,32),0,0,360,255,-1)
cv2.ellipse(mask,(696,321),(40,39),0,0,360,255,-1)
out=root/'sprites'/'level6_map.png'
Image.fromarray(cv2.inpaint(img,mask,5,cv2.INPAINT_TELEA)).save(out,optimize=True)
print('Создан',out)
