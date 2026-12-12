#!/usr/bin/env python3
"""Убрать нарисованные предметы с карты босса высокого разрешения.

Монеты и звезда рисуются отдельно как анимированные игровые объекты.
Требуются pillow, numpy и opencv-python.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
img = np.asarray(Image.open(root / 'уровень6_босс-high.png').convert('RGB'))
scale = 2
if img.shape != (929 * scale, 1692 * scale, 3):
    raise ValueError('Неожиданный размер карты')
mask = np.zeros(img.shape[:2], dtype=np.uint8)
for center in [(563, 327), (624, 327)]:
    cv2.ellipse(mask, tuple(v * scale for v in center), (26 * scale, 32 * scale),
                0, 0, 360, 255, -1)
cv2.ellipse(mask, (696 * scale, 321 * scale), (40 * scale, 39 * scale),
            0, 0, 360, 255, -1)
out = root / 'sprites' / 'level6_map-high.png'
Image.fromarray(cv2.inpaint(img, mask, 5 * scale, cv2.INPAINT_TELEA)).save(out, optimize=True)
print('Создан', out)
