# 世界はまだ途中 MV「空から落ちて、ドンで現実に着く」試作（サビ1の頭）
# 線だけのポリゴンの街を上から見る → ジェットコースターみたいに落ちる → 59.52 ドン！で着地、街に一気に色がつく
# 使い方: python scripts/sekai_drop_test.py [開始秒] [終了秒] [出力] / python scripts/sekai_drop_test.py still 秒 秒 ...
import math, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public', 'sekai-mada-tochu')
FONT = os.path.join(ROOT, 'public', 'fonts', 'ShipporiMincho-SemiBold.ttf')
W, H, FPS = 1920, 1080, 30
HIT = 59.52
DROP0 = 58.75           # 落ちはじめ
CLIMB0 = 57.2           # ゆっくり上がりはじめ
NEAR = 0.25
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
def ease_io(x): x = clamp(x); return x * x * (3 - 2 * x)
def ease_out(x): x = clamp(x); return 1 - (1 - x) ** 3

# ---------- 街をつくる ----------
rng = np.random.default_rng(42)
V = []; F = []   # F: (v0,v1,v2,v3, layer, b,g,r, nx,ny,nz, floors, kind)  kind: 0ふつう 1窓のある壁 2ガラスの壁
BLD = []         # 影を落とす箱 (x0,x1,z0,z1,y0,y1)
def add_quad(pts, col, layer, n, floors=0, kind=0):
    i = len(V); V.extend(pts)
    F.append((i, i + 1, i + 2, i + 3, layer, *col, *n, floors, kind))

def add_box(x0, x1, z0, z1, y0, y1, col, floors=True, kind=0, shadow=True):
    fl = max(0, int((y1 - y0) / 3.6)) if floors else 0
    add_quad([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], col, 2, (0, 1, 0))       # 屋上
    add_quad([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], col, 2, (0, 0, -1), fl, kind)
    add_quad([(x1, y0, z1), (x0, y0, z1), (x0, y1, z1), (x1, y1, z1)], col, 2, (0, 0, 1), fl, kind)
    add_quad([(x0, y0, z1), (x0, y0, z0), (x0, y1, z0), (x0, y1, z1)], col, 2, (-1, 0, 0), fl, kind)
    add_quad([(x1, y0, z0), (x1, y0, z1), (x1, y1, z1), (x1, y1, z0)], col, 2, (1, 0, 0), fl, kind)
    if shadow: BLD.append((x0, x1, z0, z1, y0, y1))

def add_tri(a, b, c, col, center):
    n = np.cross(np.subtract(b, a), np.subtract(c, a)); n = n / (np.linalg.norm(n) + 1e-9)
    if np.dot(n, np.subtract(a, center)) < 0: n = -n
    add_quad([a, b, c, c], col, 2, tuple(n))

def add_tree(x, z, s=1.0):
    add_box(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 0, 2.8 * s, (45, 62, 80), False, shadow=False)
    g = np.array((55, 115, 70)) + rng.integers(-12, 12, 3)
    cy, ry, rr = 4.8 * s, 2.0 * s, 2.3 * s
    topp, botp = (x, cy + ry * 1.25, z), (x, cy - ry * 1.15, z)
    N8 = 8
    up_r = [(x + rr * .95 * math.cos(k * 2 * math.pi / N8), cy + ry * .45, z + rr * .95 * math.sin(k * 2 * math.pi / N8)) for k in range(N8)]
    lo_r = [(x + rr * math.cos((k + .5) * 2 * math.pi / N8), cy - ry * .35, z + rr * math.sin((k + .5) * 2 * math.pi / N8)) for k in range(N8)]
    for k in range(N8):
        k2 = (k + 1) % N8
        add_tri(up_r[k], up_r[k2], topp, tuple(int(v) for v in g * 1.12), (x, cy, z))
        add_tri(up_r[k], lo_r[k], up_r[k2], tuple(int(v) for v in g), (x, cy, z))
        add_tri(lo_r[k], lo_r[k2], up_r[k2], tuple(int(v) for v in g * 0.95), (x, cy, z))
        add_tri(lo_r[k2], lo_r[k], botp, tuple(int(v) for v in g * 0.78), (x, cy, z))
    BLD.append((x - rr * .8, x + rr * .8, z - rr * .8, z + rr * .8, cy - ry * .6, cy + ry))

