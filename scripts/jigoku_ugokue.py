"""本物の地獄絵を動かす「地獄の一日」全編（題字・三途の川・閻魔・炎・鬼・熱い川・地蔵・結び・絵の説明）

  python scripts/jigoku_ugokue.py still <場面> 1,4.5     → out/jigoku/<場面>_<秒>.jpg
  python scripts/jigoku_ugokue.py scene <場面>           → out/jigoku/<場面>.mp4（音なし）
  python scripts/jigoku_ugokue.py full <名前> [場面…]    → 場面を書き出し、音と声をつけて out/jigoku/<名前>.mp4（場面を省くと全部）
  python scripts/jigoku_ugokue.py join <名前> [場面…]    → 書き出し済みの場面をつなぐだけ

声は jigoku_koe.py で voice/地獄の一日/ に作っておく。

語りの文・出る順番・場面の長さは talk() が声の長さから決める。動きとカメラは「どの行の声が始まる秒か（A["K101"] など）」に合わせてある。
元画像はすべて ColBase（https://colbase.nich.go.jp/）。出典は mv/地獄の一日/03_素材と出典.md
座標はすべて元画像のピクセル。
"""
import math
import os
import subprocess
import sys
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PIC = ROOT / "photo/地獄の一日/colbase"
OUT = ROOT / "out/jigoku"
VOICE = ROOT / "voice/地獄の一日"
FFMPEG = ROOT / "node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe"
W, H, FPS, D = 1920, 1080, 30, 2
JOBS = max(1, (os.cpu_count() or 4) // 2 - 1)
sin = math.sin
F32 = np.float32


def voice(k):
    with wave.open(str(VOICE / f"{k}.wav")) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768


def ss(a, b, x):
    x = min(1.0, max(0.0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)


def noise(size, sigma, seed):
    n = np.random.default_rng(seed).standard_normal((size, size)).astype(F32)
    k = int(sigma * 4)
    n = cv2.GaussianBlur(cv2.copyMakeBorder(n, k, k, k, k, cv2.BORDER_WRAP), (0, 0), sigma)[k:-k, k:-k]
    return n / np.abs(n).max()


N1, N2 = noise(512, 26, 11), noise(512, 13, 12)
hy, hx = np.mgrid[0:H // 2, 0:W // 2].astype(F32) * 2 + 0.5
oy, ox = np.mgrid[0:H, 0:W].astype(F32)
VIG = np.clip(1.12 - 0.62 * (((hx - W / 2) / (W * 0.62)) ** 2 + ((hy - H / 2) / (H * 0.68)) ** 2), 0.16, 1)[..., None]
LOW = (np.clip(hy / H - 0.35, 0, 1) ** 1.6)[..., None]
_r = np.random.default_rng(7)
SP = _r.random((90, 4))


def tile(n, x, y):
    return cv2.remap(n, *(np.broadcast_to(v, np.broadcast_shapes(np.shape(x), np.shape(y))).astype(F32) for v in (x, y)), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)


def up(a):
    return cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)


class Pic:
    """元画像1枚。色を古びさせ、部品ごとの変形を足し合わせる"""

    def __init__(self, file, gamma, sat, tint, bounds=None):
        self.raw = cv2.imdecode(np.fromfile(PIC / file, np.uint8), cv2.IMREAD_COLOR).astype(F32)
        self.h, self.w = self.raw.shape[:2]
        self.look = (gamma, sat, np.array(tint, F32))
        self.bounds = bounds or (0, 0, self.w, self.h)
        self.gy, self.gx = np.mgrid[0:self.h // D, 0:self.w // D].astype(F32) * D
        self.eyes = []

    def grade(self, raw):
        g, s, tint = self.look
        x = np.clip(raw / 255, 0, 1) ** g
        lum = x @ np.array([0.114, 0.587, 0.299], F32)
        x = (lum[..., None] + (x - lum[..., None]) * s) * tint
        st = cv2.resize(noise(512, 22, 1), (self.w, self.h), interpolation=cv2.INTER_CUBIC)
        fb = cv2.resize(noise(1024, 1.2, 2), (self.w, self.h))
        return np.clip(x * (1 + 0.14 * st + 0.05 * fb)[..., None], 0, 1).astype(F32)

    def finish(self):
        self.tex = self.grade(self.raw)
        self.base = self.tex.copy()
        self.soft = cv2.GaussianBlur(self.tex, (0, 0), 0.6)

    def poly(self, pts, soft):
        """(範囲, 重み)。範囲の外は計算しない"""
        p = np.array(pts, F32) / D
        k = int(soft / D * 3.2) + 2
        x0, y0 = np.maximum(p.min(0).astype(int) - k, 0)
        x1, y1 = np.minimum(p.max(0).astype(int) + k + 1, [self.w // D, self.h // D])
        m = np.zeros((y1 - y0 + 2 * k, x1 - x0 + 2 * k), np.uint8)
        cv2.fillPoly(m, [np.round(p - [x0 - k, y0 - k]).astype(np.int32)], 255)
        m = cv2.GaussianBlur(m.astype(F32) / 255, (0, 0), soft / D)[k:-k, k:-k]
        return (slice(y0, y1), slice(x0, x1)), m

    def oval(self, cx, cy, rx, ry):
        return self.poly([(cx + rx * math.cos(a), cy + ry * math.sin(a)) for a in np.linspace(0, 6.283, 24)], min(rx, ry) * 0.35)

    def red(self, lo, hi, grow=9, soft=8):
        """赤い絵の具の所（炎や川）"""
        b = cv2.GaussianBlur(self.raw, (0, 0), 1.5)
        m = np.clip((b[..., 2] - b[..., 1] - lo) / (hi - lo), 0, 1)
        m = cv2.dilate(m, np.ones((grow, grow), np.uint8))
        return cv2.resize(cv2.GaussianBlur(m, (0, 0), soft), (self.w // D, self.h // D), interpolation=cv2.INTER_AREA)

    def full(self, part):
        m = np.zeros((self.h // D, self.w // D), F32)
        m[part[0]] = part[1]
        return m

    def eye(self, pts, c, r, white):
        x0, y0 = np.min(pts, 0) - 4
        x1, y1 = np.max(pts, 0) + 5
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        cv2.fillPoly(m, [np.array(pts, np.int32) - [x0, y0]], 255)
        m = cv2.GaussianBlur(m.astype(F32) / 255, (0, 0), 0.8)
        box = (slice(y0, y1), slice(x0, x1))
        self.raw[box] = self.raw[box] * (1 - m[..., None]) + np.array(white, F32) * m[..., None]
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(F32)
        self.eyes.append((box, m, xx - c[0], yy - c[1], r))

    def gaze(self, lx, ly, size, iris=None):
        for box, m, xx, yy, r in self.eyes:
            d = np.sqrt((xx - lx * r) ** 2 + (yy - ly * r) ** 2)
            a = (np.clip(r * size - d + 0.5, 0, 1) * m)[..., None]
            col = 0.015
            if iris is not None:
                core = np.clip(r * size * 0.55 - d + 0.5, 0, 1)[..., None]
                col = np.array(iris, F32) * (1 - core) + 0.012 * core
            self.tex[box] = self.base[box] * (1 - a) + col * a

    def begin(self):
        self.dx = np.zeros((self.h // D, self.w // D), F32)
        self.dy = np.zeros_like(self.dx)

    def move(self, part, x, y):
        s, m = part
        self.dx[s] += m * (x[s] if isinstance(x, np.ndarray) else x)
        self.dy[s] += m * (y[s] if isinstance(y, np.ndarray) else y)

    def rot(self, part, cx, cy, deg):
        s, m = part
        a = math.radians(deg)
        x, y = self.gx[s] - cx, self.gy[s] - cy
        self.dx[s] += m * (x * (math.cos(a) - 1) - y * math.sin(a))
        self.dy[s] += m * (x * math.sin(a) + y * (math.cos(a) - 1))


def camera(keys, t, shake=0.0):
    i = 0
    while i < len(keys) - 2 and t > keys[i + 1][0]:
        i += 1
    a, b = keys[i], keys[i + 1]
    p = ss(a[0], b[0], t)
    cx, cy = a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p
    w = math.exp(math.log(a[3]) + (math.log(b[3]) - math.log(a[3])) * p)
    return cx + w * (0.002 * sin(t * 1.1) + shake * sin(t * 71)), cy + w * (0.002 * sin(t * 0.8) + shake * sin(t * 83 + 1)), w


def shoot(pic, t, cam, flow=None, smoke=0.42, fog=0.0, heat=0.06, sparks=18, glow=None, gain=1.12, unit=1):
    # unit：元画像を広げて使うときの倍率。煙とゆらぎの細かさを、広げる前とそろえる
    cx, cy, w = cam
    z = w / W
    px, py = (hx - W / 2) * z + cx, (hy - H / 2) * z + cy
    see = lambda a: cv2.remap(a, px / D, py / D, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    qx, qy = px / unit, py / unit
    bx, by = 1.4 * unit * tile(N2, qx * 0.2 + t * 9, qy * 0.2), 1.4 * unit * tile(N1, qx * 0.2, qy * 0.2 + t * 9)
    mx, my = px - see(pic.dx) - bx, py - see(pic.dy) - by
    src = pic.tex if z < 1.15 else pic.soft
    mode = cv2.INTER_CUBIC if z < 1 else cv2.INTER_LINEAR
    if flow is None:
        im = cv2.remap(src, up(mx), up(my), mode, borderMode=cv2.BORDER_REFLECT)
    else:
        fx, fy, period = see(flow[0]), see(flow[1]), flow[2]
        ph, im = (t / period) % 1, 0
        for p in (ph, (ph + 0.5) % 1):
            im = im + (1 - abs(2 * p - 1)) * cv2.remap(src, up(mx - fx * (p - 0.5)), up(my - fy * (p - 0.5)), mode, borderMode=cv2.BORDER_REFLECT)
    x0, y0, x1, y1 = pic.bounds
    edge = np.clip(np.minimum(np.minimum(px - x0, x1 - px), np.minimum(py - y0, y1 - py)) / 14, 0, 1)
    s = tile(N1, qx * 0.30 - t * 16, qy * 0.42 + t * 7) + 0.6 * tile(N2, qx * 0.34 - t * 26, qy * 0.40 + t * 15)
    mul = (edge * (1 - smoke * np.clip(s * 1.5 - 0.12, 0, 1)))[..., None]
    add = 0
    if fog:
        f = tile(N1, qx * 0.42 + t * 20, qy * 0.8 + t * 3) + 0.5 * tile(N2, qx * 0.4 + t * 34, qy * 0.7)
        f = (np.clip(f * 1.3 + 0.12, 0, 1) * fog * edge)[..., None]
        mul, add = mul * (1 - f), np.array([0.30, 0.38, 0.42], F32) * f
    if glow is not None:  # (絵の上の明るさの地図, BGR, 強さ)
        g = 1 + see(glow[0])[..., None] * np.array(glow[1], F32) * glow[2]
        mul, add = mul * g, add * g
    add = add + LOW * np.array([0.02, 0.22, 0.80], F32) * heat * (0.85 + 0.15 * sin(t * 9) * sin(t * 5.3 + 1))
    if sparks:
        sp = np.zeros((H // 2, W // 2), F32)
        for i, (a, b, c, d) in enumerate(SP[:sparks]):
            p = (t * (0.13 + 0.2 * b) + c) % 1
            x, y = (a + 0.03 * sin(t * 1.7 + i)) * W / 2, (1.05 - 1.15 * p) * H / 2
            cv2.circle(sp, (int(x * 16), int(y * 16)), int((0.7 + 2.4 * d ** 3) * 16), sin(p * math.pi) * (0.65 + 0.35 * sin(t * 11 + i)), -1, cv2.LINE_AA, 4)
        add = add + (sp + 1.5 * cv2.GaussianBlur(sp, (0, 0), 5))[..., None] * np.array([0.10, 0.42, 1.0], F32)
    lum = VIG * (0.95 + 0.035 * sin(t * 8.7) + 0.025 * sin(t * 14.9)) * gain
    im = cv2.multiply(im, up((mul * lum * np.ones(3, F32)).astype(F32)))
    return cv2.add(im, up((add * lum).astype(F32)))


# ---------- 縦書きの文字 ----------
def vertical(lines, size, font, gap=1.55):
    """縦書きの文字の濃さ（0〜1）。右の行から読む"""
    f = ImageFont.truetype(str(ROOT / "public/fonts" / font), size)
    n = max(len(l) for l in lines)
    im = Image.new("L", (int(size * gap * len(lines)) + size, int(size * 1.08 * n) + size * 2), 0)
    for i, l in enumerate(lines):
        x = im.width - size - size // 2 - int(i * size * gap)
        for j, c in enumerate(l):
            y = size // 2 + int(j * size * 1.08)
            g = Image.new("L", (size * 2, size * 2), 0)
            ImageDraw.Draw(g).text((size, size), c, font=f, fill=255, anchor="mm")
            if c in "「」『』ー…（）":
                g = g.rotate(-90)
            dx, dy = (int(size * 0.62), -int(size * 0.62)) if c in "、。" else (size // 9, -size // 9) if c in "ゃゅょっぁぃぅぇぉ" else (0, 0)
            im.paste(255, (x - size // 2 + dx, y - size // 2 + dy), g)
    return np.asarray(im, F32) / 255


DRIPS = {}  # 見出しごとに変えたいとき：見出し → (たらさない字, しずくの数)


def horror(lines, size, fat, drip, seed=4):
    """古印体ふうに、にじんで欠けた字。drip なら血がたれる。(字, たれた道, 道ができる順番0〜1, しずく) を返す"""
    S, font = 2, "ShipporiMincho-SemiBold.ttf"
    m = vertical(lines, size * S, font)
    m = np.pad(m, ((20, int(size * S * 1.6) if drip else 20), (20, 20)))
    h, w = m.shape
    r = np.random.default_rng(seed)
    gy, gx = np.mgrid[0:h, 0:w].astype(F32)
    u = size * S / 100

    def n(s):
        z = cv2.GaussianBlur(r.standard_normal((h, w)).astype(F32), (0, 0), s)
        return z / z.std()

    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (fat * 2 + 1,) * 2))
    m = cv2.remap(m, gx + n(5 * u) * 1.5 * u, gy + n(5 * u) * 1.5 * u, cv2.INTER_LINEAR)
    a = np.clip((cv2.GaussianBlur(m, (0, 0), 2.4 * u) + n(2.4 * u) * 0.055 + n(8 * u) * 0.05 - (0.33 if drip else 0.43)) * 8, 0, 1)
    d, age = np.zeros((h, w), F32), np.zeros((h, w), F32)
    drops = []  # (x, y, 道の長さ, 太さ, 最初に落ちる秒, 1滴の周期)
    if drip:
        ys, xs = np.where((a[:-6] > 0.8) & (a[6:] < 0.1))
        # 「一」「日」「六」などは、たれると別の字に見えるので外す
        cell = np.clip((ys - 20 - size * S * 0.5) / (size * S * 1.08), 0, len(lines[0]) - 1).astype(int)
        dry, count = DRIPS.get(lines[0], ("一二三五六日の", 4 * len(lines[0])))
        ok = np.array([lines[0][c] not in dry for c in cell])
        ys, xs = ys[ok], xs[ok]
        for i in r.choice(len(xs), min(count, len(xs)), replace=False):
            x, y, L, t = int(xs[i]), int(ys[i]), int(r.uniform(0.15, 1) ** 2 * size * S * 0.85) + 8, r.uniform(0.012, 0.03) * size * S
            late = r.uniform(0, 0.35)
            drops.append((x / S, y / S, L / S, t / S, late * 2.4, r.uniform(2.6, 4.6)))
            for j in range(L):
                q, rad = j / L, max(1, int(t * (0.8 - 0.4 * j / L)))
                o = np.zeros((2 * rad + 3,) * 2, F32)
                cv2.circle(o, (rad + 1, rad + 1), rad, 1.0, -1, cv2.LINE_AA)
                y0, x0 = y + j - rad - 1, x - rad - 1
                if y0 < 0 or x0 < 0 or y0 + o.shape[0] > h or x0 + o.shape[1] > w:
                    continue
                box = (slice(y0, y0 + o.shape[0]), slice(x0, x0 + o.shape[1]))
                fresh = (o > 0.3) & (d[box] < 0.3)
                age[box][fresh] = late + q * 0.65
                d[box] = np.maximum(d[box], o)
    a = a * np.clip(1.6 + n(1.3 * u) * 0.45, 0.25, 1)
    half = lambda z, k: cv2.resize(z.astype(F32), (w // S, h // S), interpolation=k)
    return half(a, cv2.INTER_AREA), half(d, cv2.INTER_AREA), half(age, cv2.INTER_NEAREST), drops


class Words:
    """(出る秒, 消える秒, 行, 大きさ, 右端x または 左端x, 上y, 見出しか[, 読む声])。見出しは流れる血の字、語りは明滅する古印体ふう"""

    def __init__(self, items):
        self.items = []
        for n, (a, b, lines, size, side, y, head, *say) in enumerate(items):
            m, d, age, drops = horror(lines, size, max(2, size // 32) if head else 2, head)
            x = W - 60 - m.shape[1] if side == "r" else 60 if side == "l" else (W - m.shape[1]) // 2 + side
            hh = min(H - y, m.shape[0])
            box = (slice(y, y + hh), slice(x, x + m.shape[1]))
            m, d, age = m[:hh], d[:hh], age[:hh]
            full = np.zeros((H, W), F32)
            full[box] = np.maximum(m, d)
            small = cv2.resize(full, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
            shade = np.clip(up(cv2.GaussianBlur(small, (0, 0), 12)) * 4.2 + up(cv2.GaussianBlur(small, (0, 0), 2.4)) * 1.3, 0, 0.86)
            if head:  # 赤い絵の上でも沈まないよう、まわりを濃い墨にする
                shade = np.maximum(shade, np.clip(up(cv2.GaussianBlur(small, (0, 0), 5)) * 6, 0, 0.95))
            ys, xs = np.where(shade > 0.002)  # 暗いにじみのある所だけ計算する
            dark = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
            shade = shade[dark][..., None]
            read = a + 0.3 + len(voice(say[0])) / 44100 if say else a + 2.0
            row = (W - ox[0]) / (size * 1.55)  # 行ごとに明滅をずらす
            self.items.append((a, b, m, d, age, drops, shade, dark, box, size, head, read, row * 0.8 + n * 2.1))

    def breath(self, t, read, phase):
        """語りの濃さ 0.35〜1.0。周期のちがう波を混ぜる。読んでいる間は濃いめ、読み終わると大きく薄れる"""
        w = 0.5 + 0.5 * (0.68 * np.sin(6.283 * t / 3.3 - phase) + 0.32 * np.sin(6.283 * t / 5.1 - phase * 1.7 + 1))
        low = 0.50 - 0.15 * ss(read, read + 0.8, t)
        return low + (1 - low) * w

    def blood(self, im, t, a, m, d, age, drops, box, size, k):
        h, w = m.shape
        yy, xx = oy[:h, :w], ox[:h, :w]
        reveal = np.clip(((t - a) / 1.3 * (h + 220) - yy) / 200, 0, 1)  # 上から下へしみ出る
        run = np.zeros((h, w), np.uint8)
        for x, y, L, r, late, period in drops + [(*v[:4], v[4] + v[5] * 0.55, v[5]) for v in drops]:  # 同じ道を次々に伝い、先で落ちる
            q = (t - a - 0.5 - late) / period
            if q < 0:
                continue
            q %= 1
            swell, fall = ss(0, 0.35, q), max(0.0, (q - 0.3) / 0.7) ** 1.8
            fade = 1 - ss(0.86, 1, q)
            rad, py = r * (0.5 + 0.75 * swell) * (0.55 + 0.45 * fade), y + fall * (L + size * 0.5)
            tail = rad * (1.2 + 5 * fall)
            for i in range(7):  # 上へ細くなる、しずくの形
                e = i / 6
                cv2.circle(run, (int(x * 16), int((py - tail * e) * 16)), max(8, int(rad * (1 - e) ** 0.8 * 16)), int(255 * fade * (1 - 0.4 * e)), -1, cv2.LINE_AA, 4)
        path = d * np.clip(((t - a - 0.5) / 2.4 - age) * 14, 0, 1)
        al = np.maximum(np.maximum(m, path) * reveal, run.astype(F32) / 255)
        # 流れ：下へ動くむらで、色の濃淡と、ぬれた面のふくらみを作る
        v = size * 0.55
        f = tile(N2, xx * 2.6 * 100 / size, (yy - t * v) * 0.75 * 100 / size) + 0.6 * tile(N1, xx * 3.4 * 100 / size + 90, (yy - t * v * 1.7) * 1.1 * 100 / size)
        z = cv2.GaussianBlur(al, (0, 0), size * 0.022) + 0.22 * f
        gx, gy = cv2.Sobel(z, cv2.CV_32F, 1, 0, scale=0.125), cv2.Sobel(z, cv2.CV_32F, 0, 1, scale=0.125)
        wet = np.clip((gx * 0.75 + gy * 0.65) * size * 0.16 - 0.30, 0, 1) ** 1.5 * np.clip(0.55 + 1.2 * f, 0.1, 1)
        tone = np.clip(0.80 + 0.75 * f, 0.38, 1.15)[..., None]
        col = np.array([0.045, 0.035, 0.86], F32) * tone + np.array([0.50, 0.52, 0.75], F32) * wet[..., None]
        al = (al * k)[..., None]
        im[box] = im[box] * (1 - al) + col * al

    def draw(self, im, t):
        for a, b, m, d, age, drops, shade, dark, box, size, head, read, phase in self.items:
            k = ss(a, a + 0.5, t) * (1 - ss(b - 0.45, b, t))
            if k <= 0:
                continue
            if head:
                im[dark] *= 1 - shade * k
                self.blood(im, t, a, m, d, age, drops, box, size, k)
                continue
            lv = (self.breath(t, read, phase) * k).astype(F32)  # 横位置ごとの濃さ
            im[dark] *= 1 - shade * (lv[dark[1]] ** 0.6)[:, None]
            h = m.shape[0]
            al = m * np.clip(((t - a) / 1.3 * (h + 220) - oy[:h, :1]) / 200, 0, 1) * lv[box[1]]
            im[box] = im[box] * (1 - al[..., None]) + np.array([0.74, 0.88, 0.95], F32) * al[..., None]
        return im


# ---------- 場面 ----------
KYOSAI = "tnm_A-196/A-196_C0054729.jpg"
SILK = [0.60, 0.86, 1.04]


def talk(head, side, lines, start=4.9, tail=1.6):
    """見出しと語りを、声の長さに合わせて順に並べる。lines は (声の番号, 行, 左右[, 前にあける秒])。(文字の表, 声が始まる秒, 場面の長さ) を返す"""
    words, at, t = ([(0.8, start - 0.3, [head], 84, side, 70, True)] if head else []), {}, start
    for k, ls, sd, *gap in lines:
        t += gap[0] if gap else 0
        at[k] = t + 0.3
        end = at[k] + len(voice(k)) / 44100 + 1.0
        words.append((t, end, ls, 64, sd, 110, False, k))
        t = end + 0.2
    return words, at, round(t - 0.2 + tail, 1)


class Scene:
    dur = 9.0
    words = []

    def __init__(self):
        self.text = Words(self.words)

    def frame(self, t):
        im = self.text.draw(self.paint(t), t)
        im = im * ss(0, 0.6, t) * (1 - ss(self.dur - 0.55, self.dur - 0.04, t))
        cv2.setRNGSeed(int(t * FPS) + 1)
        g = cv2.randn(np.empty((H, W), F32), 0, 2.3)
        return cv2.add((im * 255).astype(F32), cv2.merge([g, g, g]), dtype=cv2.CV_8U)


class Title(Scene):
    dur = 14.2
    words = [(0.7, 14.2, ["地獄の一日"], 165, 60, 20, True), (2.8, 8.9, ["これは、寺の蔵に、", "しまわれていた", "巻物です。"], 60, -300, 230, False, "K001"),
             (9.1, 14.2, ["悪い子にだけ、", "見せるものです。"], 60, -260, 270, False, "K002")]

    def __init__(self):
        super().__init__()
        self.p = Pic("tnm_A-10942/A-10942_E0016246.jpg", 1.9, 1.3, SILK, (0, 40, 3000, 1335))
        self.p.finish()

    def paint(self, t):
        self.p.begin()
        return shoot(self.p, t, camera([(0, 1650, 690, 1900), (14.2, 1010, 690, 1820)], t), heat=0.10, sparks=26, gain=0.8)


class Sanzu(Scene):
    words, A, dur = talk("明け六つ　三途の川", "l", [
        ("K101", ["太吉という子が、", "いました。", "よく、うそを", "つく子でした。"], "l"), ("K102", ["ある朝、", "目をさますと、", "知らない川の", "ほとりにいました。"], "l"),
        ("K103", ["老婆が、", "死んだ人の着物を、", "はいでいます。"], "l"), ("K104", ["着物の重さで、", "罪の重さを、", "はかるのです。"], "l"),
        ("K105", ["鬼が、言いました。", "「一日だけ、", "見せてやる」"], "l")])

    def __init__(self):
        super().__init__()
        p = self.p = Pic(KYOSAI, 1.95, 1.6, SILK)
        p.finish()
        P = p.poly
        self.fire = P([(2720, 330), (2830, 210), (2990, 180), (2999, 690), (2860, 660), (2740, 520)], 30)
        self.ghost = P([(2820, 260), (2990, 270), (2990, 440), (2850, 480)], 18)
        self.puller = P([(2570, 590), (2850, 570), (2860, 730), (2700, 880), (2580, 830)], 24)
        self.head = P([(2325, 88), (2405, 88), (2408, 160), (2380, 190), (2325, 180)], 12)
        self.arm = P([(2440, 178), (2550, 188), (2590, 230), (2580, 300), (2540, 240), (2440, 215)], 12)
        self.robe = P([(2545, 170), (2610, 175), (2640, 260), (2650, 370), (2560, 370), (2555, 260)], 16)
        self.trees = [P([(2440, -40), (2720, -40), (2700, 120), (2640, 170), (2480, 170)], 24), P([(2150, -40), (2320, -40), (2310, 90), (2160, 110)], 24)]
        self.shades = [P([(2090, 150), (2190, 145), (2210, 230), (2090, 230)], 16), P([(2200, 165), (2262, 165), (2250, 260), (2190, 260)], 14),
                       P([(2660, 285), (2720, 285), (2740, 370), (2670, 370)], 14), P([(2505, 380), (2680, 385), (2690, 480), (2520, 480)], 22)]
        self.souls = [p.oval(2160, 285, 55, 50), p.oval(2350, 375, 60, 35), p.oval(2450, 430, 45, 60), p.oval(2600, 330, 40, 50)]

    def paint(self, t):
        p = self.p
        p.begin()
        gx, gy, A = p.gx, p.gy, self.A
        p.rot(self.fire, 2900, 440, 4 * sin(t * 1.7))
        p.move(self.fire, 12 * np.sin(gy / 34 + t * 6), 10 * np.sin(gx / 40 + gy / 50 + t * 5))
        p.move(self.ghost, 6 * sin(t * 5), 6 * sin(t * 4.1 + 1))
        p.move(self.puller, 7 * sin(t * 2.4), 4 * sin(t * 4.8))
        pull = max(0, sin(t * 1.9)) ** 0.7
        p.rot(self.head, 2375, 180, 5 * sin(t * 1.9 - 0.7) - 2)
        p.move(self.arm, -11 * pull, 2 * pull)
        p.move(self.robe, -8 * pull, 2 * pull)
        for i, m in enumerate(self.trees):
            p.move(m, 9 * np.sin(gy / 70 - t * 1.5 + i) * np.clip(gy / 90, 0, 1.4), 0)
        for i, m in enumerate(self.shades):  # 影のような亡者は、すうっと流れる
            p.move(m, 14 * sin(t * 0.7 + i * 1.9), 3 * sin(t * 1.3 + i))
        for i, m in enumerate(self.souls):
            p.move(m, 1.2 * sin(t * 24 + i * 2), 4 * sin(t * 1.7 + i * 1.7))
        cam = camera([(0, 2590, 400, 790), (3.6, 2560, 385, 770), (A["K101"] + 0.6, 2165, 212, 430), (A["K102"], 2170, 210, 420), (A["K103"] - 1.2, 2180, 208, 405),
                      (A["K103"] + 1.2, 2370, 210, 640), (A["K104"] - 0.6, 2385, 205, 600), (A["K104"] + 2.2, 2445, 218, 560), (A["K105"] - 1.2, 2455, 220, 535), (A["K105"] + 1.3, 2698, 690, 560), (self.dur, 2712, 700, 530)], t)
        return shoot(p, t, cam, smoke=0.5, fog=0.42, heat=0.03, sparks=8, gain=1.05)


def enma_eyes(p):
    white = (226, 230, 233)
    p.eye([(1912, 468), (1917, 463), (1924, 464), (1929, 473), (1929, 480), (1922, 484), (1915, 479)], (1920.5, 474.0), 5.0, white)
    p.eye([(1950, 472), (1953, 462), (1962, 453), (1971, 453), (1976, 458), (1974, 467), (1966, 475), (1958, 478), (1951, 476)], (1961.5, 465.5), 6.2, white)


class Enma(Scene):
    words, A, dur = talk("朝五つ　閻魔", "r", [
        ("K201", ["「うそは、", "ついておらぬか」"], "l"), ("K202", ["男は、首を、", "横にふりました。"], "r"), ("K203", ["鏡が、", "ひかりました。"], "r", 0.3), ("K204", ["男のしたことが、", "すべて、", "うつっていました。"], "r")], tail=7.4)
    ROAR = dur - 4.4  # 閻魔が吠える秒

    def __init__(self):
        super().__init__()
        p = self.p = Pic(KYOSAI, 1.75, 1.65, SILK)
        enma_eyes(p)
        # 鏡：罪の場面を消した「空の鏡」を作り、あとから浮かびあがらせる
        fig = np.zeros((p.h, p.w), np.uint8)
        cv2.fillPoly(fig, [np.array([(1268, 690), (1428, 690), (1432, 925), (1398, 944), (1380, 958), (1335, 958), (1303, 905), (1312, 830), (1308, 775), (1268, 765)])], 1)
        box = self.box = (slice(660, 1000), slice(1230, 1470))
        mm = cv2.GaussianBlur(fig.astype(F32), (0, 0), 5)[box][..., None]
        full = p.grade(p.raw)[box]
        patch = cv2.GaussianBlur(cv2.inpaint(p.raw[box].astype(np.uint8), fig[box], 5, cv2.INPAINT_TELEA).astype(F32), (0, 0), 14)
        p.raw[box] = p.raw[box] * (1 - mm) + patch * mm
        p.finish()
        self.empty = p.base[box].copy()
        # 罪の場面は淡いので、線と色だけを濃くする
        q = np.clip(full / np.maximum(self.empty, 1e-3), 0.05, 1.1) ** 2.6
        self.sin = full * (1 - mm) + self.empty * q * mm
        m = np.zeros((p.h, p.w), F32)
        cv2.ellipse(m, (1335, 790), (118, 205), 0, 0, 360, 1.0, -1)
        man = np.zeros((p.h, p.w), F32)
        cv2.fillPoly(man, [np.array([(1180, 790), (1240, 760), (1302, 775), (1306, 905), (1300, 960), (1290, 1070), (1180, 1070)])], 1.0)
        self.shine = (cv2.GaussianBlur(m, (0, 0), 8) * (1 - cv2.GaussianBlur(man, (0, 0), 6)))
        self.lit = (slice(560, 1010), slice(1200, 1475))
        self.shine = self.shine[self.lit][..., None]
        P = p.poly
        self.m = {
            "head": P([(1880, 345), (2065, 345), (2055, 440), (2040, 540), (1990, 590), (1900, 580), (1865, 520), (1880, 440)], 24),
            "jaw": P([(1915, 517), (1985, 517), (1992, 545), (1960, 575), (1915, 560)], 7), "brow": P([(1903, 440), (1990, 438), (1990, 452), (1903, 458)], 5),
            "hand": P([(1752, 625), (1800, 625), (1850, 730), (1845, 790), (1755, 800)], 12),
            "kagu": P([(1500, 190), (1560, 140), (1700, 170), (1730, 300), (1760, 400), (1700, 460), (1530, 400), (1500, 330)], 22),
            "hair": P([(1690, 200), (1800, 120), (1950, 60), (1950, 110), (1830, 220), (1740, 330), (1690, 330)], 18),
            "ribbon": P([(1560, 150), (1650, 40), (1880, 20), (1880, 60), (1700, 120), (1600, 180)], 14),
            "off1": P([(1500, 480), (1700, 480), (1700, 590), (1650, 650), (1580, 640), (1500, 560)], 18), "off2": P([(1725, 440), (1840, 440), (1840, 600), (1790, 630), (1735, 600)], 14),
            "off3": P([(2190, 570), (2285, 565), (2285, 680), (2230, 720), (2190, 700)], 16), "off4": P([(2230, 440), (2490, 440), (2490, 590), (2400, 610), (2300, 600)], 18),
            "oniarm": P([(1140, 790), (1215, 760), (1310, 765), (1310, 860), (1260, 860), (1160, 850)], 16),
            "sinner": P([(1180, 790), (1240, 770), (1310, 775), (1310, 900), (1300, 1060), (1215, 1080), (1190, 930)], 16),
            "onihead": P([(1060, 640), (1200, 640), (1200, 720), (1160, 800), (1070, 760)], 18), "onihair": P([(1070, 650), (1210, 630), (1210, 700), (1100, 710)], 14),
            "oni2": P([(925, 600), (1025, 600), (1020, 720), (940, 720)], 16), "oni2jaw": P([(955, 703), (1015, 703), (1012, 725), (960, 728)], 6),
            "sash": P([(1165, 930), (1240, 960), (1245, 1010), (1170, 990)], 10),
            "whip": P([(1540, 670), (1580, 670), (1730, 980), (1745, 1070), (1690, 1085), (1660, 1000)], 20), "fgjaw": P([(1610, 1163), (1665, 1155), (1665, 1185), (1625, 1190)], 7),
            "fghead": P([(1510, 1080), (1700, 1060), (1710, 1190), (1510, 1200)], 24), "drag": P([(1770, 1200), (1860, 1200), (1990, 1250), (2060, 1300), (2060, 1420), (1950, 1400), (1840, 1320)], 26),
            "roast": P([(370, 750), (560, 740), (580, 900), (480, 970), (370, 930)], 24), "baba": P([(2330, 90), (2420, 90), (2420, 200), (2330, 200)], 18)}
        self.souls = [p.oval(*o) for o in ((1805, 1090, 45, 70), (1930, 1120, 60, 70), (2000, 1050, 40, 40), (2080, 1060, 60, 100), (2160, 1260, 60, 100), (1300, 1180, 130, 45),
                                           (1230, 1315, 130, 45), (1330, 1530, 50, 110), (1440, 1490, 50, 110), (2140, 320, 70, 60))]
        self.flame = p.full(P([(-60, 930), (330, 940), (420, 1130), (560, 1250), (690, 1200), (700, 1800), (-60, 1800)], 60))
        wisp = p.full(P([(2060, 1766), (2600, 1300), (3060, 1000), (3060, 1800)], 70)) * 0.7 + p.full(P([(1500, 1766), (1880, 1400), (2050, 1330), (1960, 1500), (1700, 1800)], 40)) * 0.5
        fan = np.clip((p.gx - 330) / 700, -0.45, 0.7)
        self.flow = (self.flame * fan * 95 + wisp * 55, -self.flame * 95 - wisp * 45, 1.5)
        self.sway = self.flame + wisp

    def paint(self, t):
        p, M, A, R = self.p, self.m, self.A, self.ROAR
        gx, gy = p.gx, p.gy
        # 鏡に罪がうつる
        seen = ss(A["K203"] + 0.3, A["K203"] + 2.6, t)
        flash = ss(A["K203"], A["K203"] + 0.5, t) * (1 - ss(A["K203"] + 0.8, A["K203"] + 3.2, t))
        glow = seen * (0.12 + 0.14 * sin(t * 5) + 0.06 * sin(t * 13.7)) + 0.65 * flash
        p.tex[self.box] = self.empty * (1 - seen) + self.sin * seen
        keep = p.base[self.lit].copy()
        keep[100:440, 30:270] = p.tex[self.box]
        p.tex[self.lit] = keep + self.shine * np.array([0.12, 0.30, 0.42], F32) * glow
        roar0 = ss(R, R + 0.15, t)
        look = ss(R - 2.3, R - 2.05, t)  # ぎょろりと鏡（左）を見て、吠える時は正面へ
        ask = ss(A["K201"] - 0.6, A["K201"] - 0.2, t) * (1 - look)  # 「うそは、ついておらぬか」と、鏡の前の男を見る
        lx = 3.5 * (1 - look) * (1 - ask) - 4.4 * ask - 5.0 * look + 5.2 * roar0 + 0.5 * sin(t * 23) * roar0
        ly = 4.0 * (1 - look) * (1 - ask) + 2.2 * ask + 1.0 * look + 0.3 * roar0
        p.gaze(lx / 5.6, ly / 5.6, 1 - 0.34 * roar0, (0.05, 0.12, 0.20))
        p.begin()
        roar = ss(R, R + 0.22, t) * (1 - 0.55 * ss(R + 1.9, R + 3.0, t))
        shake = roar * sin(t * 47)
        # 閻魔：鏡の方へ首をひねり、いったん顎をひいて、吠える
        turn = ss(R - 2.4, R - 1.5, t)
        tame = ss(R - 0.8, R - 0.2, t) * (1 - ss(R, R + 0.12, t))
        say = ss(A["K201"], A["K201"] + 0.2, t) * (1 - ss(A["K201"] + 2.2, A["K201"] + 2.5, t)) * max(0, sin((t - A["K201"]) * 11))
        p.rot(M["head"], 1975, 570, 1.0 * sin(t * 1.3) - 3.2 * turn + 3.4 * tame - 3.6 * roar + 0.5 * shake)
        p.move(M["head"], -9 * roar, 5 * tame + 3 * roar)
        p.move(M["jaw"], 0, -7 * (1 - roar) + 11 * roar + 2.2 * shake + 6 * say)
        p.move(M["brow"], 0, 3.5 * turn - 5 * roar)
        lift = ss(R - 0.9, R - 0.2, t) * (1 - ss(R - 0.03, R + 0.08, t))
        p.rot(M["hand"], 1850, 770, 7 * lift + 0.9 * sin(t * 2.1))
        p.move(M["hand"], 0, -20 * lift)
        # 見る目・嗅ぐ鼻：雲にのってただよう
        for k, g in (("kagu", 1), ("hair", 0.5)):
            p.move(M[k], 7 * g * sin(t * 0.9), 10 * g * sin(t * 1.25))
        p.move(M["hair"], 0, 11 * np.sin(gx / 34 - t * 4.2))
        p.move(M["ribbon"], 0, 9 * np.sin(gx / 42 - t * 3.6))
        # 役人たち
        p.rot(M["off1"], 1610, 640, 2.4 * sin(t * 1.1) + 3 * roar)
        p.rot(M["off2"], 1780, 600, 1.8 * sin(t * 0.9 + 1) + 4 * roar)
        p.rot(M["off3"], 2240, 690, 2.2 * sin(t * 1.0 + 2) - 4 * roar)
        p.rot(M["off4"], 2350, 590, 1.8 * sin(t * 0.8 + 3) - 3 * roar)
        # 鬼が亡者の髪をつかんで、鏡へ押しつける。亡者は首を横にふる
        pull = sin(t * 2.6) + 0.35 * sin(t * 6.1)
        no = ss(A["K202"], A["K202"] + 0.5, t) * (1 - ss(A["K202"] + 3.4, A["K202"] + 4.2, t))
        p.move(M["oniarm"], 9 * pull, 4 * pull)
        p.rot(M["sinner"], 1245, 1050, 2.2 * pull + 3.0 * no * sin(t * 7.5))
        p.move(M["sinner"], 1.6 * sin(t * 31), 0)
        p.rot(M["onihead"], 1100, 770, 4 * sin(t * 2.6 - 0.6))
        p.move(M["onihair"], 0, 6 * np.sin(gx / 20 - t * 5))
        p.rot(M["oni2"], 975, 715, 4.5 * sin(t * 1.1 + 0.5))
        p.move(M["oni2jaw"], 0, 5 * max(0, sin(t * 3.1)))
        p.move(M["sash"], 0, 7 * np.sin(gx / 16 - t * 6))
        # 手前の鬼：棒をふり、亡者を引きずる
        p.rot(M["whip"], 1690, 1090, 4.5 * sin(t * 2.2))
        p.rot(M["fghead"], 1560, 1190, 2.5 * sin(t * 2.2 - 0.5))
        p.move(M["fgjaw"], 0, 5 * max(0, sin(t * 4.4)))
        p.move(M["drag"], -10 * max(0, sin(t * 2.2)), 3 * sin(t * 2.2))
        p.rot(M["roast"], 600, 790, 3.5 * sin(t * 1.5))
        p.rot(M["baba"], 2380, 200, 3 * sin(t * 1.2))
        for i, m in enumerate(self.souls):  # 亡者はふるえ、吠え声でちぢみあがる
            p.move(m, 1.3 * sin(t * 26 + i * 2) * (0.5 + 1.6 * roar), 2.6 * sin(t * 1.8 + i * 1.7) + 7 * roar)
        p.dx += self.sway * 13 * tile(N2, gx * 0.35, gy * 0.35 + t * 95)
        p.dy += self.sway * 9 * tile(N1, gx * 0.35, gy * 0.35 + t * 95)
        x, y, w = camera([(0, 1500, 883, 2930), (1.6, 1490, 885, 2830), (3.6, 1700, 330, 900), (A["K201"] - 0.7, 1720, 335, 860), (A["K201"] + 0.9, 1900, 520, 760), (A["K202"] - 1.2, 1905, 515, 700),
                          (A["K202"] + 1.0, 1290, 840, 860), (A["K203"] - 0.6, 1300, 835, 820), (A["K203"] + 2.4, 1370, 800, 640), (A["K204"] + 1.0, 1385, 805, 560), (R - 3.3, 1390, 810, 520),
                          (R - 2.0, 1905, 700, 1330), (R - 1.0, 1935, 610, 980), (R - 0.1, 1950, 520, 720), (R + 0.2, 1948, 500, 610), (R + 4.0, 1950, 505, 690)], t)
        if t >= R:
            amp = w * 0.011 * math.exp(-(t - R) * 2.4)
            x, y = x + amp * sin(t * 71), y + amp * sin(t * 83 + 1)
        fk = 0.5 + 0.5 * sin(t * 9) * sin(t * 5.3 + 1)
        return shoot(p, t, (x, y, w), flow=self.flow, smoke=0.42, heat=0.06 + 0.26 * roar, sparks=int(18 + 72 * roar), glow=(self.flame, [-0.35, -0.12, 0.42], 0.7 + 0.5 * fk))


class Fire(Scene):
    words, A, dur = talk("昼九つ　炎の柱", "r", [
        ("K301", ["人を、", "だました人たちです。"], "r"), ("K302", ["燃えつきると、", "もとの体に、", "もどります。"], "r"), ("K303", ["そして、", "また、燃えます。"], "r"),
        ("K304", ["太吉は、", "いつ終わるのか、と、", "ききました。"], "l"), ("K305", ["鬼は、", "答えませんでした。"], "l")])

    def __init__(self):
        super().__init__()
        p = self.p = Pic("tnm_A-10942/A-10942_E0016248.jpg", 1.45, 1.75, [0.62, 0.86, 1.12], (0, 42, 3000, 1332))
        self.glow = p.red(45, 80, 7, 6)
        p.finish()
        reg = p.full(p.poly([(1540, 1345), (1540, 700), (1650, 300), (1880, 60), (2560, 60), (2860, 260), (2870, 960), (2560, 1000), (2480, 1345)], 45))
        figs = p.full(p.poly([(1530, 910), (1640, 910), (1690, 1200), (1530, 1200)], 26)) + p.full(p.poly([(2560, 1000), (2870, 900), (2870, 1290), (2560, 1240)], 30))
        self.h = (reg * np.clip(1 - figs, 0, 1) * np.clip((1350 - p.gy) / 1300, 0, 1) ** 0.75)
        self.oniL = p.poly([(1530, 900), (1640, 900), (1680, 1080), (1530, 1090)], 20)
        self.oniR = p.poly([(2680, 1000), (2800, 1000), (2810, 1130), (2690, 1130)], 20)
        self.club = p.poly([(2790, 890), (2850, 890), (2870, 1110), (2800, 1110)], 14)
        self.dead = [p.oval(2350, 860, 60, 70), p.oval(2265, 910, 40, 60), p.oval(2000, 1050, 50, 70), p.oval(2620, 1090, 60, 60), p.oval(1860, 1290, 60, 30)]
        self.swirl = tile(N1, p.gx * 0.25, p.gx * 0 + 40)

    def paint(self, t):
        p = self.p
        p.begin()
        gx, gy, h, A = p.gx, p.gy, self.h, self.A
        still = 1 - 0.85 * ss(A["K305"] - 0.8, A["K305"] + 0.4, t)  # 鬼は答えず、動きを止める
        gust = 1 + 0.35 * sin(t * 1.3)
        p.dx += h * gust * (24 * np.sin(gy / 95 + t * 5.4 + 5 * self.swirl) + 10 * np.sin(gy / 38 + gx / 70 + t * 10))
        p.dy += h * (20 * np.sin(gy / 120 + gx / 85 + t * 4.6) + 5 * np.sin(gy / 30 + t * 13))
        p.rot(self.oniL, 1560, 1090, 4 * sin(t * 2.3))
        p.rot(self.oniR, 2740, 1130, 4 * still * sin(t * 2.0 + 1))
        p.rot(self.club, 2830, 1100, 7 * still * sin(t * 2.0 + 0.4))
        for i, m in enumerate(self.dead):
            p.move(m, 2.5 * sin(t * 19 + i * 2), 6 * sin(t * 2.6 + i * 1.8))
        cam = camera([(0, 1960, 960, 860), (3.6, 1990, 940, 840), (A["K301"] + 1.0, 2370, 880, 720), (A["K302"] - 1.0, 2380, 870, 660), (A["K302"] + 1.4, 2090, 1060, 620), (A["K303"] - 0.6, 2100, 1040, 600),
                      (A["K303"] + 2.4, 2200, 560, 1050), (A["K304"] - 1.0, 2190, 640, 1250), (A["K304"] + 1.6, 2545, 1010, 860), (A["K305"] - 0.6, 2580, 1015, 800), (A["K305"] + 1.6, 2690, 1050, 560), (self.dur, 2705, 1050, 500)], t)
        flick = self.glow * (0.75 + 0.9 * tile(N2, gx * 0.3, gy * 0.3 + t * 110))
        return shoot(p, t, cam, smoke=0.35, heat=0.22, sparks=80, glow=(flick, [0.1, 0.45, 0.75], 0.85))


class Oni(Scene):
    words, A, dur = talk("八つ時　鬼", "l", [
        ("K401", ["鬼には、", "目が、三つ", "ありました。"], "l"), ("K402", ["三つとも、", "太吉を、", "見ていました。"], "l"), ("K403", ["「ひとつ、", "席が、あいておる」"], "l", 0.4)], tail=4.6)
    L = dur - 4.1  # 笑いだす秒

    def __init__(self):
        super().__init__()
        p = self.p = Pic("narahaku_644-0/H055872.jpg", 1.3, 1.6, [0.66, 0.88, 1.10], (0, 48, 3000, 1980))
        white = (168, 192, 206)
        p.eye([(1767, 612), (1778, 603), (1791, 607), (1798, 614), (1796, 624), (1783, 634), (1771, 628)], (1782, 618), 6.4, white)
        p.eye([(1825, 650), (1838, 643), (1850, 643), (1854, 652), (1849, 661), (1836, 667), (1826, 660)], (1839, 654), 6.2, white)
        p.eye([(1747, 679), (1757, 675), (1769, 676), (1771, 682), (1762, 688), (1752, 686)], (1759, 681), 4.4, white)
        red = p.red(62, 100, 9, 9)
        p.finish()
        P = p.poly
        area = p.full(P([(900, 1060), (1600, 1040), (1720, 1420), (1950, 1560), (2020, 1980), (900, 1980)], 40))
        self.red = red * area
        self.head = P([(1700, 560), (1800, 480), (1990, 480), (2030, 560), (2010, 760), (1930, 840), (1800, 840), (1710, 760)], 34)
        self.jaw = P([(1828, 766), (1925, 762), (1945, 800), (1900, 840), (1835, 835)], 12)
        self.brow = P([(1755, 585), (1810, 590), (1870, 630), (1860, 642), (1800, 618), (1755, 604)], 8)
        self.hair = P([(1690, 800), (1790, 800), (1790, 1040), (1660, 1060)], 18)
        self.hair2 = P([(1990, 880), (2050, 880), (2050, 1040), (1980, 1040)], 14)
        self.arm = P([(1790, 840), (1890, 850), (1870, 1240), (1840, 1340), (1650, 1330), (1650, 1240), (1790, 1200)], 26)
        self.body = p.oval(2180, 980, 190, 260)
        self.back = P([(2050, 570), (2150, 560), (2330, 690), (2320, 800), (2060, 790)], 24)
        self.stick = P([(2030, 420), (2080, 420), (2080, 780), (2030, 780)], 12)
        self.m1 = P([(1060, 960), (1270, 980), (1270, 1160), (1100, 1200), (1060, 1120)], 22)
        self.m2 = P([(980, 1210), (1160, 1200), (1180, 1370), (1010, 1400)], 22)
        self.w1 = P([(1790, 1350), (1900, 1340), (2000, 1460), (1880, 1520), (1790, 1500)], 22)

    def paint(self, t):
        p = self.p
        p.begin()
        gx, gy = p.gx, p.gy
        A, L = self.A, self.L
        laugh = ss(L, L + 0.4, t)
        ha = laugh * max(0, sin((t - L) * 13)) * (1 - 0.6 * ss(L + 1.9, L + 2.9, t))
        seat = ss(A["K403"] - 1.0, A["K403"] - 0.4, t) * (1 - ss(L - 0.7, L - 0.2, t))  # あいた席を見る
        turn = ss(A["K402"] + 0.6, A["K402"] + 1.0, t) * (1 - seat)
        # 目：亡者を見おろし、ぐるりと見まわし、最後にこちらを見る
        roll = ss(A["K401"] + 0.2, A["K401"] + 2.0, t) * (1 - seat)
        lx = -0.95 * (1 - roll) + roll * (1 - turn) * 0.95 * sin(t * 2.6) - 0.05 * turn
        ly = 0.45 * (1 - roll) + roll * (1 - turn) * 0.4 * math.cos(t * 2.6) + 0.05 * turn
        p.gaze(lx, ly, 1.0 - 0.28 * turn)
        p.rot(self.head, 2010, 720, 2.6 * sin(t * 1.4) - 3.5 * turn + 2.2 * ha)
        p.move(self.head, -10 * turn, 5 * turn - 5 * ha)
        p.move(self.jaw, 0, 4 * max(0, sin(t * 2.1)) * (1 - laugh) + 6 * laugh + 13 * ha)
        p.move(self.brow, 0, -5 * laugh)
        p.move(self.hair, 11 * np.sin(gy / 45 - t * 2.6), 0)
        p.move(self.hair2, 8 * np.sin(gy / 40 - t * 2.4), 0)
        p.rot(self.arm, 1840, 860, 1.6 * sin(t * 1.4 + 0.5))
        p.move(self.body, 0, 6 * sin(t * 1.7) - 5 * ha)
        p.move(self.back, 0, 6 * sin(t * 1.7 + 0.4) - 7 * ha)
        p.rot(self.stick, 2055, 790, 2.2 * sin(t * 1.7))
        p.rot(self.m1, 1150, 1180, 4 * sin(t * 2.0))
        p.rot(self.m2, 1080, 1400, 4 * sin(t * 1.6 + 1))
        p.rot(self.w1, 1930, 1510, 3.5 * sin(t * 1.8 + 2))
        for m, k in ((self.m1, 0), (self.m2, 2), (self.w1, 4)):
            p.move(m, 1.4 * sin(t * 27 + k), 0)
        p.dx += self.red * (15 * np.sin(gy / 62 + t * 6.2) + 7 * np.sin(gy / 27 + gx / 60 + t * 10))
        p.dy += self.red * 13 * np.sin(gy / 80 + gx / 70 + t * 5)
        flick = self.red * (0.8 + 0.9 * tile(N2, gx * 0.25, gy * 0.25 + t * 90))
        cam = camera([(0, 1130, 1300, 1000), (3.6, 1190, 1290, 960), (A["K401"] + 1.2, 1730, 680, 760), (A["K402"] - 0.4, 1735, 660, 640), (A["K402"] + 2.8, 1770, 650, 440), (A["K403"] - 1.2, 1772, 650, 420),
                      (A["K403"] + 0.9, 1530, 1420, 1040), (L - 1.0, 1500, 1440, 980), (L + 0.3, 1730, 700, 860), (self.dur, 1750, 690, 760)], t, 0.0022 * ha)
        return shoot(p, t, cam, smoke=0.4, heat=0.10 + 0.14 * laugh, sparks=45, glow=(flick, [0.2, 0.6, 1.1], 1.0), gain=1.2)


class River(Scene):
    words, A, dur = talk("暮れ六つ　熱い川", "r", [
        ("K501", ["夕方になると、", "つめたい風が、", "ふきます。"], "r"), ("K502", ["「活きよ、活きよ」"], "r", 0.5), ("K503", ["たおれていた人が、", "起きあがります。"], "r"),
        ("K504", ["そして、朝から、", "くりかえします。"], "l"), ("K505", ["地獄の一日は、", "人の世の、", "九百万年です。"], "l", 0.4)])

    def __init__(self):
        super().__init__()
        p = self.p = Pic("tnm_A-10942/A-10942_E0016250.jpg", 1.5, 1.7, [0.60, 0.86, 1.10], (0, 42, 3000, 1332))
        for x0, y0, x1, y1, pts in ((1060, 500, 1125, 565, [(1080, 517), (1088, 522), (1101, 526), (1102, 548), (1086, 549), (1078, 540)]),
                                    (645, 815, 710, 880, [(665, 826), (673, 822), (690, 838), (690, 856), (668, 854)])):  # 局部の線を、まわりの色でなじませて消す
            m = np.zeros((y1 - y0, x1 - x0), np.uint8)
            cv2.fillPoly(m, [np.array(pts) - [x0, y0]], 255)
            p.raw[y0:y1, x0:x1] = cv2.inpaint(p.raw[y0:y1, x0:x1].astype(np.uint8), m, 4, cv2.INPAINT_TELEA)
        red = p.red(40, 75, 5, 7)
        p.finish()
        P = p.poly
        water = p.full(P([(500, 1345), (640, 1230), (1000, 1110), (1330, 990), (1400, 890), (1340, 830), (1500, 760), (1930, 640), (1930, 1345)], 14))
        self.bods = [P([(1630, 830), (1790, 820), (1860, 950), (1850, 1000), (1720, 990), (1620, 900)], 14), P([(1310, 1080), (1480, 1110), (1490, 1240), (1370, 1235), (1300, 1130)], 14),
                     P([(1670, 1070), (1790, 1060), (1820, 1230), (1690, 1225)], 14)]
        dry = np.clip(1 - sum(p.full(b) for b in self.bods), 0, 1)
        self.water = water * dry
        self.flow = (-self.water * 34, self.water * 13, 1.7)
        self.shine = self.water
        flames = [[(630, 120), (720, 120), (720, 230), (640, 230)], [(590, 280), (625, 280), (625, 365), (585, 365)], [(900, 200), (1020, 200), (1000, 330), (900, 330)], [(850, 330), (890, 330), (890, 430), (850, 430)],
                  [(1140, 165), (1200, 165), (1195, 280), (1140, 280)], [(690, 470), (775, 470), (770, 590), (690, 590)], [(550, 600), (710, 600), (710, 730), (550, 730)], [(1700, 310), (1785, 310), (1785, 440), (1710, 430)], [(1580, 400), (1630, 400), (1630, 490), (1580, 490)]]
        self.flames = (np.clip(sum(p.full(P(f, 9)) for f in flames), 0, 1) * red)
        self.people = [(P([(880, 460), (980, 460), (980, 560), (900, 570)], 14), 980, 520), (P([(1290, 270), (1370, 270), (1380, 400), (1300, 410)], 14), 1390, 350),
                       (P([(760, 700), (880, 700), (890, 780), (800, 780)], 14), 790, 780), (P([(870, 770), (965, 770), (965, 860), (870, 850)], 12), 860, 830),
                       (P([(1590, 260), (1670, 260), (1670, 380), (1590, 380)], 14), 1580, 380)]
        self.hands = [(P([(1630, 860), (1680, 860), (1710, 930), (1650, 930)], 10), 1710, 930), (P([(1745, 815), (1785, 815), (1790, 880), (1750, 890)], 9), 1765, 890), (P([(1310, 1080), (1350, 1080), (1370, 1150), (1320, 1150)], 10), 1370, 1160)]

    def paint(self, t):
        p = self.p
        p.begin()
        gx, gy = p.gx, p.gy
        p.dx += self.water * (8 * np.sin(gy / 42 + t * 2.2) + 4 * np.sin(gx / 50 - t * 3))
        p.dy += self.water * (9 * np.sin(gx / 55 + gy / 90 + t * 3.2) + 4 * np.sin(gx / 24 + t * 5.5))
        p.dx += self.flames * (9 * np.sin(gy / 26 + t * 7) + 3 * np.sin(gy / 12 + t * 12))
        p.dy += self.flames * 6 * np.sin(gy / 34 + gx / 30 + t * 6)
        for i, b in enumerate(self.bods):  # 川の中で浮き沈みする
            p.move(b, 9 * sin(t * 1.1 + i * 2), 13 * sin(t * 1.7 + i * 1.9))
        for i, (m, cx, cy) in enumerate(self.hands):
            p.rot(m, cx, cy, 11 * sin(t * 3.3 + i * 2))
        A = self.A
        rise = ss(A["K502"] + 0.3, A["K502"] + 1.5, t) + 0.8 * ss(A["K503"], A["K503"] + 1.2, t)  # 「活きよ」の声で、たおれた者が身じろぎする
        for i, (m, cx, cy) in enumerate(self.people):
            p.rot(m, cx, cy, (2 + 5 * rise) * sin(t * (1.6 + 0.8 * rise) + i * 1.6))
        cam = camera([(0, 1420, 1010, 980), (3.6, 1370, 1020, 960), (A["K501"] + 1.0, 800, 325, 570), (A["K502"] - 1.0, 805, 335, 550), (A["K502"] + 0.8, 985, 600, 720), (A["K503"] - 0.8, 975, 610, 690),
                      (A["K503"] + 1.4, 870, 770, 660), (A["K504"] - 0.8, 880, 775, 620), (A["K504"] + 1.8, 1500, 960, 820), (A["K505"], 1520, 975, 780), (self.dur, 1420, 985, 1000)], t)
        flick = self.shine * (0.55 + 1.3 * np.clip(tile(N2, gx * 0.5 + t * 40, gy * 0.9 - t * 20), 0, 1)) + self.flames
        return shoot(p, t, cam, flow=self.flow, smoke=0.45, fog=0.10, heat=0.12, sparks=40, glow=(flick, [0.05, 0.25, 0.55], 0.9), gain=1.18)


class Jizo(Scene):
    words, A, dur = talk("夜明け　地蔵", "r", [
        ("K601", ["白い袖が、", "のびてきました。"], "r"), ("K602", ["太吉は、それに、", "つかまりました。"], "l"), ("K603", ["目をさますと、", "いつもの、", "ふとんの中でした。"], "r", 0.6),
        ("K604", ["手首に、", "大きな手のあとが、", "残っていました。"], "l", 0.6)], tail=2.0)

    def __init__(self):
        super().__init__()
        p = self.p = Pic(KYOSAI, 2.7, 1.9, [0.62, 0.88, 1.06])
        p.finish()
        P = p.poly
        self.sleeve = P([(395, 545), (470, 530), (560, 455), (630, 430), (630, 495), (560, 520), (490, 575), (470, 690), (380, 700), (390, 600)], 20)
        self.jhead = P([(595, 350), (645, 350), (650, 405), (600, 410)], 12)
        self.jizo = p.oval(680, 480, 140, 130)
        self.lotus = [p.oval(240, 830, 60, 60), p.oval(290, 790, 50, 60), p.oval(365, 725, 40, 25)]
        self.roast = P([(370, 750), (560, 740), (580, 900), (480, 970), (370, 930)], 24)
        self.flame = p.full(P([(-60, 930), (330, 940), (420, 1130), (560, 1250), (690, 1200), (700, 1800), (-60, 1800)], 60))
        fan = np.clip((p.gx - 330) / 700, -0.45, 0.7)
        self.flow = (self.flame * fan * 95, -self.flame * 95, 1.5)
        r = np.sqrt((p.gx - 700) ** 2 + (p.gy - 440) ** 2)
        a = np.arctan2(p.gy - 440, p.gx - 700)
        self.halo, self.r, self.a = np.exp(-(r / 260) ** 2), r, a

    def paint(self, t):
        p = self.p
        p.begin()
        gx, gy = p.gx, p.gy
        A = self.A
        lift = ss(A["K601"] - 0.5, A["K602"] + 2.5, t)
        p.move(self.sleeve, 16 * lift + 2 * sin(t * 1.6), -20 * lift + 3 * sin(t * 1.6))
        p.move(self.sleeve, 0, 3 * np.sin(gx / 26 - t * 3))
        p.rot(self.jhead, 625, 405, 3.5 * sin(t * 0.8) - 2)
        p.move(self.jizo, 0, 4 * sin(t * 1.0))
        for i, m in enumerate(self.lotus):
            p.move(m, 3 * sin(t * 0.9 + i), 5 * sin(t * 1.2 + i * 1.5))
        p.rot(self.roast, 600, 790, 3.5 * sin(t * 1.5))
        p.dx += self.flame * 12 * np.sin(gy / 50 + t * 5)
        dawn = ss(A["K601"] - 1.5, A["K602"] + 1, t) + 0.5 * ss(A["K602"] + 3.5, A["K603"] + 1.5, t) * (1 - 1.7 * ss(A["K604"] - 0.8, A["K604"] + 0.6, t))
        rays = self.halo * (1 + 0.35 * np.sin(self.a * 14 + t * 0.5) * np.clip(self.r / 160, 0, 1) + 0.12 * np.sin(self.r / 24 - t * 2.4)) * (0.10 + 0.44 * dawn)
        cam = camera([(0, 455, 960, 860), (3.6, 430, 900, 800), (A["K601"] + 2.0, 590, 520, 760), (A["K602"] - 0.5, 580, 520, 700), (A["K602"] + 2.2, 510, 560, 500), (A["K603"] - 1.2, 515, 555, 480),
                      (A["K603"] + 1.6, 730, 440, 560), (A["K604"] - 1.0, 725, 440, 540), (A["K604"] + 1.2, 455, 560, 340), (self.dur, 470, 552, 290)], t)
        return shoot(p, t, cam, flow=self.flow, smoke=0.4 * (1 - 0.6 * dawn), fog=0.12, heat=0.08 * max(0, 1 - dawn), sparks=int(30 * max(0, 1 - dawn)), glow=(rays, [0.55, 0.85, 1.0], 1.0), gain=1.02)


class End(Scene):
    words = [(1.0, 1.3 + len(voice("K701")) / 44100 + 0.9, ["あなたは今日、", "うそを", "つきましたね。"], 78, "r", 110, False, "K701")]
    QUIET = words[0][1]  # ここから2秒、音も字も消え、目だけが残る
    dur = round(QUIET + 2.6, 1)

    def __init__(self):
        super().__init__()
        self.p = Pic(KYOSAI, 1.75, 1.65, SILK)
        enma_eyes(self.p)
        self.p.finish()

    def paint(self, t):  # 声が消えると、閻魔の目だけが闇に残り、こちらを向く
        p, Q = self.p, self.QUIET
        dark, turn = ss(Q - 0.6, Q + 0.5, t), ss(Q + 0.7, Q + 0.9, t)
        p.gaze(-0.55 + 0.6 * turn, 0.35 - 0.3 * turn, 0.95 - 0.25 * turn, (0.05, 0.12, 0.20))
        p.begin()
        x, y, w = cam = camera([(0, 2045, 480, 440), (Q, 2036, 477, 400), (self.dur, 2000, 474, 340)], t)
        im = shoot(p, t, cam, smoke=0.5 * (1 - dark), heat=0.05 * (1 - dark), sparks=0 if dark > 0.5 else 14, gain=0.46 + 0.06 * sin(t * 2.2) + 0.40 * dark)
        z = w / W
        d = ((hx - W / 2) * z + x - 1941) ** 2 / 62 ** 2 + ((hy - H / 2) * z + y - 470) ** 2 / 30 ** 2
        return cv2.multiply(im, cv2.merge([up(1 - dark * (1 - np.exp(-d ** 1.5)))] * 3))


class Notes(Scene):
    """物語のあとの、絵と教えの説明。声なし。絵はゆがめず、もとの色に近いまま見せる"""
    # (秒, 絵, 絵の範囲 x0,y0,x1,y1, 見出し, 見出しの下の小さい字, 本文)
    PAGES = [
        (10.0, "narahaku_644-0/H055872.jpg", (600, 60, 2390, 1970), "地獄草紙", "国宝　平安時代・十二世紀", ["お経に書かれた", "地獄のようすを、", "絵にした巻物です。"]),
        (10.0, KYOSAI, (20, 20, 2980, 1746), "地獄極楽図", "河鍋暁斎　明治時代", ["閻魔の裁きと、", "地獄の責め苦、", "救いの地蔵が、", "一枚に描かれています。"]),
        (11.0, "tnm_A-10942/A-10942_E0016246.jpg", (60, 50, 1590, 1330), "地獄の教え", "", ["地獄の話は、仏教とともに", "日本へ伝わりました。", "平安時代の僧、源信の", "『往生要集』などで、", "広く知られていきます。"]),
        (10.0, "tnm_A-10942/A-10942_E0016246.jpg", (60, 50, 1590, 1330), "", "", ["悪い行いには、", "報いがある。", "地獄の絵と話は、", "その教えを伝えるものとして、", "語りつがれてきました。"]),
        (7.0, None, None, "", "", ["太吉の話は、創作です。", "", "絵　「地獄草紙」東京国立博物館蔵・奈良国立博物館蔵", "河鍋暁斎「地獄極楽図」東京国立博物館蔵", "出典：ColBase（https://colbase.nich.go.jp/）の画像を加工", "", "声　VOICEVOX:冥鳴ひまり　VOICEVOX:青山龍星"]),
    ]
    dur = sum(p[0] for p in PAGES)

    def __init__(self):
        super().__init__()
        self.pages = []
        for d, file, box, head, sub, body in self.PAGES:
            art, ink = np.zeros((H, W, 3), F32), np.zeros((H, W), F32)
            if file is None:  # 出典は横書き
                im = Image.new("L", (W, H), 0)
                f = ImageFont.truetype(str(ROOT / "public/fonts/ShipporiMincho-SemiBold.ttf"), 40)
                for i, l in enumerate(body):
                    ImageDraw.Draw(im).text((W // 2, H // 2 + (i - (len(body) - 1) / 2) * 76), l, font=f, fill=255, anchor="mm")
                ink = np.asarray(im, F32) / 255
            else:
                x0, y0, x1, y1 = box
                raw = cv2.imdecode(np.fromfile(PIC / file, np.uint8), cv2.IMREAD_COLOR)[y0:y1, x0:x1]
                z = min(1130 / (x1 - x0), 860 / (y1 - y0))
                raw = cv2.resize(raw, None, fx=z, fy=z, interpolation=cv2.INTER_AREA).astype(F32) / 255
                h, w = raw.shape[:2]
                x, y = 80 + (1130 - w) // 2, (H - h) // 2
                art[y:y + h, x:x + w] = raw ** 1.25 * np.array([0.80, 0.90, 0.95], F32) * 0.9
                right = W - 70
                for lines, size in (([head], 88), ([sub], 34), (body, 46)):
                    if lines[0]:
                        m = vertical(lines, size, "ShipporiMincho-SemiBold.ttf")
                        ys, xs = np.where(m > 0.05)
                        m = m[:, xs.min():xs.max() + 1]
                        top = 110 - size // 2 + (0 if size == 88 else 12)
                        ink[top:top + m.shape[0], right - m.shape[1]:right] = m
                        right -= m.shape[1] + (26 if size == 88 else 56)
            self.pages.append((d, art, ink[..., None]))

    def paint(self, t):
        a = 0
        for d, art, ink in self.pages:
            if t < a + d:
                break
            a += d
        u = t - a
        k = 1 - ss(d - 0.8, d - 0.1, u)
        im = art * (ss(0.1, 1.2, u) * k)
        al = ink * (ss(0.7, 1.8, u) * k)
        return (im * (1 - al) + np.array([0.80, 0.91, 0.96], F32) * al).astype(F32)


SCENES = {"title": Title, "sanzu": Sanzu, "enma": Enma, "fire": Fire, "oni": Oni, "river": River, "jizo": Jizo, "end": End, "notes": Notes}


# ---------- 音 ----------
def sound(path, names):
    sr = 44100
    notes, names = "notes" in names, [k for k in names if k != "notes"]  # 絵の説明の音は、物語の音を作ったあとに足す
    total = sum(SCENES[k].dur for k in names)
    n = int(total * sr)
    a = np.zeros(n)
    r = np.random.default_rng(5)
    T = np.arange(n) / sr
    at, start = 0.0, {}
    for k in names:
        start[k] = at
        at += SCENES[k].dur

    def band(sec, f0, width):
        m = int(sec * sr)
        F = np.fft.rfft(r.standard_normal(m))
        F *= np.exp(-((np.log(np.maximum(np.fft.rfftfreq(m, 1 / sr), 1) / f0)) ** 2) / width)
        x = np.fft.irfft(F, m)
        return x / np.abs(x).max()

    def add(t, sig):
        i = int(t * sr)
        if i < n:
            m = min(len(sig), n - i)
            a[i:i + m] += sig[:m]

    def drum(t, g):
        x = np.arange(int(1.4 * sr)) / sr
        add(t, g * np.sin(2 * np.pi * (50 * x + 3 * (1 - np.exp(-x * 18)))) * np.exp(-x * 4.2))

    def bell(t, g, f=98):
        x = np.arange(int(9 * sr)) / sr
        add(t, g * sum(k * np.sin(2 * np.pi * f * m * x) * np.exp(-x * d) for m, k, d in ((1, 1, .45), (2.01, .55, .7), (2.74, .4, 1.0), (4.1, .22, 1.6), (5.43, .12, 2.4))) * np.minimum(x / .004, 1))

    def slot(k, sig, g):
        x = np.arange(len(sig)) / sr
        d = len(sig) / sr
        add(start[k], g * sig * np.clip(np.minimum(x, d - x) / 0.8, 0, 1))

    a += 0.055 * band(total, 190, 0.8) * (1 + 0.5 * np.sin(T * 0.7)) + 0.03 * np.sin(2 * np.pi * 55 * T) + 0.025 * np.sin(2 * np.pi * 58.3 * T)
    bell(0.4, 0.13)
    for k in names:
        if k not in ("title", "end", "jizo"):
            drum(start[k], 0.42), drum(start[k] + 0.45, 0.28)
    on = lambda k, line: start[k] + SCENES[k].A[line]  # その行の声が始まる秒
    # 三途の川：水音と風
    if "sanzu" in start:
        w = band(Sanzu.dur, 520, 0.35)
        slot("sanzu", w * (1 + 0.5 * np.sin(np.arange(len(w)) / sr * 2.1)), 0.10)
    # 閻魔：鏡が鳴り、太鼓でためて、吠える
    if "enma" in start:
        x = np.arange(int(3.8 * sr)) / sr
        add(on("enma", "K203") - 0.1, 0.05 * sum(np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, d in ((1760, 1.6), (2637, 2.4), (4186, 3.5))))
        R = start["enma"] + Enma.ROAR
        for t in (-2.3, -0.8, -0.4):
            drum(R + t, 0.45)
        add(R, 0.75 * np.sin(2 * np.pi * (41 * x + 5 * (1 - np.exp(-x * 14)))) * np.exp(-x * 1.7))
        growl = band(3.8, 210, 0.55)[:len(x)] * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * (34 * x + 1.5 * np.sin(x * 9))))) * np.minimum(x / 0.06, 1) * np.exp(-np.maximum(x - 1.3, 0) * 2.2)
        add(R, 0.50 * growl)
    # 炎：低いうなりと、はぜる音。鬼が答えないところで、火の音も遠のく
    for k, g in (("fire", 0.30), ("oni", 0.13)):
        if k not in start:
            continue
        d = SCENES[k].dur
        x = np.arange(int(d * sr)) / sr
        fade = 1 - 0.7 * np.clip((x - SCENES[k].A["K305"] + 1) / 1.5, 0, 1) if k == "fire" else 1
        slot(k, band(d, 150, 0.5)[:len(x)] * (1 + 0.45 * np.sin(x * 8) * np.sin(x * 3.1)) * fade, g)
        for _ in range(int(d * 13)):
            c = np.arange(int(0.05 * sr)) / sr
            add(start[k] + r.random() * (d - 0.5), g * 0.5 * r.random() * r.standard_normal(len(c)) * np.exp(-c * 160))
    # 鬼の笑い：こもった低い声のような音
    if "oni" in start:
        L = start["oni"] + Oni.L
        for j in range(7):
            x = np.arange(int(0.42 * sr)) / sr
            v = np.sign(np.sin(2 * np.pi * (74 - j * 2.2) * x)) * 0.5 + band(0.42, 300, 0.5)[:len(x)] * 0.8
            add(L + 0.02 + j * 2 * math.pi / 13, 0.20 * (0.95 ** j) * cv2.GaussianBlur(v.reshape(-1, 1), (1, 61), 9).ravel() * np.sin(np.pi * np.minimum(x / 0.40, 1)) ** 0.7)
        drum(L, 0.6)
    # 熱い川：煮える泡と、「つめたい風」
    if "river" in start:
        d = River.dur
        slot("river", band(d, 330, 0.4), 0.10)
        for _ in range(int(d * 15)):
            c = np.arange(int(0.09 * sr)) / sr
            f = 160 + 260 * r.random()
            add(start["river"] + 0.4 + r.random() * (d - 1), 0.06 * np.sin(2 * np.pi * (f * c + f * 4 * c * c)) * np.exp(-c * 45))
        x = np.arange(int(8 * sr)) / sr
        add(on("river", "K501") - 1.0, 0.16 * band(8, 760, 0.06)[:len(x)] * np.sin(np.pi * x / 8) ** 1.5)
        bell(on("river", "K505") - 0.4, 0.11, 82)
    # 地蔵：澄んだ鈴
    if "jizo" in start:
        for t, f in ((on("jizo", "K601") - 1.6, 1046), (on("jizo", "K602") - 1.0, 1318), (on("jizo", "K603") - 1.6, 1046)):
            x = np.arange(int(4 * sr)) / sr
            add(t, 0.045 * sum(k * np.sin(2 * np.pi * f * m * x) * np.exp(-x * d) for m, k, d in ((1, 1, 1.1), (2.76, .5, 2), (5.4, .25, 3.4))))
        drum(on("jizo", "K604") - 0.9, 0.35)
    if "end" in start:
        a[int(start["end"] * sr):] *= 0.7
        bell(start["end"] + 0.3, 0.13)
    # 語り：少し遠くから聞こえるように、短く暗い残響を足す。声の間は、ほかの音を下げる
    v = np.zeros(n)
    for k in names:
        for w in SCENES[k].words:
            if len(w) > 7:
                x, i = voice(w[7]), int((start[k] + w[0] + 0.3) * sr)
                v[i:i + len(x)] += x[:n - i]
    x = np.arange(int(1.1 * sr)) / sr
    room = cv2.GaussianBlur(r.standard_normal(len(x)).reshape(-1, 1), (1, 31), 5).ravel() * np.exp(-x * 5.5) * np.minimum(x / 0.02, 1)
    size = 1 << (n + len(x)).bit_length()
    echo = np.fft.irfft(np.fft.rfft(v, size) * np.fft.rfft(room / np.sqrt((room ** 2).sum()), size), size)[:n]
    q = np.convolve(np.abs(v[::441]), np.ones(45) / 45, "same")  # 10ミリ秒きざみの声の大きさ
    duck = np.interp(np.arange(n), np.arange(len(q)) * 441, np.clip(q / 0.03, 0, 1))
    a = a * (1 - 0.5 * duck) + v + 0.22 * echo
    if "end" in start:  # 最後の2秒は無音
        q = start["end"] + End.QUIET - 0.5
        a *= np.clip(1 - (T - q) / 0.5, 0, 1)
    a *= np.minimum(1, (total - T) / 1.2) * np.minimum(1, T / 0.3)
    a = np.tanh(a * 2.15) * 0.79  # 上限をおさえ、圧縮後も割れないようにする
    if notes:  # 遠い風と、ページごとの小さな鐘だけ
        x = np.arange(round(Notes.dur * sr)) / sr
        b = 0.05 * band(Notes.dur, 190, 0.8)[:len(x)] * (1 + 0.5 * np.sin(x * 0.7))
        s = 0.0
        for d, *_ in Notes.PAGES:
            y = np.maximum(x - s - 0.3, 0)
            b += 0.07 * sum(k * np.sin(2 * np.pi * 98 * m * y) * np.exp(-y * c) for m, k, c in ((1, 1, .45), (2.01, .55, .7), (2.74, .4, 1.0), (4.1, .22, 1.6))) * np.minimum(y / .004, 1)
            s += d
        a = np.concatenate([a, np.tanh(b * 2.15) * 0.79 * np.minimum(1, x / 1.5) * np.minimum(1, (Notes.dur - x) / 2.5)])
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


def render(name, i0, i1):
    s = SCENES[name]()
    p = subprocess.Popen([str(FFMPEG), "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-threads", "1", "-pix_fmt", "yuv420p", str(OUT / f"{name}_{i0:05d}.mp4")], stdin=subprocess.PIPE)
    for i in range(i0, i1):
        p.stdin.write(cv2.imencode(".jpg", s.frame(i / FPS), [cv2.IMWRITE_JPEG_QUALITY, 97])[1].tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit(f"{name}: ffmpeg {p.returncode}")


def concat(files, dst, extra=(), video=("-c:v", "copy")):
    lst = OUT / f"_{dst}.txt"
    lst.write_text("".join(f"file '{f}'\n" for f in files), encoding="utf8")
    subprocess.run([str(FFMPEG), "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), *extra, *video, "-movflags", "+faststart", str(OUT / f"{dst}.mp4")], check=True)
    lst.unlink()


def scenes(names, step=75):
    """場面を2.5秒ずつに分けて、同時に JOBS 個まで書き出す"""
    jobs = [(k, i, min(i + step, round(SCENES[k].dur * FPS))) for k in names for i in range(0, round(SCENES[k].dur * FPS), step)]
    with ThreadPoolExecutor(JOBS) as ex:
        bad = [c for c in ex.map(lambda j: subprocess.run([sys.executable, __file__, "part", *map(str, j)]).returncode, jobs) if c]
    if bad:
        raise SystemExit("書き出しに失敗した場面がある")
    for k in names:
        parts = [f"{k}_{i:05d}.mp4" for n, i, _ in jobs if n == k]
        concat(parts, k)
        for f in parts:
            (OUT / f).unlink()
        print(k, "done", flush=True)


def join(name, names):
    wav = OUT / f"_{name}.wav"
    sound(wav, names)
    concat([f"{k}.mp4" for k in names], name, ("-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "256k"),
           # 場面の動画は色が全範囲（yuvj420p）なので、どの機器でも同じ色になる標準の形（bt709）へ直す
           ("-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-c:v", "libx264", "-crf", "18", "-preset", "fast"))
    wav.unlink()


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    mode, arg, rest = sys.argv[1], sys.argv[2], sys.argv[3:]
    cv2.setNumThreads(2 if mode != "part" else 1)
    if mode == "still":
        s = SCENES[arg]()
        for t in rest[0].split(","):
            cv2.imencode(".jpg", s.frame(float(t)), [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tofile(OUT / f"{arg}_{t}.jpg")
    elif mode == "part":
        render(arg, int(rest[0]), int(rest[1]))
    elif mode == "scene":
        scenes([arg])
    elif mode == "join":
        join(arg, rest or list(SCENES))
    else:
        scenes(rest or list(SCENES))
        join(arg, rest or list(SCENES))
