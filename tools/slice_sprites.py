#!/usr/bin/env python3
"""
Нарезка спрайт-листов в отдельные кадры для игры.

Листы в корне репозитория:
  sprites_hero.png  (1536x1024)  — 3 строки:
      строка 1: 7 кадров бега    -> hero_run_0..6.png
      строка 2: 7 кадров атаки   -> hero_attack_0..6.png
      строка 3: 6 кадров покоя   -> hero_idle_0..5.png
  sprites_hero_ladder.webp (1920x1280) — подъём, спуск (по 8) и ожидание (4)
  sprites_mob1.png  (1536x1024) — сетка 6x5, синий слайм:
      строки: idle / walk / squash / jump / hurt  -> mob1_<anim>_0..5.png
  sprites_mob2.png  (1536x1024) — сетка 6x5, розовый слайм:
      строки: idle / walk / squash / expr / hurt  -> mob2_<anim>_0..5.png
  sprites_mob3.png  (1560x1008) — 4 строки, в третьей 7 кадров:
      idle / walk / jump / hurt -> mob3_<anim>_<номер>.png
  sprites_mob4.png (1774x887) — 4 строки по 6 кадров (front / left / back / right)
  sprites_icons/    — готовые кадры монеты, используются игрой напрямую.
  sprites_star.png  (2172x724) — сетка 8x4 -> star_0..31.png

Результат: папка sprites/ с прозрачными PNG, каждый набор кадров
выровнен по низу-центру и дополнен до одинакового размера, чтобы
анимация не «прыгала».

Запуск:  python3 tools/slice_sprites.py
Зависимости: pip install pillow numpy scipy
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "sprites")
ALPHA_MIN = 20  # порог прозрачности: пиксель считается непрозрачным


# ---------------------------------------------------------------- helpers
def load(name):
    path = os.path.join(ROOT, name)
    if not os.path.exists(path):
        print(f"  ! нет файла {name} — пропускаю")
        return None
    return Image.open(path).convert("RGBA")


def components(img):
    """Список (bbox, area, mask_label_id) всех связных компонент кадра."""
    a = np.array(img)[:, :, 3]
    mask = a > ALPHA_MIN
    labeled, n = ndimage.label(mask, structure=np.ones((3, 3)))
    out = []
    for i, sl in enumerate(ndimage.find_objects(labeled)):
        if sl is None:
            continue
        ys, xs = sl
        area = int((labeled[sl] == i + 1).sum())
        out.append(((xs.start, ys.start, xs.stop, ys.stop), area, i + 1))
    return labeled, out


def trim(img):
    a = np.array(img)[:, :, 3]
    ys, xs = np.where(a > ALPHA_MIN)
    if len(xs) == 0:
        return img
    return img.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def clean_edge_fragments(img):
    """Убрать мелкие куски соседних кадров, прилипшие к левому/правому краю среза.

    Используется для других листов, где соседние кадры соприкасаются.
    """
    arr = np.array(img)
    mask = arr[:, :, 3] > ALPHA_MIN
    labeled, n = ndimage.label(mask, structure=np.ones((3, 3)))
    if n <= 1:
        return img
    areas = [(labeled == i + 1).sum() for i in range(n)]
    largest = max(areas)
    keep = np.zeros_like(mask)
    w = mask.shape[1]
    for i in range(n):
        comp = labeled == i + 1
        area = areas[i]
        if area == largest:
            keep |= comp
            continue
        ys, xs = np.where(comp)
        touches_edge = xs.min() == 0 or xs.max() == w - 1
        if touches_edge and area < largest * 0.25:
            continue  # осколок соседа — выкидываем
        keep |= comp
    arr[~keep, 3] = 0
    return Image.fromarray(arr, "RGBA")


def clean_cell(img):
    """Очистка одной ячейки моба: оставить тело (+ капли рядом с ним),
    убрать тень под телом и мелкие точки."""
    arr = np.array(img)
    mask = arr[:, :, 3] > ALPHA_MIN
    labeled, n = ndimage.label(mask, structure=np.ones((3, 3)))
    if n <= 1:
        return img
    areas = [(labeled == i + 1).sum() for i in range(n)]
    main = int(np.argmax(areas)) + 1
    mys, mxs = np.where(labeled == main)
    my0, my1 = mys.min(), mys.max()
    keep = np.zeros_like(mask)
    cell_w = mask.shape[1]
    for i in range(n):
        comp = labeled == i + 1
        area = areas[i]
        if i + 1 == main:
            keep |= comp
            continue
        if area < 40:
            continue  # точка/шум
        ys, xs = np.where(comp)
        # осколок соседнего слайма, залезший в ячейку по краю сетки
        touches_edge = xs.min() == 0 or xs.max() == cell_w - 1
        if touches_edge and area < areas[main - 1] * 0.25:
            continue
        # капли лужы — на той же высоте, что и тело; тень — заметно ниже
        if ys.max() < my0 - 4 or ys.min() > my1 + 4:
            continue
        keep |= comp
    arr[~keep, 3] = 0
    return Image.fromarray(arr, "RGBA")


def normalize(frames):
    """Дополнить кадры до одинакового размера, выравнивание — низ-центр."""
    if not frames:
        return frames
    w = max(f.width for f in frames)
    h = max(f.height for f in frames)
    out = []
    for f in frames:
        canvas = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        canvas.alpha_composite(f, ((w - f.width) // 2, h - f.height))
        out.append(canvas)
    return out


def save_set(frames, prefix):
    frames = normalize([trim(f) for f in frames])
    for i, f in enumerate(frames):
        f.save(os.path.join(OUT, f"{prefix}_{i}.png"), optimize=True)
    print(f"  {prefix}: {len(frames)} кадров {frames[0].width}x{frames[0].height}")
    return frames


def row_components(img, y0, y1, expected):
    """Кадры строки по связным компонентам, отсортированные слева направо."""
    band = img.crop((0, y0, img.width, y1))
    _, comps = components(band)
    # мелкие капли/точки (всплеск кристалла) — не отдельные кадры
    comps = [c for c in comps if c[1] > 3000]
    comps.sort(key=lambda c: c[0][0])
    if len(comps) != expected:
        print(f"  ! в строке y={y0}..{y1} найдено компонент: {len(comps)}, "
              f"ожидалось {expected}")
    return [band.crop(c[0]) for c in comps]


# ---------------------------------------------------------------- hero
def slice_hero():
    """Вырезать целые кадры по прозрачным промежуткам, включая искры атаки."""
    print("sprites_hero.png")
    img = load("sprites_hero.png")
    if img is None:
        return
    if img.size != (1536, 1024):
        raise ValueError(f"Неожиданный размер листа героя: {img.size}")
    for prefix, y0, y1, expected in [("hero_run", 0, 350, 7),
                                    ("hero_attack", 350, 700, 7),
                                    ("hero_idle", 700, 1024, 6)]:
        band = img.crop((0, y0, img.width, y1))
        # Полностью прозрачные столбцы разделяют кадры. Вырезаем всю ячейку,
        # а не только главную компоненту: отдельные частицы должны сохраниться.
        occupied = np.any(np.asarray(band)[:, :, 3] > 0, axis=0)
        labels, _ = ndimage.label(occupied)
        ranges = ndimage.find_objects(labels)
        if len(ranges) != expected:
            raise ValueError(f"{prefix}: найдено {len(ranges)} кадров, ожидалось {expected}")
        frames = []
        for item in ranges:
            x = item[0]
            cell = band.crop((x.start, 0, x.stop, band.height))
            frames.append(cell.crop(cell.getchannel("A").getbbox()))
        aligned = normalize(frames)
        for i, frame in enumerate(aligned):
            frame.save(os.path.join(OUT, f"{prefix}_{i}.png"), optimize=True)
        print(f"  {prefix}: {len(aligned)} кадров {aligned[0].width}x{aligned[0].height}")


# ---------------------------------------------------------------- hero ladder
def slice_hero_ladder():
    """Вырезать тела, исключив подписи и цифры, и выровнять все три набора."""
    print("sprites_hero_ladder.webp")
    img = load("sprites_hero_ladder.webp")
    if img is None:
        return
    if img.size != (1920, 1280):
        raise ValueError(f"Неожиданный размер листа: {img.size}")
    rows = [("hero_ladder_up", 0, 425, 8),
            ("hero_ladder_down", 425, 855, 8),
            ("hero_ladder_idle", 855, 1280, 4)]
    all_frames = []
    for _, y0, y1, count in rows:
        frames = row_components(img, y0, y1, count)
        if len(frames) != count:
            raise ValueError(f"Неверное число кадров в строке {y0}..{y1}")
        all_frames.extend(trim(f) for f in frames)
    aligned = normalize(all_frames)
    offset = 0
    for prefix, _, _, count in rows:
        for i, frame in enumerate(aligned[offset:offset + count]):
            frame.save(os.path.join(OUT, f"{prefix}_{i}.png"), optimize=True)
        offset += count
        print(f"  {prefix}: {count} кадров {aligned[0].width}x{aligned[0].height}")


# ---------------------------------------------------------------- mobs
MOB_ANIMS = {
    "mob1": ["idle", "walk", "squash", "jump", "hurt"],
    "mob2": ["idle", "walk", "squash", "expr", "hurt"],
}


def slice_mob(filename, prefix):
    print(filename)
    img = load(filename)
    if img is None:
        return
    W, H = img.size  # 1536x1024, сетка 6x5
    cols, rows = 6, 5
    for r, anim in enumerate(MOB_ANIMS[prefix]):
        frames = []
        y0 = round(r * H / rows)
        y1 = round((r + 1) * H / rows)
        for c in range(cols):
            x0 = round(c * W / cols)
            x1 = round((c + 1) * W / cols)
            cell = img.crop((x0, y0, x1, y1))
            frames.append(clean_cell(cell))
        save_set(frames, f"{prefix}_{anim}")


# ---------------------------------------------------------------- mob3
def slice_mob3():
    """Нарезка монстра: в разных строках разное число и шаг кадров.

    Границы проходят по прозрачным промежуткам, чтобы не обрезать брызги,
    а лужа под прыгающими кадрами сохраняется вместе с телом.
    """
    print("sprites_mob3.png")
    img = load("sprites_mob3.png")
    if img is None:
        return
    if img.size != (1560, 1008):
        raise ValueError(f"Неожиданный размер sprites_mob3.png: {img.size}")
    rows = [
        ("idle", 0, 230, [0, 250, 505, 775, 1055, 1317, 1560]),
        ("walk", 230, 465, [0, 242, 505, 780, 1051, 1320, 1560]),
        ("jump", 465, 790, [0, 229, 457, 675, 897, 1136, 1338, 1560]),
        ("hurt", 790, 1008, [0, 247, 507, 760, 1050, 1300, 1560]),
    ]
    for animation, y0, y1, bounds in rows:
        frames = [img.crop((x0, y0, x1, y1)) for x0, x1 in zip(bounds, bounds[1:])]
        save_set(frames, f"mob3_{animation}")


# ---------------------------------------------------------------- mob4
def slice_mob4():
    """Строки имеют неодинаковый шаг: сохраняем отдельные ракурсы монстра."""
    print("sprites_mob4.png")
    img = load("sprites_mob4.png")
    if img is None:
        return
    if img.size != (1774, 887):
        raise ValueError(f"Неожиданный размер sprites_mob4.png: {img.size}")
    rows = [
        ("idle", 0, 230, [0, 279, 578, 906, 1222, 1505, 1774]),
        ("left", 230, 439, [0, 300, 595, 914, 1216, 1522, 1774]),
        ("back", 439, 652, [0, 291, 572, 882, 1191, 1494, 1774]),
        ("right", 652, 887, [0, 310, 548, 864, 1183, 1487, 1774]),
    ]
    for anim, y0, y1, bounds in rows:
        frames = [clean_edge_fragments(img.crop((x0, y0, x1, y1)))
                  for x0, x1 in zip(bounds, bounds[1:])]
        save_set(frames, f"mob4_{anim}")


# ---------------------------------------------------------------- fifth-level sprites
def slice_level5():
    """Сохранить подписанные ракурсы мобов и настоящие кадры монет/звезды."""
    mob5 = load("sprites_mob5.png")
    if mob5:
        if mob5.size != (1881, 836):
            raise ValueError("Неожиданный размер sprites_mob5.png")
        for name, y0, y1 in [("right", 60, 400), ("left", 460, 820)]:
            frames = row_components(mob5, y0, y1, 6)
            if len(frames) != 6: raise ValueError("Неверное число кадров mob5")
            save_set(frames, f"mob5_{name}")
    # Полные ячейки сохраняют отделённые капли и лужицы.
    for filename, size, bands in [
        ("sprites_mob6.png", (2079, 756), [("idle",0,288,7), ("walk",288,548,7), ("hurt",548,756,7)]),
        ("sprites_mob7.png", (1774, 887), [("idle",0,226,8), ("walk",520,700,8), ("hurt",700,887,8)])
    ]:
        img = load(filename)
        if img is None: continue
        if img.size != size: raise ValueError(f"Неожиданный размер {filename}")
        prefix = filename.removeprefix("sprites_").removesuffix(".png")
        for name, y0, y1, count in bands:
            frames = [clean_edge_fragments(img.crop((round(c * img.width/count), y0,
                round((c+1) * img.width/count), y1))) for c in range(count)]
            save_set(frames, f"{prefix}_{name}")
    coin = load("sprites_coin_blood.png")
    if coin:
        if coin.size != (1774, 887): raise ValueError("Неожиданный размер sprites_coin_blood.png")
        frames = row_components(coin, 0, 445, 8) + row_components(coin, 445, 887, 8)
        if len(frames) != 16: raise ValueError("Неверное число кадров монеты")
        save_set(frames, "coin_blood")
    star = load("sprites_star_blood.png")
    if star:
        if star.size != (2172, 724): raise ValueError("Неожиданный размер sprites_star_blood.png")
        frames = [star.crop((round(c*star.width/8), y0, round((c+1)*star.width/8), y1))
                  for y0,y1 in [(0,244), (244,483), (483,724)] for c in range(8)]
        save_set(frames, "star_blood")


# ---------------------------------------------------------------- boss
def slice_boss():
    """Лист с неравным шагом: движение, открытая пасть и ожидание."""
    img = load("sprites_boss_mob.png")
    if img is None: return
    if img.size != (1536, 1024): raise ValueError("Неожиданный размер sprites_boss_mob.png")
    rows = [
        ("walk", 35, 210, [0, 182, 344, 508, 720, 933, 1129, 1317, 1536]),
        ("idle", 790, 990, [840, 1013, 1176, 1334, 1536])
    ]
    for name, y0, y1, bounds in rows:
        frames = [clean_edge_fragments(img.crop((x0,y0,x1,y1))) for x0,x1 in zip(bounds,bounds[1:])]
        save_set(frames, f"boss_{name}")
    frames = row_components(img, 230, 470, 6)
    if len(frames) != 6: raise ValueError("Неверное число кадров boss_open")
    save_set(frames, "boss_open")
    # Отдельные красные шары из нижней строки листа.
    balls = [img.crop((x0, 810, x1, 910)) for x0, x1 in [(15, 120), (125, 230), (235, 345)]]
    save_set(balls, "boss_ball")


# ---------------------------------------------------------------- heart
def slice_heart():
    """32 кадра сердца из четырёх строк, выровненные для плавного вращения."""
    img = load("sprites_heart.png")
    if img is None: return
    if img.size != (1827, 861): raise ValueError("Неожиданный размер sprites_heart.png")
    frames = []
    for y0, y1 in [(0, 215), (215, 430), (430, 645), (645, 861)]:
        row = row_components(img, y0, y1, 8)
        if len(row) != 8: raise ValueError("Неверное число кадров сердца")
        frames.extend(row)
    save_set(frames, "heart")


# ---------------------------------------------------------------- star
def slice_star():
    """Нарезать 32 кадра звезды слева направо, сверху вниз."""
    print("sprites_star.png")
    img = load("sprites_star.png")
    if img is None:
        return
    cols, rows = 8, 4
    frames = []
    for row in range(rows):
        for col in range(cols):
            cell = img.crop((round(col * img.width / cols),
                             round(row * img.height / rows),
                             round((col + 1) * img.width / cols),
                             round((row + 1) * img.height / rows)))
            frames.append(cell)
    save_set(frames, "star")


# ---------------------------------------------------------------- main
def main():
    os.makedirs(OUT, exist_ok=True)
    slice_hero()
    slice_hero_ladder()
    slice_mob("sprites_mob1.png", "mob1")
    slice_mob("sprites_mob2.png", "mob2")
    slice_mob3()
    slice_mob4()
    slice_level5()
    slice_boss()
    slice_heart()
    slice_star()
    total = len([f for f in os.listdir(OUT) if f.endswith(".png")])
    print(f"Готово: {total} файлов в sprites/")


if __name__ == "__main__":
    sys.exit(main())