CAR_COL = [(235, 235, 235), (200, 200, 205), (40, 40, 45), (50, 50, 170), (150, 90, 40), (210, 215, 220), (70, 70, 75), (90, 160, 200)]
CARS = []   # (頂点の始まり, 終わり, 速さ)
def add_car(x, z, ang_z=True, speed=0.0):
    v0 = len(V)
    col = CAR_COL[rng.integers(len(CAR_COL))]
    L, Wd = 4.4, 1.75
    if ang_z:
        add_box(x - Wd / 2, x + Wd / 2, z - L / 2, z + L / 2, 0.25, 1.0, col, False, shadow=False)
        add_box(x - Wd / 2 + .12, x + Wd / 2 - .12, z - 1.0, z + 1.1, 1.0, 1.5, (60, 55, 50), False, shadow=False)
    else:
        add_box(x - L / 2, x + L / 2, z - Wd / 2, z + Wd / 2, 0.25, 1.0, col, False, shadow=False)
        add_box(x - 1.0, x + 1.1, z - Wd / 2 + .12, z + Wd / 2 - .12, 1.0, 1.5, (60, 55, 50), False, shadow=False)
    CARS.append((v0, len(V), speed))

PAL = [(225, 228, 230), (180, 200, 215), (190, 192, 194), (150, 155, 160), (95, 115, 150), (195, 215, 225),
       (115, 117, 122), (105, 130, 170), (205, 210, 212), (165, 180, 190)]
GLASS = [(130, 110, 80), (160, 128, 90), (140, 135, 125), (120, 105, 90)]
BW = 52; ROAD = 12; AVE = 12   # 道の間隔・幅（大通りは x=0、片側12m）
# 地面（アスファルト）
add_quad([(-4000, 0, -4000), (4000, 0, -4000), (4000, 0, 4000), (-4000, 0, 4000)], (88, 92, 98), 0, (0, 1, 0))
for i in range(-14, 14):
    for j in range(-8, 26):
        x0, x1 = i * BW + ROAD / 2, (i + 1) * BW - ROAD / 2
        if i == 0: x0 = AVE
        if i == -1: x1 = -AVE
        z0, z1 = j * BW + ROAD / 2, (j + 1) * BW - ROAD / 2
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        park = rng.random() < 0.07 and abs(i) > 1
        add_quad([(x0, .05, z0), (x1, .05, z0), (x1, .05, z1), (x0, .05, z1)],
                 (80, 140, 95) if park else (165, 172, 176), 1, (0, 1, 0))
        if park:
            for _ in range(7): add_tree(rng.uniform(x0 + 3, x1 - 3), rng.uniform(z0 + 3, z1 - 3), rng.uniform(0.9, 1.4))
            continue
        down = math.exp(-(cx ** 2 + (cz - 260) ** 2) / 380 ** 2)
        nx = 1 if (x1 - x0) < 30 else rng.integers(1, 3); nz = rng.integers(1, 3)
        ix0, ix1, iz0, iz1 = x0 + 3, x1 - 3, z0 + 3, z1 - 3
        for a_ in range(nx):
            for b_ in range(nz):
                lx0 = ix0 + (ix1 - ix0) * a_ / nx + (1 if a_ else 0); lx1 = ix0 + (ix1 - ix0) * (a_ + 1) / nx - (1 if a_ < nx - 1 else 0)
                lz0 = iz0 + (iz1 - iz0) * b_ / nz + (1 if b_ else 0); lz1 = iz0 + (iz1 - iz0) * (b_ + 1) / nz - (1 if b_ < nz - 1 else 0)
                h = 7 + rng.gamma(1.6) * 9 + down * rng.uniform(25, 150)
                glass = h > 45 and rng.random() < 0.55
                col = GLASS[rng.integers(len(GLASS))] if glass else PAL[rng.integers(len(PAL))]
                col = tuple(int(c) for c in col)
                add_box(lx0, lx1, lz0, lz1, 0, h, col, True, 2 if glass else 1)
                if h > 40 and rng.random() < 0.5:   # 上に小さい塔
                    sx, sz = (lx1 - lx0) * 0.3, (lz1 - lz0) * 0.3
                    add_box(lx0 + sx, lx1 - sx, lz0 + sz, lz1 - sz, h, h + rng.uniform(4, 18), tuple(int(c * .92) for c in col), True, 2 if glass else 1)
                elif rng.random() < 0.5:            # 屋上の室外機・給水タンク
                    ux, uz = rng.uniform(lx0 + 2, lx1 - 4), rng.uniform(lz0 + 2, lz1 - 4)
                    add_box(ux, ux + rng.uniform(1.5, 3), uz, uz + rng.uniform(1.5, 3), h, h + rng.uniform(1, 2.5), (170, 172, 175), False, shadow=False)
# 大通り：白線・横断歩道・並木・街灯・車
for z in np.arange(-300, 1300, 9.0):
    if (z % BW) < 9 or (z % BW) > BW - 9: continue
    for x in (-4.0, 4.0, -8.0, 8.0):
        add_quad([(x - .12, .08, z), (x + .12, .08, z), (x + .12, .08, z + 3.5), (x - .12, .08, z + 3.5)], (225, 228, 230), 1, (0, 1, 0))
