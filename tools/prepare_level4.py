#!/usr/bin/env python3
"""Убрать нарисованные монеты, звезду и слаймов с фона четвёртой карты.
Игровые объекты рисуются отдельно. Требуются Pillow, numpy и opencv-python.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
img = np.array(Image.open(root / 'уровень4.png').convert('RGB'))
if img.shape != (929, 1692, 3):
    raise ValueError('Неожиданный размер уровень4.png')
mask = np.zeros(img.shape[:2], np.uint8)
# Фигурки на двух травяных островах, без поверхности земли под ними.
for points in [
    [(748, 333), (748, 314), (754, 298), (767, 289), (780, 283),
     (785, 275), (793, 276), (799, 286), (810, 293), (818, 308),
     (819, 323), (814, 334)],
    [(518, 522), (518, 504), (523, 490), (532, 479), (542, 474),
     (548, 460), (558, 461), (563, 473), (574, 482), (581, 497),
     (582, 512), (576, 522)]
]:
    cv2.fillPoly(mask, [np.array(points, np.int32)], 255)
# Монеты и звезда — только рисунки в игровом поле, не HUD.
coins = [(524,260),(575,260),(626,260),(970,215),(1022,215),(1073,215),
         (1236,327),(1290,327),(1325,519),(1371,519),(1028,725)]
for center in coins:
    cv2.ellipse(mask, center, (23, 26), 0, 0, 360, 255, -1)
cv2.ellipse(mask, (1130, 120), (38, 38), 0, 0, 360, 255, -1)
# Границу снизу временно продолжаем небом: иначе при ретуши трава
# растягивается в высокое зелёное пятно вместо бывшего врага.
work = img.copy()
for x0, x1, ground, sample in [(748, 820, 329, 728), (518, 583, 518, 610)]:
    work[ground:ground+12, x0:x1] = work[ground-65:ground-53, x0:x1]
clean = cv2.inpaint(work, mask, 5, cv2.INPAINT_TELEA)
# Восстанавливаем узкую кромку травы фактурой соседнего участка платформы.
for x0, x1, ground, sample in [(748, 820, 329, 728), (518, 583, 518, 610)]:
    width = x1-x0
    patch = np.tile(img[ground:ground+12, sample-20:sample], (1, (width+19)//20, 1))[:, :width]
    clean[ground:ground+12, x0:x1] = patch

out = root / 'sprites' / 'level4_map.png'
Image.fromarray(clean).save(out, optimize=True)
print('Создан', out)
