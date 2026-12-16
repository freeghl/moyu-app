"""Build DeepSeek-niang sprite sheets, summon sprite and roster from generated raw art."""
import json
import os
import shutil

import cv2
import numpy as np
from PIL import Image

ROOT = r'D:/front/moyu-app'
RAW = os.path.join(ROOT, 'outputs/deepseek-assets/raw')
GAME = os.path.join(ROOT, 'src/renderer/src/tools/game/pixel-duel')
SRC_3VIEW = os.path.join(ROOT, 'outputs/deepseek-tan-turnaround/deepseek-3view.png')
SRC_CHIBI = os.path.join(ROOT, 'outputs/deepseek-tan-turnaround/deepseek-chibi-3view.png')

SHEETS = {
    'hero': ('2D_anime_fighting_game_charact_2026-12-16T01-51-50.png', 4, 3),
    'run': ('2D_anime_fighting_game_sprite__2026-12-16T01-53-27.png', 3, 2),
    'punch': ('2D_anime_fighting_game_sprite__2026-12-16T01-53-44.png', 3, 2),
    'rise': ('2D_anime_fighting_game_sprite__2026-12-16T01-53-36.png', 3, 2),
    'spin': ('2D_anime_fighting_game_sprite__2026-12-16T01-55-16.png', 3, 2),
    'down': ('2D_anime_fighting_game_sprite__2026-12-16T01-55-08.png', 3, 2),
}
PORTRAIT = 'Dynamic_anime_fighting_game_ch_2026-12-16T01-55-02.png'


def cutout(path: str) -> np.ndarray:
    """Remove white background connected to the border, keep interior whites."""
    bgr = cv2.imread(path, cv2.IMREAD_COLOR)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    white = (rgb.min(axis=2) > 235).astype(np.uint8)
    _, labels = cv2.connectedComponents(white, connectivity=4)
    border = set(np.unique(np.concatenate([
        labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]
    ])).tolist())
    border.discard(0)
    bg = np.isin(labels, list(border))
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    return np.dstack([rgb, alpha])


def bands(mask: np.ndarray, axis: int, expected: int):
    """Split axis into content bands separated by fully transparent gutters."""
    occ = (mask > 16).any(axis=axis)
    runs = []
    start = None
    for i, v in enumerate(occ):
        if v and start is None:
            start = i
        elif not v and start is not None:
            runs.append((start, i))
            start = None
    if start is not None:
        runs.append((start, len(occ)))
    runs = [r for r in runs if r[1] - r[0] > 8]
    while len(runs) > expected:
        gap, at = min((runs[i + 1][0] - runs[i][1], i) for i in range(len(runs) - 1))
        runs[at] = (runs[at][0], runs[at + 1][1])
        del runs[at + 1]
    if len(runs) != expected:
        raise RuntimeError(f'expected {expected} bands, got {runs}')
    return runs


def slice_sheet(rgba: np.ndarray, cols: int, rows: int):
    xbands = bands(rgba[:, :, 3], 0, cols)
    ybands = bands(rgba[:, :, 3], 1, rows)
    frames = []
    for y0, y1 in ybands:
        for x0, x1 in xbands:
            cell = rgba[y0:y1, x0:x1]
            ys, xs = np.where(cell[:, :, 3] > 16)
            bx0, bx1 = xs.min(), xs.max() + 1
            by0, by1 = ys.min(), ys.max() + 1
            frames.append(cell[by0:by1, bx0:bx1].copy())
    return frames


def foot_x(img: np.ndarray) -> float:
    a = img[:, :, 3]
    h = a.shape[0]
    strip = a[max(0, int(h * 0.88)):, :]
    ys, xs = np.where(strip > 96)
    if xs.size < 8:
        ys, xs = np.where(a > 96)
    return float(np.median(xs))