for j in range(-6, 26):
    for zc in (j * BW - 4.5, j * BW + 4.5):
        for xs in np.arange(-11.5, 11.5, 1.0):
            add_quad([(xs, .09, zc - 1.6), (xs + .5, .09, zc - 1.6), (xs + .5, .09, zc + 1.6), (xs, .09, zc + 1.6)], (225, 228, 230), 1, (0, 1, 0))
for z in np.arange(-200, 1300, 11.0):
    if (z % BW) < 9 or (z % BW) > BW - 9: continue
    add_tree(-AVE - 1.6, z); add_tree(AVE + 1.6, z)
for z in np.arange(-190, 1300, 26.0):
    for sd in (-1, 1):
        xp = sd * (AVE + 0.6)
        add_box(xp - .1, xp + .1, z - .1, z + .1, 0, 7.5, (120, 122, 126), False, shadow=False)
        add_box(min(xp, xp - sd * 1.6), max(xp, xp - sd * 1.6), z - .08, z + .08, 7.3, 7.45, (120, 122, 126), False, shadow=False)
        add_box(xp - sd * 1.6 - .25, xp - sd * 1.6 + .25, z - .15, z + .15, 7.1, 7.3, (230, 235, 240), False, shadow=False)
for z in np.arange(-150, 1300, 7.0):            # 外側の車線（カメラとミチは真ん中を走る）
    if rng.random() < 0.45:
        add_car(-10.0, z + rng.uniform(-1, 1), True, rng.uniform(9, 13))     # こっち向きと同じ方向
    if rng.random() < 0.45:
        add_car(10.0, z + rng.uniform(-1, 1), True, -rng.uniform(9, 13))     # すれちがう
for i in range(-14, 14):                         # 横の通り（止まっている車）
    for j in range(-6, 26):
        if rng.random() < 0.25 and i != 0:
            add_car(i * BW + rng.uniform(5, 40), j * BW + rng.choice([-2.5, 2.5]), False, 0.0)

V = np.array(V, np.float32)
F = np.array(F, np.float32)
FI = F[:, :4].astype(np.int32); LAYER = F[:, 4]; COL = F[:, 5:8]; NRM = F[:, 8:11]; FLO = F[:, 11]; KIND = F[:, 12]
NRM /= np.linalg.norm(NRM, axis=1, keepdims=True)
CEN = V[FI].mean(axis=1)
SUN = np.array([0.75, 0.5, -0.35]); SUN /= np.linalg.norm(SUN)
lam = np.clip(NRM @ SUN, 0, 1)
# 日なたは少しあたたかく、影は少し青く（やりすぎない）
WARM = np.array([0.9, 0.99, 1.08], np.float32); COOL = np.array([1.08, 0.98, 0.9], np.float32)
tint = COOL[None] * (1 - lam[:, None]) + WARM[None] * lam[:, None]
SHADED = np.clip(COL * (0.6 + 0.55 * lam[:, None]) * tint, 0, 255)
# 窓ガラスの色（空が映る）。日なたの面は明るめ
GLASS_WIN = np.clip(np.array([150, 122, 98], np.float32)[None] * (0.75 + 0.45 * lam[:, None]), 0, 255)
# 影：箱を太陽と反対へ地面に落とした形（凸包）
SHADOWS = []
for (x0, x1, z0, z1, y0, y1) in BLD:
    pts = []
    for (x, z) in ((x0, z0), (x1, z0), (x1, z1), (x0, z1)):
        for yy in (y0, y1):
            pts.append((x - SUN[0] / SUN[1] * yy, z - SUN[2] / SUN[1] * yy))
    hull = cv2.convexHull(np.array(pts, np.float32))[:, 0]
    SHADOWS.append(np.stack([hull[:, 0], np.full(len(hull), 0.1, np.float32), hull[:, 1]], 1))
SH_CEN = np.array([sp.mean(0) for sp in SHADOWS])
CAR_V = [(a_, b_, sp) for a_, b_, sp in CARS if sp != 0]
print('faces', len(F), 'shadows', len(SHADOWS), flush=True)

# イラストの空（c12 の上のほう）
_sky = cv2.imread(os.path.join(PUB, 'stills', 'c12.png'))
_L = _sky[0:400, 0:900]   # ミチ（旧デザイン）が入らない左側だけ使い、左右反転でつなぐ
SKY_IMG = cv2.resize(np.hstack([_L, _L[:, ::-1]]), (W, 760), interpolation=cv2.INTER_AREA).astype(np.float32)
# ミチ（走る後ろ姿6コマ。run_sheet.png から切り分けたもの。キャンバス 700x820、足の着く高さ＝下から10px）
RUN = []
for k in range(1, 7):
    _im = cv2.imread(os.path.join(PUB, 'run', f'run_{k:02d}.png'), cv2.IMREAD_UNCHANGED).astype(np.float32)
    RUN.append((_im[..., :3], _im[..., 3] / 255.0))
