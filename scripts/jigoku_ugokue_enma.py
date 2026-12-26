"""本物の地獄絵（河鍋暁斎「地獄極楽図」）を動かす。閻魔の場面・12秒

  python scripts/jigoku_ugokue_enma.py still 0,3.5,8.3   → out/jigoku/enma_<秒>.jpg
  python scripts/jigoku_ugokue_enma.py video <名前>        → out/jigoku/<名前>.mp4

出典：ColBase（https://colbase.nich.go.jp/collection_items/tnm/A-196）を加工して作成
座標はすべて元画像（3000x1766）のピクセル。
"""
import math
import os
import subprocess
import sys
import wave
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "photo/地獄の一日/colbase/tnm_A-196/A-196_C0054729.jpg"
OUT = ROOT / "out/jigoku"
FFMPEG = ROOT / "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"
W, H, FPS, DUR = 1920, 1080, 30, 12.0
ROAR = 8.0  # 閻魔が吠える時刻（秒）

img0 = cv2.imdecode(np.fromfile(SRC, np.uint8), cv2.IMREAD_COLOR)
PH, PW = img0.shape[:2]
D = 2  # 変形の計算は 1/2 の細かさで行う
GH, GW = PH // D, PW // D
gy, gx = np.mgrid[0:GH, 0:GW].astype(np.float32) * D
rng = np.random.default_rng(7)


def ss(a, b, x):
    x = min(1.0, max(0.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def poly(pts, soft, size=(GH, GW), div=D):
    m = np.zeros(size, np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts, np.float32) / div).astype(np.int32)], 255)
    return cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), soft / div)


def noise(size, sigma, seed):
    """上下左右がつながる、-1〜1 のゆるい模様"""
    n = np.random.default_rng(seed).standard_normal((size, size)).astype(np.float32)
    k = int(sigma * 4)
    n = cv2.GaussianBlur(cv2.copyMakeBorder(n, k, k, k, k, cv2.BORDER_WRAP), (0, 0), sigma)[k:-k, k:-k]
    return n / np.abs(n).max()


# ---------- 色：古い絹のように濃く、茶色く ----------
def grade(im):
    x = im.astype(np.float32) / 255
    x = np.clip(x, 0, 1) ** 1.75
    lum = x @ np.array([0.114, 0.587, 0.299], np.float32)
    x = lum[..., None] + (x - lum[..., None]) * 1.65
    x *= np.array([0.60, 0.86, 1.04], np.float32)  # BGR
    stain = cv2.resize(noise(512, 22, 1), (PW, PH), interpolation=cv2.INTER_CUBIC)
    fiber = cv2.resize(noise(1024, 1.2, 2), (PW, PH), interpolation=cv2.INTER_LINEAR)
    return np.clip(x * (1 + 0.16 * stain + 0.07 * fiber)[..., None], 0, 1).astype(np.float32)


# ---------- 目：黒目を消して、別に描く ----------
EYES = [
    ([(1912, 468), (1917, 463), (1924, 464), (1929, 473), (1929, 480), (1922, 484), (1915, 479)], (1920.5, 474.0), 5.0),
    ([(1950, 472), (1953, 462), (1962, 453), (1971, 453), (1976, 458), (1974, 467), (1966, 475), (1958, 478), (1951, 476)], (1961.5, 465.5), 6.2),
]
clean = img0.astype(np.float32)
full_eye = []
for pts, c, r in EYES:
    m = poly(pts, 0.8, (PH, PW), 1)
    full_eye.append(m)
    clean = clean * (1 - m[..., None]) + np.array([226, 230, 233], np.float32) * m[..., None]