def place_frames(frames, out_w, out_h, cols, rows, target_h, max_w, max_h, bottom_margin, display_h):
    cell_w, cell_h = out_w // cols, out_h // rows
    heights = sorted(f.shape[0] for f in frames)
    ref = float(heights[int(len(heights) * 0.65)])
    base = target_h / ref
    sheet = Image.new('RGBA', (out_w, out_h), (0, 0, 0, 0))
    rects = []
    for i, f in enumerate(frames):
        r, c = divmod(i, cols)
        h, w = f.shape[:2]
        s = min(base, max_w / w, max_h / h)
        sw, sh = max(1, round(w * s)), max(1, round(h * s))
        pil = Image.fromarray(f, 'RGBA').resize((sw, sh), Image.LANCZOS)
        fx = foot_x(f) * s
        px = round(c * cell_w + cell_w / 2 - fx)
        py = round(r * cell_h + cell_h - bottom_margin - sh)
        sheet.alpha_composite(pil, (px, py))
        rects.append([c * cell_w, r * cell_h, cell_w, cell_h, display_h, 0.5])
        print(f'  frame {i:2d} r{r}c{c}: raw {w}x{h} -> {sw}x{sh} scale {s:.3f}')
    return sheet, rects


# ---- hero sheet (frames 0..11) ----
hero_rgba = cutout(os.path.join(RAW, SHEETS['hero'][0]))
hero_frames = slice_sheet(hero_rgba, 4, 3)
assert len(hero_frames) == 12
print('hero sheet:')
hero_img, hero_rects = place_frames(hero_frames, 1448, 1086, 4, 3, 322, 348, 336, 0, 78)
hero_img.save(os.path.join(GAME, 'hero6.png'))

# ---- motion sheet (rows: run, punch, rise, spin, down) ----
motion_frames = []
for key in ['run', 'punch', 'rise', 'spin', 'down']:
    rgba = cutout(os.path.join(RAW, SHEETS[key][0]))
    frames = slice_sheet(rgba, 3, 2)
    assert len(frames) == 6, (key, len(frames))
    motion_frames.extend(frames)
print('motion sheet:')
motion_img, motion_rects = place_frames(motion_frames, 1374, 1145, 6, 5, 205, 223, 214, 0, 76)
motion_img.save(os.path.join(GAME, 'motion6.png'))

print('HERO_RECTS =', json.dumps(hero_rects))
print('MOTION_RECTS =', json.dumps(motion_rects))

# ---- chibi summon (front + side) ----
chibi_rgba = cutout(SRC_CHIBI)
a = chibi_rgba[:, :, 3]
_, labels, stats, _ = cv2.connectedComponentsWithStats((a > 16).astype(np.uint8), connectivity=8)
comps = [i for i in range(1, len(stats))
         if stats[i, cv2.CC_STAT_TOP] < 100 and stats[i, cv2.CC_STAT_HEIGHT] > 300]
comps.sort(key=lambda i: stats[i, cv2.CC_STAT_LEFT])  # front, side, back
assert len(comps) == 3, [tuple(stats[i]) for i in comps]
names = ['chibi-front.png', 'chibi-side.png', 'chibi-back.png']
for idx, comp in enumerate(comps):
    x, y, w, h = (int(stats[comp, k]) for k in (
        cv2.CC_STAT_LEFT, cv2.CC_STAT_TOP, cv2.CC_STAT_WIDTH, cv2.CC_STAT_HEIGHT))
    crop = chibi_rgba[y:y + h, x:x + w]
    Image.fromarray(crop, 'RGBA').save(os.path.join(GAME, names[idx]))
    print('chibi', names[idx], w, h)

# ---- roster (4 cols x 2 rows, 512px tiles) ----
if not os.path.exists(os.path.join(RAW, 'roster-original.png')):
    shutil.copyfile(os.path.join(GAME, 'roster.png'), os.path.join(RAW, 'roster-original.png'))
old = Image.open(os.path.join(RAW, 'roster-original.png')).convert('RGB')
new = Image.new('RGB', (2048, 1024), (21, 16, 32))
for i in range(6):
    oc, orow = i % 3, i // 3
    tile = old.crop((oc * 512, orow * 512, (oc + 1) * 512, (orow + 1) * 512))
    nc, nrow = i % 4, i // 4
    new.paste(tile, (nc * 512, nrow * 512))

portrait = Image.open(os.path.join(RAW, PORTRAIT)).convert('RGB').crop((0, 0, 900, 900)).resize((512, 512), Image.LANCZOS)
new.paste(portrait, (2 * 512, 1 * 512))
new.save(os.path.join(GAME, 'roster.png'))
print('built roster.png 2048x1024; hero6/motion6/chibi saved')