RUN_H = 1.77      # キャンバスの高さ（m）
_fm = cv2.imread(os.path.join(PUB, 'michi_front_stand.png'), cv2.IMREAD_UNCHANGED).astype(np.float32)
FRONT = (_fm[..., :3], _fm[..., 3] / 255.0)
FRONT_H = 1.66

WIRE_FILL = np.array([42, 22, 10], np.float32)
WIRE_EDGE = np.array([255, 235, 150], np.float32)
DAY_TOP, DAY_HOR = np.array([205, 140, 70], np.float32), np.array([240, 225, 210], np.float32)
WIRE_TOP, WIRE_HOR = np.array([30, 12, 4], np.float32), np.array([90, 50, 20], np.float32)
LAND = np.array([0.0, 0.0, 0.0])

# ---------- カメラ ----------
def look(pos, tgt, roll=0.0):
    f = tgt - pos; f /= np.linalg.norm(f)
    up = np.array([0, 1, 0.0])
    if abs(f @ up) > 0.999: up = np.array([0, 0, 1.0])
    r = np.cross(f, up); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    if roll:
        c, s = math.cos(roll), math.sin(roll)
        r, u = r * c + u * s, -r * s + u * c
    return f, r, u

def camera(t):
    """位置・注視点・画角・ロール"""
    if t < CLIMB0:   # 高い空から街を見下ろす（ゆっくり回る）
        k = (t - 55.0) / (CLIMB0 - 55.0)
        a = -0.5 + 0.25 * k
        pos = np.array([260 * math.sin(a), 430.0 + 10 * k, -420 + 260 * (1 - math.cos(a)) + 30 * k])
        tgt = np.array([0, 0, 120.0])
        return pos, tgt, 62, 0
    if t < DROP0:    # コースターの登り：少し上がって、前を向く（溜め）
        k = ease_io((t - CLIMB0) / (DROP0 - CLIMB0))
        a = -0.25
        p0 = np.array([260 * math.sin(a), 440.0, -420 + 260 * (1 - math.cos(a)) + 30])
        p1 = np.array([0, 500.0, -330.0])
        pos = p0 * (1 - k) + p1 * k
        tgt = np.array([0, 0, 120.0]) * (1 - k) + np.array([0, 300.0, 400.0]) * k
        return pos, tgt, 62 - 4 * k, 0
    if t < HIT:      # 落ちる！
        s = (t - DROP0) / (HIT - DROP0)
        y = 500 - (500 - 2.4) * (s ** 1.8)
        z = -330 + 330 * (1 - (1 - s) ** 1.4)
        pos = np.array([0, y, z])
        pitch = -math.radians(10 * (1 - s) + 72 * math.sin(math.pi * s ** 0.8))
        tgt = pos + np.array([0, math.sin(pitch), math.cos(pitch)]) * 100
        return pos, tgt, 58 + 40 * s, math.radians(6) * math.sin(s * math.pi)
    dt = t - HIT
    if dt < LAND_T:  # 着地！正面からミチを見る（少し寄っていく）
        k = ease_out(dt / LAND_T)
        pos = np.array([0.4, 1.25 - 0.2 * k, 7.0 - 1.3 * k])
        tgt = np.array([MICHI_X, 0.72, 0.0])
        return pos, tgt, 50 - 6 * k, math.radians(2) * math.exp(-dt / 0.2) * math.sin(dt * 40)
    d2 = dt - LAND_T  # 後ろから追いかける
    mz = michi_z(dt)
    z = mz - (6.5 + 4.5 * math.exp(-d2 / 0.3))
    y = 1.8 + 0.035 * math.sin(d2 * 2 * math.pi * 2.75)
    pos = np.array([0.3 * math.sin(d2 * 0.8), y, z])
    tgt = pos + np.array([0.0, -1.2, 100])
    return pos, tgt, 62 + 14 * math.exp(-d2 / 0.35), 0.0

BEAT = 60 / 165
LAND_T = 2 * BEAT          # 正面を見せる長さ（2拍）。次の拍の頭で走り出す
MICHI_X = -0.9
def michi_z(dt):
    d2 = max(0.0, dt - LAND_T)
    return 9.5 * d2 + 2.0 * (1 - math.exp(-d2 / 0.4))

# ---------- 描画 ----------
def clip_near(P):
    out = []
    n = len(P)
    for k in range(n):
        a, b = P[k], P[(k + 1) % n]
        ia, ib = a[2] >= NEAR, b[2] >= NEAR
        if ia: out.append(a)
        if ia != ib:
            s = (NEAR - a[2]) / (b[2] - a[2]); out.append(a + (b - a) * s)
    return np.array(out) if len(out) >= 3 else None

