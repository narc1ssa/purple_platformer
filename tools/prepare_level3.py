#!/usr/bin/env python3
"""Подготовить спрайт движущейся платформы для третьей сцены.

Карта уровень3.png используется напрямую. Исходное изображение платформы
содержит прозрачные поля, которые обрезаются для корректного масштаба в игре.
Для повторного запуска: pip install pillow
"""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
sprite_path = root / 'платформа.png'
sprite = Image.open(sprite_path).convert('RGBA')
bounds = sprite.getchannel('A').getbbox()
if bounds is None:
    raise SystemExit(f'Пустой спрайт: {sprite_path}')
out = root / 'sprites' / 'platform.png'
out.parent.mkdir(parents=True, exist_ok=True)
sprite.crop(bounds).save(out, optimize=True)
print(f'Создан {out}')
