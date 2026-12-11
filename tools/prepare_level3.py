#!/usr/bin/env python3
"""Подготовить фон третьей сцены из оригинала уровень3.png.

Нарисованные на фоне монеты, звезда и деревянные платформы удаляются из копии,
чтобы показывать их как движущиеся игровые объекты. Оригинал не меняется.
Для повторного запуска: pip install opencv-python-headless numpy pillow
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
image = cv2.imread(str(root / 'уровень3.png'))
if image is None:
    raise SystemExit('Не удалось прочитать уровень3.png')
mask = np.zeros(image.shape[:2], dtype=np.uint8)
coins = [
    (338, 271), (374, 271), (810, 185), (844, 185), (876, 185),
    (1436, 218), (1469, 218), (1501, 218), (1010, 454), (1010, 498),
    (1290, 443), (1335, 443), (948, 788), (997, 777), (1507, 612), (1566, 637),
]
for point in coins:
    cv2.ellipse(mask, point, (19, 25), 0, 0, 360, 255, -1)
cv2.ellipse(mask, (1592, 162), (33, 31), 0, 0, 360, 255, -1)
# Снимки четырёх отдельных платформ; верёвочные мосты не затрагиваются.
for x1, y1, x2, y2 in [(526, 379, 642, 404), (850, 490, 946, 513),
                        (1031, 401, 1124, 424), (1258, 478, 1366, 503)]:
    cv2.rectangle(mask, (x1, y1), (x2, y2), 255, -1)
result = cv2.inpaint(image, mask, 4, cv2.INPAINT_TELEA)
out = root / 'sprites' / 'level3_map.png'
out.parent.mkdir(parents=True, exist_ok=True)
if not cv2.imwrite(str(out), result):
    raise SystemExit(f'Не удалось сохранить {out}')
print(f'Создан {out}')

# Исходный PNG содержит большие прозрачные поля; обрезаем их для игрового спрайта.
sprite_path = root / 'платформа.png'
sprite = Image.open(sprite_path).convert('RGBA')
bounds = sprite.getchannel('A').getbbox()
if bounds is None:
    raise SystemExit(f'Пустой спрайт: {sprite_path}')
sprite.crop(bounds).save(root / 'sprites' / 'platform.png', optimize=True)
print('Создан sprites/platform.png')