SH = 4; SC = 1 << SH
def render(t):
    pos, tgt, fov, roll = camera(t)
    f, r, u = look(pos, tgt, roll)
    fpx = (W / 2) / math.tan(math.radians(fov) / 2)
    dt = t - HIT
    # 色がつく範囲（着地点から広がる）
    R = -1 if dt < 0 else 2600 * (dt ** 1.15)
    sky_k = 0 if dt < 0 else ease_out(dt / 0.6)
    # 空（視線の高さでグラデーション）
    rows = (H / 2 - np.arange(H)) / fpx
    dy = f[1] + u[1] * rows
    dn = np.sqrt(1 + rows ** 2)
    el = np.clip(dy / dn, -1, 1)
    g = np.clip(el / 0.5, 0, 1)[:, None] ** 0.7
    top = WIRE_TOP * (1 - sky_k) + DAY_TOP * sky_k; hor = WIRE_HOR * (1 - sky_k) + DAY_HOR * sky_k
    sky = hor * (1 - g) + top * g
    fr = np.repeat(sky[:, None, :], W, axis=1).astype(np.float32)
    fr = np.ascontiguousarray(fr)
    if sky_k > 0 and abs(u[1]) > 1e-3:   # 昼の空はイラストの空を使う
        vh = int(H / 2 + fpx * f[1] / u[1])           # 地平線の行
        bot = vh + 60; topr = bot - SKY_IMG.shape[0]
        a0, a1 = max(0, topr), min(H, bot)
        if a1 > a0:
            band = SKY_IMG[a0 - topr:a1 - topr]
            fr[a0:a1] = fr[a0:a1] * (1 - sky_k) + band * sky_k
        if topr > 0:
            fr[:topr] = fr[:topr] * (1 - sky_k) + SKY_IMG[0:1].mean(axis=1, keepdims=True) * sky_k
    # 車を動かす
    Vt = V.copy()
    for a_, b_, sp in CAR_V:
        Vt[a_:b_, 2] += sp * (t - 55.0)
    CENt = Vt[FI].mean(axis=1) if CAR_V else CEN
    # 頂点をカメラ座標へ
    rel = Vt - pos
    cz = rel @ f; cx = rel @ r; cy = rel @ u
    CV = np.stack([cx, cy, cz], 1)
    fz = cz[FI]
    vis = fz.max(1) > NEAR
    tocam = CENt - pos
    vis &= (np.einsum('ij,ij->i', NRM, tocam) < 0) | (LAYER < 2)
    dist = np.linalg.norm(tocam, axis=1)
    vis &= (dist < 2600) | (LAYER == 0)
    # 画面外を大まかに外す（全部前にある面だけ）
    allfront = fz.min(1) > NEAR
    with np.errstate(divide='ignore', invalid='ignore'):
        px = W / 2 + fpx * cx[FI] / cz[FI]; py = H / 2 - fpx * cy[FI] / cz[FI]
    off = allfront & ((px.max(1) < 0) | (px.min(1) > W) | (py.max(1) < 0) | (py.min(1) > H))
    vis &= ~off
    idx = np.nonzero(vis)[0]
    order = idx[np.lexsort((-dist[idx], LAYER[idx] >= 2, LAYER[idx]))]
    # 色の混ぜ具合
    dl = np.linalg.norm(CEN[:, [0, 2]] - LAND[[0, 2]], axis=1)
    m = np.clip((R - dl) / 80, 0, 1) if R > 0 else np.zeros(len(F))
    fog_day = 1 - np.exp(-dist / 900)
    def proj(X):
        rr = X - pos; z = rr @ f
        return np.stack([W / 2 + fpx * (rr @ r) / z, H / 2 - fpx * (rr @ u) / z], -1)
    shadows_done = False
    fog_w = 0.85 * (1 - np.exp(-dist / 1800))
    hor_now = hor
    for i in order:
        if not shadows_done and LAYER[i] >= 2:
            shadows_done = True
            if sky_k > 0: draw_shadows(fr, pos, f, r, u, fpx, sky_k)
        P = CV[FI[i]]
        if LAYER[i] == 0:
            P = clip_near(P)
        elif P[:, 2].min() < NEAR:
            P = clip_near(P)
        if P is None: continue
        q = np.stack([W / 2 + fpx * P[:, 0] / P[:, 2], H / 2 - fpx * P[:, 1] / P[:, 2]], 1)
        qi = np.round(q * SC).astype(np.int32)
        mi = m[i]
        if LAYER[i] == 0:
            day = SHADED[i]; fd = 0
        else:
            fd = fog_day[i]
            day = SHADED[i] * (1 - fd) + hor_now * fd
        wf = WIRE_FILL
        fill = wf * (1 - mi) + day * mi
        cv2.fillConvexPoly(fr, qi, fill.tolist(), cv2.LINE_AA, SH)
        if LAYER[i] == 0: continue
        we = WIRE_EDGE * (1 - fog_w[i]) + WIRE_FILL * fog_w[i]
        edge = we * (1 - mi) + (day * 0.86) * mi
        if mi < 1 or dist[i] < 400:
            cv2.polylines(fr, [qi], True, edge.tolist(), 1, cv2.LINE_AA, SH)
        # 窓（近くのビルだけ）
        if FLO[i] >= 1 and dist[i] < 380 and LAYER[i] == 2 and fz[i].min() >= NEAR:
            A = Vt[FI[i]]
            bot0, bot1, top0 = A[0], A[1], A[3]
            e = bot1 - bot0; Lw = float(np.linalg.norm(e)); hgt = float(top0[1] - bot0[1])
            n = int(FLO[i]); fl_h = hgt / max(n, 1)
            near_k = clamp((380 - dist[i]) / 160)
            if mi > 0 and Lw > 2:
                gw = GLASS_WIN[i] * (1 - fd) + hor_now * fd
                if KIND[i] == 2:     # ガラスのビル：全面ガラス、階と縦の枠の線
                    lc = (day * 1.12).clip(0, 255)
                else:
                    lc = None
                s0 = 0.6 / Lw
                ks = np.arange(n)
                if KIND[i] == 1:
                    yb = ks * fl_h + fl_h * 0.28; yt = ks * fl_h + fl_h * 0.78
                    if bot0[1] < 0.5:                       # 1階はお店のガラス
                        yb[0] = 0.35; yt[0] = fl_h * 0.85
                    Pq = np.stack([bot0 + e * s0, bot0 + e * (1 - s0), bot0 + e * (1 - s0), bot0 + e * s0], 0)[None].repeat(n, 0).copy()
                    Pq[:, 0, 1] += yb; Pq[:, 1, 1] += yb; Pq[:, 2, 1] += yt; Pq[:, 3, 1] += yt
                    Q = proj(Pq.reshape(-1, 3)).reshape(n, 4, 2)
                    wc = (fill * (1 - near_k * mi) + gw * near_k * mi)
                    store = np.array([70, 74, 80], np.float32) * (1 - fd) + hor_now * fd
                    for k in range(n):
                        c = wc if not (k == 0 and bot0[1] < 0.5) else fill * (1 - near_k * mi) + store * near_k * mi
                        cv2.fillConvexPoly(fr, np.round(Q[k] * SC).astype(np.int32), c.tolist(), cv2.LINE_AA, SH)
                    lc = fill
                # 縦の枠（窓の区切り）
                if dist[i] < 220:
                    nm = max(1, int(Lw / 2.6))
                    xs_ = (np.arange(1, nm) / nm)
                    pa = bot0[None] + e[None] * xs_[:, None] + np.array([0, 0.3, 0])
                    pb = pa + np.array([0, hgt - 0.3, 0])
                    qa, qb = proj(pa), proj(pb)
                    for k in range(len(xs_)):
                        cv2.line(fr, tuple(np.round(qa[k] * SC).astype(int)), tuple(np.round(qb[k] * SC).astype(int)), (lc * 0.92 if KIND[i] == 2 else lc).tolist(), 2 if dist[i] < 60 else 1, cv2.LINE_AA, SH)
                if KIND[i] == 2 and n > 1:
                    ts = np.arange(1, n) / n
                    p0 = bot0[None] + (top0 - bot0)[None] * ts[:, None]; p1 = (bot0 + e)[None] + (top0 - bot0)[None] * ts[:, None]
                    a0, a1 = proj(p0), proj(p1)
                    for k in range(len(ts)):
                        cv2.line(fr, tuple(np.round(a0[k] * SC).astype(int)), tuple(np.round(a1[k] * SC).astype(int)), (day * 1.15).clip(0, 255).tolist(), 1, cv2.LINE_AA, SH)
            if mi < 1 and n > 1 and dist[i] < 320:   # 線の街のときは階の線
                ts = np.arange(1, n) / n
                p0 = bot0[None] + (top0 - bot0)[None] * ts[:, None]; p1 = (bot0 + e)[None] + (top0 - bot0)[None] * ts[:, None]
                a0, a1 = proj(p0), proj(p1)
                lcw = (we * (1 - mi) + day * 0.7 * mi).tolist()
                for k in range(len(ts)):
                    cv2.line(fr, tuple(np.round(a0[k] * SC).astype(int)), tuple(np.round(a1[k] * SC).astype(int)), lcw, 1, cv2.LINE_AA, SH)
    if dt >= 0:
        draw_michi(fr, dt, pos, f, r, u, fpx)
    return fr, sky_k