# ---------- 鏡：罪の場面を消した「空の鏡」も用意する ----------
MIRROR_FIG = [(1268, 690), (1428, 690), (1432, 925), (1398, 944), (1380, 958), (1335, 958), (1303, 905), (1312, 830), (1308, 775), (1268, 765)]
mf_hard = (poly(MIRROR_FIG, 0.6, (PH, PW), 1) > 0.5).astype(np.uint8)
y0, y1, x0, x1 = 660, 1000, 1230, 1470
patch = cv2.inpaint(clean[y0:y1, x0:x1].astype(np.uint8), mf_hard[y0:y1, x0:x1], 5, cv2.INPAINT_TELEA)
patch = cv2.GaussianBlur(patch.astype(np.float32), (0, 0), 14)
empty = clean.copy()
mm = cv2.GaussianBlur(mf_hard.astype(np.float32), (0, 0), 5)[y0:y1, x0:x1, None]
empty[y0:y1, x0:x1] = clean[y0:y1, x0:x1] * (1 - mm) + patch * mm
base, base_empty = grade(clean), grade(empty)
# 罪の場面は淡いので、線と色だけを濃くする
q = np.clip(base[y0:y1, x0:x1] / np.maximum(base_empty[y0:y1, x0:x1], 1e-3), 0.05, 1.1) ** 2.6
base[y0:y1, x0:x1] = base[y0:y1, x0:x1] * (1 - mm) + base_empty[y0:y1, x0:x1] * q * mm
MIRROR = np.zeros((PH, PW), np.float32)
cv2.ellipse(MIRROR, (1335, 790), (118, 205), 0, 0, 360, 1.0, -1)
SINNER = poly([(1180, 790), (1240, 760), (1302, 775), (1306, 905), (1300, 960), (1290, 1070), (1180, 1070)], 6, (PH, PW), 1)
MIRROR = cv2.GaussianBlur(MIRROR, (0, 0), 8) * (1 - SINNER)

# ---------- 動かす部品（形、境目のぼかし幅） ----------
M = {
    "head": poly([(1880, 345), (2065, 345), (2055, 440), (2040, 540), (1990, 590), (1900, 580), (1865, 520), (1880, 440)], 24),
    "jaw": poly([(1915, 517), (1985, 517), (1992, 545), (1960, 575), (1915, 560)], 7),
    "brow": poly([(1903, 440), (1990, 438), (1990, 452), (1903, 458)], 5),
    "hand": poly([(1752, 625), (1800, 625), (1850, 730), (1845, 790), (1755, 800)], 12),
    "kagu": poly([(1500, 190), (1560, 140), (1700, 170), (1730, 300), (1760, 400), (1700, 460), (1530, 400), (1500, 330)], 22),
    "hair": poly([(1690, 200), (1800, 120), (1950, 60), (1950, 110), (1830, 220), (1740, 330), (1690, 330)], 18),
    "ribbon": poly([(1560, 150), (1650, 40), (1880, 20), (1880, 60), (1700, 120), (1600, 180)], 14),
    "off1": poly([(1500, 480), (1700, 480), (1700, 590), (1650, 650), (1580, 640), (1500, 560)], 18),
    "off2": poly([(1725, 440), (1840, 440), (1840, 600), (1790, 630), (1735, 600)], 14),
    "off3": poly([(2190, 570), (2285, 565), (2285, 680), (2230, 720), (2190, 700)], 16),
    "off4": poly([(2230, 440), (2490, 440), (2490, 590), (2400, 610), (2300, 600)], 18),
    # 鏡の前の鬼と、髪をつかまれた亡者
    "oniarm": poly([(1140, 790), (1215, 760), (1310, 765), (1310, 860), (1260, 860), (1160, 850)], 16),
    "sinner": poly([(1180, 790), (1240, 770), (1310, 775), (1310, 900), (1300, 1060), (1215, 1080), (1190, 930)], 16),
    "onihead": poly([(1060, 640), (1200, 640), (1200, 720), (1160, 800), (1070, 760)], 18),
    "onihair": poly([(1070, 650), (1210, 630), (1210, 700), (1100, 710)], 14),
    "oni2": poly([(925, 600), (1025, 600), (1020, 720), (940, 720)], 16),
    "oni2jaw": poly([(955, 703), (1015, 703), (1012, 725), (960, 728)], 6),
    "sash": poly([(1165, 930), (1240, 960), (1245, 1010), (1170, 990)], 10),
    # 手前の鬼
    "whip": poly([(1540, 670), (1580, 670), (1730, 980), (1745, 1070), (1690, 1085), (1660, 1000)], 20),
    "fgjaw": poly([(1610, 1163), (1665, 1155), (1665, 1185), (1625, 1190)], 7),
    "fghead": poly([(1510, 1080), (1700, 1060), (1710, 1190), (1510, 1200)], 24),
    "drag": poly([(1770, 1200), (1860, 1200), (1990, 1250), (2060, 1300), (2060, 1420), (1950, 1400), (1840, 1320)], 26),
    # 吊られた鬼をかつぐ鬼、奪衣婆
    "roast": poly([(370, 750), (560, 740), (580, 900), (480, 970), (370, 930)], 24),
    "baba": poly([(2330, 90), (2420, 90), (2420, 200), (2330, 200)], 18),
}
SOULS = [(1805, 1090, 45, 70), (1930, 1120, 60, 70), (2000, 1050, 40, 40), (2080, 1060, 60, 100), (2160, 1260, 60, 100),
         (1300, 1180, 130, 45), (1230, 1315, 130, 45), (1330, 1530, 50, 110), (1440, 1490, 50, 110), (2140, 320, 70, 60)]