def draw_shadows(fr, pos, f, r, u, fpx, k):
    mask = np.zeros((H, W), np.float32)
    d = np.linalg.norm(SH_CEN - pos, axis=1)
    for si in np.nonzero(d < 900)[0]:
        P = SHADOWS[si] - pos
        C = np.stack([P @ r, P @ u, P @ f], 1)
        if C[:, 2].max() < NEAR: continue
        if C[:, 2].min() < NEAR:
            C = clip_near(C)
            if C is None: continue
        q = np.stack([W / 2 + fpx * C[:, 0] / C[:, 2], H / 2 - fpx * C[:, 1] / C[:, 2]], 1)
        cv2.fillConvexPoly(mask, np.round(q * SC).astype(np.int32), 1.0, cv2.LINE_AA, SH)
    mask = cv2.GaussianBlur(mask, (0, 0), 1.2)[..., None]
    fr *= 1 - mask * (0.42 * k) * np.array([0.82, 0.92, 1.0], np.float32)

def draw_michi(fr, dt, pos, f, r, u, fpx):
    mz = michi_z(dt)
    sq = 1.0
    if dt < LAND_T:                              # 着地の正面
        rgb0, al0 = FRONT; hgt = FRONT_H; foot = 0
        sq = 1 - 0.1 * math.exp(-dt / 0.09)      # 着地でちょっとつぶれる
    else:
        ph = ((dt - LAND_T) / BEAT) % 2.0        # 2拍で2歩＝6コマ。拍の頭で足が着く
        rgb0, al0 = RUN[int(ph * 3) % 6]; hgt = RUN_H; foot = 10
    def proj(X):
        rr = np.array(X) - pos; z = rr @ f
        return W / 2 + fpx * (rr @ r) / z, H / 2 - fpx * (rr @ u) / z, z
    bx, by, z = proj((MICHI_X, 0.0, mz))
    if z < 1: return
    _, ty, _ = proj((MICHI_X, hgt, mz))
    hpx = (by - ty) * sq
    # 足もとの影
    sw = int(fpx * 0.5 / z); shh = max(2, int(sw * 0.2))
    ov = np.zeros((H, W), np.float32)
    cv2.ellipse(ov, (int(bx), int(by)), (sw, shh), 0, 0, 360, 1.0, -1, cv2.LINE_AA)
    ov = cv2.GaussianBlur(ov, (0, 0), max(2, sw / 6))[..., None]
    fr *= 1 - 0.4 * ov
    ch, cw = al0.shape
    hh = max(4, int(hpx)); ww = max(2, int(hh * cw / ch))
    rgb = cv2.resize(rgb0, (ww, hh), interpolation=cv2.INTER_AREA)
    al = cv2.resize(al0, (ww, hh), interpolation=cv2.INTER_AREA)
    x = int(bx - ww / 2); y = int(by - hh + hh * foot / ch)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + ww), min(H, y + hh)
    if x1 <= x0 or y1 <= y0: return
    a = al[y0 - y:y1 - y, x0 - x:x1 - x][..., None]
    fr[y0:y1, x0:x1] = fr[y0:y1, x0:x1] * (1 - a) + rgb[y0 - y:y1 - y, x0 - x:x1 - x] * a