SM = []
for cx, cy, rx, ry in SOULS:
    d = np.sqrt(((gx - cx) / rx) ** 2 + ((gy - cy) / ry) ** 2)
    SM.append(np.clip(1.5 - d, 0, 1) ** 2 * (3 - 2 * np.clip(1.5 - d, 0, 1)))

# 炎は「流れ」で動かす（2枚をずらしながら重ねて、立ちのぼり続けるように見せる）
flame = poly([(-60, 930), (330, 940), (420, 1130), (560, 1250), (690, 1200), (700, 1800), (-60, 1800)], 60)
wisp = poly([(2060, 1766), (2600, 1300), (3060, 1000), (3060, 1800)], 70) * 0.7 + poly([(1500, 1766), (1880, 1400), (2050, 1330), (1960, 1500), (1700, 1800)], 40) * 0.5
fan = np.clip((gx - 330) / 700, -0.45, 0.7)  # 炎の根元から扇形にひろがる
FLOW = np.dstack([flame * fan * 95 + wisp * 55, -flame * 95 - wisp * 45]).astype(np.float32)
nA, nB = noise(512, 16, 4), noise(512, 16, 5)
sm1, sm2 = noise(512, 26, 11), noise(512, 13, 12)


def tile(n, x, y):
    return cv2.remap(n, np.mod(x, 511).astype(np.float32), np.mod(y, 511).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def displacement(t):
    dx, dy = np.zeros((GH, GW), np.float32), np.zeros((GH, GW), np.float32)

    def move(m, x, y):
        nonlocal dx, dy
        dx += m * x
        dy += m * y

    def rot(m, cx, cy, deg):
        a = math.radians(deg)
        move(m, (gx - cx) * (math.cos(a) - 1) - (gy - cy) * math.sin(a), (gx - cx) * math.sin(a) + (gy - cy) * (math.cos(a) - 1))

    s = math.sin
    roar = ss(ROAR, ROAR + 0.22, t) * (1 - 0.55 * ss(ROAR + 1.9, ROAR + 3.0, t))
    shake = roar * s(t * 47)
    # 閻魔：鏡の方へ首をひねり、いったん顎をひいて、吠える
    turn = ss(5.6, 6.5, t)
    tame = ss(7.2, 7.8, t) * (1 - ss(ROAR, ROAR + 0.12, t))
    rot(M["head"], 1975, 570, 1.0 * s(t * 1.3) - 3.2 * turn + 3.4 * tame - 3.6 * roar + 0.5 * shake)
    move(M["head"], -9 * roar, 5 * tame + 3 * roar)
    move(M["jaw"], 0, -7 * (1 - roar) + 11 * roar + 2.2 * shake)
    move(M["brow"], 0, 3.5 * turn - 5 * roar)
    lift = ss(7.1, 7.8, t) * (1 - ss(ROAR - 0.03, ROAR + 0.08, t))
    rot(M["hand"], 1850, 770, 7 * lift + 0.9 * s(t * 2.1))
    move(M["hand"], 0, -20 * lift)
    # 見る目・嗅ぐ鼻：雲にのってただよう
    move(M["kagu"] + M["hair"] * 0.5, 7 * s(t * 0.9), 10 * s(t * 1.25))
    move(M["hair"], 0, 11 * np.sin(gx / 34 - t * 4.2))
    move(M["ribbon"], 0, 9 * np.sin(gx / 42 - t * 3.6))
    # 役人たち
    rot(M["off1"], 1610, 640, 2.4 * s(t * 1.1) + 3 * roar)
    rot(M["off2"], 1780, 600, 1.8 * s(t * 0.9 + 1) + 4 * roar)
    rot(M["off3"], 2240, 690, 2.2 * s(t * 1.0 + 2) - 4 * roar)
    rot(M["off4"], 2350, 590, 1.8 * s(t * 0.8 + 3) - 3 * roar)
    # 鬼が亡者の髪をつかんで、鏡へ押しつける
    pull = s(t * 2.6) + 0.35 * s(t * 6.1)
    move(M["oniarm"], 9 * pull, 4 * pull)
    rot(M["sinner"], 1245, 1050, 2.2 * pull)
    move(M["sinner"], 1.6 * s(t * 31), 0)
    rot(M["onihead"], 1100, 770, 4 * s(t * 2.6 - 0.6))
    move(M["onihair"], 0, 6 * np.sin(gx / 20 - t * 5))
    rot(M["oni2"], 975, 715, 4.5 * s(t * 1.1 + 0.5))
    move(M["oni2jaw"], 0, 5 * max(0, s(t * 3.1)))
    move(M["sash"], 0, 7 * np.sin(gx / 16 - t * 6))
    # 手前の鬼：棒をふり、亡者を引きずる
    rot(M["whip"], 1690, 1090, 4.5 * s(t * 2.2))
    rot(M["fghead"], 1560, 1190, 2.5 * s(t * 2.2 - 0.5))
    move(M["fgjaw"], 0, 5 * max(0, s(t * 4.4)))
    move(M["drag"], -10 * max(0, s(t * 2.2)), 3 * s(t * 2.2))
    rot(M["roast"], 600, 790, 3.5 * s(t * 1.5))
    rot(M["baba"], 2380, 200, 3 * s(t * 1.2))
    for i, m in enumerate(SM):  # 亡者はふるえ、吠え声でちぢみあがる
        move(m, 1.3 * s(t * 26 + i * 2) * (0.5 + 1.6 * roar), 2.6 * s(t * 1.8 + i * 1.7) + 7 * roar)
    # 炎と煙のゆらぎ
    f = np.abs(flame) + np.abs(wisp)
    move(f, 13 * tile(nA, gx * 0.35, gy * 0.35 + t * 95), 9 * tile(nB, gx * 0.35, gy * 0.35 + t * 95))
    # 絵全体の、ごくわずかな息づかい
    move(1.0, 1.4 * tile(nA, gx * 0.2 + t * 9, gy * 0.2), 1.4 * tile(nB, gx * 0.2, gy * 0.2 + t * 9))
    return dx, dy


KEYS = [  # 秒, 中心x, 中心y, 見える幅
    (0.0, 1500, 883, 2930), (1.5, 1480, 890, 2800), (3.2, 1205, 830, 1060), (4.7, 1235, 815, 980),
    (6.0, 1905, 700, 1330), (7.0, 1935, 610, 980), (7.9, 1950, 520, 720), (8.2, 1948, 500, 610), (12.0, 1950, 505, 690)]


def camera(t):
    k = np.array(KEYS)
    i = min(len(KEYS) - 2, max(0, int(np.searchsorted(k[:, 0], t, "right")) - 1))
    p = ss(k[i, 0], k[i + 1, 0], t)
    a, b = k[i], k[i + 1]
    cx, cy = a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p
    w = math.exp(math.log(a[3]) + (math.log(b[3]) - math.log(a[3])) * p)
    q = max(0, t - ROAR)
    amp = w * 0.011 * math.exp(-q * 2.4) if t >= ROAR else 0
    cx += amp * math.sin(t * 71) + w * 0.002 * math.sin(t * 1.1)
    cy += amp * math.sin(t * 83 + 1) + w * 0.002 * math.sin(t * 0.8)
    return float(cx), float(cy), float(w)


oy, ox = np.mgrid[0:H, 0:W].astype(np.float32)
VIG = np.clip(1.12 - 0.62 * (((ox - W / 2) / (W * 0.62)) ** 2 + ((oy - H / 2) / (H * 0.68)) ** 2), 0.16, 1)[..., None]
SP = [(rng.random(), rng.random(), rng.random(), rng.random()) for _ in range(90)]


def frame(t):
    # 黒目と鏡を絵に描きこむ
    seen = ss(2.7, 4.2, t)
    tex = base.copy()
    ys, xs = slice(560, 1010), slice(1200, 1475)
    tex[ys, xs] = base_empty[ys, xs] * (1 - seen) + base[ys, xs] * seen
    glow = seen * (0.12 + 0.14 * math.sin(t * 5) + 0.06 * math.sin(t * 13.7))
    tex[ys, xs] += MIRROR[ys, xs, None] * np.array([0.12, 0.30, 0.42], np.float32) * glow
    roar = ss(ROAR, ROAR + 0.15, t)
    look = ss(5.7, 5.95, t)  # ぎょろりと鏡（左）を見て、吠える時は正面へ
    lx = 3.5 * (1 - look) - 5.0 * look + 5.2 * roar + 0.5 * math.sin(t * 23) * roar
    ly = 4.0 * (1 - look) + 1.0 * look + 0.3 * roar
    ey, ex = np.mgrid[440:500, 1900:1990].astype(np.float32)
    for (pts, (cx, cy), r), m in zip(EYES, full_eye):
        rr = r * (1 - 0.34 * roar)
        d = np.sqrt((ex - cx - lx * r / 5.6) ** 2 + (ey - cy - ly * r / 5.6) ** 2)
        a = np.clip(rr - d + 0.5, 0, 1) * m[440:500, 1900:1990]
        core = np.clip(rr * 0.55 - d + 0.5, 0, 1)[..., None]
        col = np.array([0.05, 0.12, 0.20], np.float32) * (1 - core) + 0.012 * core
        tex[440:500, 1900:1990] = tex[440:500, 1900:1990] * (1 - a[..., None]) + col * a[..., None]

    cx, cy, w = camera(t)
    z = w / W
    px, py = (ox - W / 2) * z + cx, (oy - H / 2) * z + cy
    dx, dy = displacement(t)
    look_up = lambda a: cv2.remap(a, px / D, py / D, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    vx, vy = look_up(dx), look_up(dy)
    fl = look_up(FLOW)
    interp = cv2.INTER_CUBIC if z < 1 else cv2.INTER_AREA if False else cv2.INTER_LINEAR
    src = tex if z < 1.15 else cv2.GaussianBlur(tex, (0, 0), 0.42 * z)
    ph = (t / 1.5) % 1
    im = None
    for p in (ph, (ph + 0.5) % 1):
        k = 1 - abs(2 * p - 1)
        layer = cv2.remap(src, px - vx - fl[..., 0] * (p - 0.5), py - vy - fl[..., 1] * (p - 0.5), interp, borderMode=cv2.BORDER_REFLECT)
        im = layer * k if im is None else im + layer * k
    # 絹の外は闇
    edge = np.clip(np.minimum(np.minimum(px, PW - px), np.minimum(py, PH - py)) / 12, 0, 1)[..., None]
    im = im * edge
    # 漂う煙（絵の中を流れる）
    s = tile(sm1, px * 0.30 - t * 16, py * 0.42 + t * 7) + 0.6 * tile(sm2, px * 0.34 - t * 26, py * 0.40 + t * 15)
    im *= (1 - 0.42 * np.clip(s * 1.5 - 0.12, 0, 1))[..., None]
    # 炎の照り返しと火の粉
    fm = look_up(flame)[..., None]
    fk = 0.5 + 0.5 * math.sin(t * 9) * math.sin(t * 5.3 + 1)
    im = im * (1 + fm * np.array([-0.35, -0.12, 0.42], np.float32) * (0.7 + 0.5 * fk))
    heat = 0.06 + 0.26 * roar * (0.75 + 0.25 * fk)
    im += (np.clip(oy / H - 0.35, 0, 1) ** 1.6)[..., None] * np.array([0.02, 0.22, 0.80], np.float32) * heat
    sparks = np.zeros((H // 2, W // 2), np.float32)
    n = int(18 + 72 * roar)
    for i, (a, b, c, d) in enumerate(SP[:n]):
        p = (t * (0.13 + 0.2 * b) + c) % 1
        x, y = (a + 0.03 * math.sin(t * 1.7 + i)) * W / 2, (1.05 - 1.15 * p) * H / 2
        cv2.circle(sparks, (int(x * 16), int(y * 16)), int((0.7 + 2.4 * d ** 3) * 16), math.sin(p * math.pi) * (0.65 + 0.35 * math.sin(t * 11 + i)), -1, cv2.LINE_AA, 4)
    sparks = cv2.resize(sparks + 1.5 * cv2.GaussianBlur(sparks, (0, 0), 5), (W, H))
    im += sparks[..., None] * np.array([0.10, 0.42, 1.0], np.float32)
    # ろうそくの明滅、周辺を落とす、始まりと終わり
    lum = (0.95 + 0.035 * math.sin(t * 8.7) + 0.025 * math.sin(t * 14.9)) * ss(0, 0.7, t) * (1 - ss(DUR - 0.6, DUR - 0.05, t))
    im = im * VIG * lum * 1.12
    grain = np.random.default_rng(int(t * FPS)).normal(0, 0.010, (H, W, 1)).astype(np.float32)
    return (np.clip(im + grain, 0, 1) * 255 + 0.5).astype(np.uint8)


def jpeg(i):
    return cv2.imencode(".jpg", frame(i / FPS), [cv2.IMWRITE_JPEG_QUALITY, 97])[1].tobytes()


def sound(path):
    """試作の環境音（風・太鼓）の7秒目からに、鏡の鈴と吠え声の轟きを足す"""
    with wave.open(str(ROOT / "public/jigoku/ambience.wav")) as w:
        sr, ch = w.getframerate(), w.getnchannels()
        w.setpos(7 * sr)
        a = np.frombuffer(w.readframes(int(DUR * sr)), np.int16).astype(np.float32).reshape(-1, ch)[:, 0] / 32768
    r = np.random.default_rng(3)

    def add(at, sig):
        i = int(at * sr)
        n = min(len(sig), len(a) - i)
        a[i:i + n] += sig[:n]

    tt = np.arange(int(3.6 * sr)) / sr
    add(3.0, 0.05 * sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in ((1760, 1.6), (2637, 2.4), (4186, 3.5))))
    for at in (5.7, 7.2, 7.6):
        add(at, 0.35 * np.sin(2 * np.pi * (52 * tt + 3 * (1 - np.exp(-tt * 18)))) * np.exp(-tt * 5))
    add(ROAR, 0.75 * np.sin(2 * np.pi * (41 * tt + 5 * (1 - np.exp(-tt * 14)))) * np.exp(-tt * 1.7))
    nz = r.standard_normal(len(tt))
    F = np.fft.rfft(nz)
    fr = np.fft.rfftfreq(len(tt), 1 / sr)
    F *= np.exp(-((np.log(np.maximum(fr, 1) / 210)) ** 2) / 0.55)
    nz = np.fft.irfft(F, len(tt))
    nz /= np.abs(nz).max()
    growl = nz * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * (34 * tt + 1.5 * np.sin(tt * 9))))) * np.minimum(tt / 0.06, 1) * np.exp(-np.maximum(tt - 1.3, 0) * 2.2)
    add(ROAR, 0.55 * growl)
    fade = np.minimum(1, (DUR - np.arange(len(a)) / sr) / 0.7)
    a = np.tanh(a * fade * 1.1) * 0.9
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


if __name__ == "__main__":
    mode, arg = sys.argv[1], sys.argv[2]
    OUT.mkdir(parents=True, exist_ok=True)
    if mode == "still":
        for t in arg.split(","):
            cv2.imencode(".jpg", frame(float(t)), [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tofile(OUT / f"enma_{t}.jpg")
    else:
        wav = OUT / "_enma.wav"
        sound(wav)
        p = subprocess.Popen([str(FFMPEG), "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-", "-i", str(wav),
                              "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(OUT / f"{arg}.mp4")], stdin=subprocess.PIPE)
        with Pool(min(9, (os.cpu_count() or 8) * 2 // 3), cv2.setNumThreads, (1,)) as pool:
            for b in pool.imap(jpeg, range(int(DUR * FPS)), chunksize=4):
                p.stdin.write(b)
        p.stdin.close()
        code = p.wait()
        wav.unlink()
        sys.exit(code)