# ---------- 歌詞 ----------
LYR = []
for line in open(os.path.join(ROOT, 'lyrics', '世界はまだ途中.lrc'), encoding='utf-8'):
    mm = re.match(r'\[(\d+):(\d+\.\d+)\](.*)', line.strip())
    if mm and mm.group(3).strip():
        LYR.append({'t': int(mm.group(1)) * 60 + float(mm.group(2)), 'text': mm.group(3).strip()})
for i, l in enumerate(LYR):
    l['end'] = min((LYR[i + 1]['t'] if i + 1 < len(LYR) else l['t'] + 4) - 0.05, l['t'] + 6)
_txt = {}
def text_img(s, size):
    if (s, size) in _txt: return _txt[(s, size)]
    fnt = ImageFont.truetype(FONT, size); sp = 6
    ws = [fnt.getlength(ch) for ch in s]; tw = int(sum(ws) + sp * len(s)) + 80; th = int(size * 1.6) + 80
    im = Image.new('RGBA', (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 40
    for ch, w in zip(s, ws):
        d.text((x, 40), ch, font=fnt, fill=(255, 255, 255, 255)); x += w + sp
    a = im.getchannel('A')
    sh = np.array(a.filter(ImageFilter.GaussianBlur(7)), np.float32) / 255 * 1.0
    al = np.array(a, np.float32) / 255
    _txt[(s, size)] = (al, sh); return _txt[(s, size)]
def draw_lyric(fr, t):
    for l in LYR:
        if l['t'] <= t < l['end']:
            al, sh = text_img(l['text'], 66)
            ip = ease_out((t - l['t']) / 0.3); op = clamp((l['end'] - t) / 0.25)
            h, w = al.shape; x = W // 2 - w // 2; y = H - 70 - h // 2 + int((1 - ip) * 16)
            x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w), min(H, y + h)
            a = al[y0 - y:y1 - y, x0 - x:x1 - x][..., None] * ip * op; s = sh[y0 - y:y1 - y, x0 - x:x1 - x][..., None] * ip * op
            reg = fr[y0:y1, x0:x1]
            reg = reg * (1 - s) + np.array([20, 10, 5], np.float32) * s
            fr[y0:y1, x0:x1] = reg * (1 - a) + 255 * a
            break

# ---------- 仕上げ ----------
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)
LEAK = np.clip(1 - np.hypot(_xx - W * 0.15, _yy + H * 0.1) / (W * 0.8), 0, 1)[..., None] ** 1.5
SPEED = np.random.default_rng(5)
SL_ANG = SPEED.uniform(0, 2 * np.pi, 90); SL_R = SPEED.uniform(0.25, 0.9, 90)
def post(fr, t, sky_k, prev):
    dt = t - HIT
    if sky_k < 1:   # 線の街はふわっと光る
        small = cv2.resize(fr, (W // 4, H // 4))
        bright = np.clip(small - 120, 0, 255)
        glow = cv2.resize(cv2.GaussianBlur(bright, (0, 0), 6), (W, H))
        fr += glow * 0.9 * (1 - sky_k)
    if sky_k > 0:   # 昼は光をふんわり（アニメっぽい空気感）
        small = cv2.resize(fr, (W // 4, H // 4))
        bright = np.clip(small - 170, 0, 255)
        glow = cv2.resize(cv2.GaussianBlur(bright, (0, 0), 10), (W, H))
        fr += glow * 0.8 * sky_k
        fr[:] = fr * (1 - 0.18 * sky_k * LEAK) + np.array([200, 235, 255], np.float32) * (0.18 * sky_k * LEAK)
    if DROP0 <= t < HIT + 0.5:   # スピード線
        s = clamp((t - DROP0) / (HIT - DROP0)) if t < HIT else math.exp(-dt / 0.15)
        ov = np.zeros((H, W, 3), np.float32)
        for a, rr in zip(SL_ANG, SL_R):
            r0 = rr * 1100; r1 = r0 + 260 * s
            p0 = (int(W / 2 + math.cos(a) * r0), int(H / 2 + math.sin(a) * r0)); p1 = (int(W / 2 + math.cos(a) * r1), int(H / 2 + math.sin(a) * r1))
            cv2.line(ov, p0, p1, (255, 255, 255), 2, cv2.LINE_AA)
        fr += ov * 0.55 * s
    if prev is not None and DROP0 + 0.2 <= t < HIT:   # 速いところは少しブレる
        fr[:] = fr * 0.62 + prev * 0.38
    if 0 <= dt < 1.4:            # ドン！
        fl = math.exp(-dt / 0.1)
        fr += (255 - fr) * 0.85 * fl
        sc = 1 + 0.05 * math.exp(-dt / 0.12)
        sh = 34 * math.exp(-dt / 0.14)
        M = cv2.getRotationMatrix2D((W / 2, H / 2), 0.8 * math.exp(-dt / 0.15) * math.sin(dt * 55), sc)
        M[0, 2] += sh * math.sin(dt * 87); M[1, 2] += sh * abs(math.cos(dt * 61)) + 10 * math.exp(-dt / 0.1)
        fr = cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    cut = t - (HIT + LAND_T)
    if 0 <= cut < 0.3:           # 走り出す瞬間に軽く光る
        fr += (255 - fr) * 0.35 * math.exp(-cut / 0.07)
    return fr

def frame(t, prev=None):
    fr, sk = render(t)
    fr = post(fr, t, sk, prev)
    base = fr.copy()
    draw_lyric(fr, t)
    return fr, base

def main():
    t0 = float(sys.argv[1]) if len(sys.argv) > 1 else 55.3
    t1 = float(sys.argv[2]) if len(sys.argv) > 2 else 67.0
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(ROOT, 'out', 'sekai_drop_test.mp4')
    audio = os.path.join(PUB, '世界はまだ途中_完成.wav'); d = t1 - t0
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-ss', str(t0), '-t', str(d), '-i', audio, '-map', '0:v', '-map', '1:a',
                            '-af', f'afade=t=in:d=0.3,afade=t=out:st={d - 0.8}:d=0.8',
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
                            '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    prev = None
    for n in range(round(t0 * FPS), round(t1 * FPS)):
        t = n / FPS
        fr, prev = frame(t, prev)
        fade = min(clamp((t - t0) / 0.4), clamp((t1 - t) / 0.6))
        enc.stdin.write(np.clip(fr * fade, 0, 255).astype(np.uint8).tobytes())
        if n % 30 == 0: print(f'{t:.1f}s', flush=True)
    enc.stdin.close(); enc.wait(); print('done', out)

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'still':
        for ts in sys.argv[2:]:
            fr, _ = frame(float(ts))
            cv2.imwrite(os.path.join(ROOT, 'out', f'_dr_{ts}.jpg'), np.clip(fr, 0, 255).astype(np.uint8))
    else:
        main()
