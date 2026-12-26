"""「地獄の一日 函量所」。動かし方・字・書き出しは1作目（jigoku_ugokue.py）のものを使う

  python scripts/jigoku_masu.py still <場面> 1.0,4.5   → out/jigoku_masu/<場面>_<秒>.jpg
  python scripts/jigoku_masu.py scene <場面> [場面…]  → 音なしの mp4
  python scripts/jigoku_masu.py full <名前> [場面…]    → 場面を書き出し、音と声をつける
  python scripts/jigoku_masu.py join <名前> [場面…]    → 書き出し済みの場面に音をつけてつなぐだけ

声は jigoku_masu_koe.py で先に作る。
絵は ColBase の「地獄草紙（模本）」東京国立博物館 A-1546。鬼の目は、もとの絵では三つ。四つめはこの作品でつけたもの。
"""
import os

os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")  # numpy を読む前に。1本あたり500MBへる（絵は変わらない）
import math
import sys
import wave

import cv2
import numpy as np

import jigoku_ugokue as J
from jigoku_ugokue import D, F32, H, W, Pic, Scene, camera, hx, hy, noise, shoot, sin, ss, talk, tile, up

J.__file__ = __file__  # 同時書き出しが、このファイルを呼ぶようにする
J.OUT = J.ROOT / "out/jigoku_masu"
J.VOICE = J.ROOT / "voice/地獄の一日 函量所"
J.DRIPS = {"火のます": ("火の", 5)}  # 「火」がたれると「氷」に見える
J.JOBS = 6  # これより増やすと、PCのメモリが足りなくなる
MOHON = "tnm_A-1546/A-1546_E01058%d.jpg"
S = 2.5  # 鬼の顔が小さいので、函量所の絵だけ広げて使う
X0, X1, Y1 = 1190, 2164, 1056  # 函量所の絵の範囲（元画像のピクセル）


def loud(k):
    """声の大きさ（0〜1）を、100分の1秒ごとに"""
    e = np.abs(J.voice(k))
    e = np.convolve(e[:len(e) // 441 * 441].reshape(-1, 441).mean(1), np.ones(7) / 7, "same")
    return e / e.max()


def phrases(k, gap=14):
    """声の、「、」や「。」で切れたあとに始まる秒の一覧"""
    q, out, quiet = loud(k) > 0.04, [], 99
    for i, on in enumerate(q):
        if on and quiet >= gap:
            out.append(i / 100)
        quiet = 0 if on else quiet + 1
    return out


def see(p, a, cam, border=cv2.BORDER_CONSTANT):
    """絵の上の地図（D分の1の大きさ）を、いまの画面の形で取り出す"""
    x, y, w = cam
    z = w / W / D
    return cv2.remap(a, (hx - W / 2) * z + x / D, (hy - H / 2) * z + y / D, cv2.INTER_LINEAR, borderMode=border)


def ball(g, x, y, r, lx, ly, size, lit, iris=1.0):
    """白目とひとみ。立体に見せず、もとの絵と同じ、平らな絵の具と墨にする"""
    d = np.sqrt((x - lx * r) ** 2 + (y - ly * r) ** 2) + 0.7 * g  # ふちが、筆のように少しゆれる
    pr = r * 0.44 * size
    a, core = np.clip((pr - d) / 2.2 + 0.5, 0, 1)[..., None], np.clip((pr * 0.70 - d) / 3.0 + 0.5, 0, 1)[..., None]
    e = np.clip(np.sqrt(x ** 2 + y ** 2) / r, 0, 1.2)
    white = np.array([0.37, 0.55, 0.68], F32) * (lit * (1 + 0.10 * g) * (0.96 + 0.05 * y / r))[..., None]
    white = white * (1 - np.array([0.42, 0.40, 0.16], F32) * (np.clip(e - 0.55, 0, 1) ** 1.3 * 1.5)[..., None])  # ふちの赤み
    return white * (1 - a) + (np.array([0.10, 0.115, 0.13], F32) * iris * (1 - core) + 0.012 * core) * a


def slit(im, g, x, y, R, o, lx, ly, size, lit, corner=1.0, iris=1.0):
    """何もない所が横に裂けて、まるい目がひらく。im に直接描く。R：目の半径、o：ひらき 0〜1"""
    u = R / 9
    rx, ry = 9.2 * u, 9.0 * u * o
    lid = np.sqrt(np.clip(1 - (x / rx) ** 2, 0, 1))
    edge = ry * lid + 0.8 * u * corner * np.clip(1.15 - np.abs(x) / rx, 0, 1) * min(1, o * 8) - np.abs(y)
    rim = np.exp(-(edge / (1.0 * u)) ** 2) * np.clip((rx * 1.08 - np.abs(x)) / (2 * u), 0, 1)
    halo = np.exp(-np.clip(-edge, 0, None) / (2.6 * u)) * np.clip((rx * 1.5 - np.abs(x)) / (5 * u), 0, 1)
    im *= (1 - 0.5 * min(1, o * 4) * halo)[..., None]
    inside = np.clip(edge / 1.5, 0, 1)[..., None]
    im[:] = im * (1 - inside) + ball(g, x, y, 8.6 * u, lx, ly, size, lit, iris) * ss(0.12, 0.45, o) * inside  # 裂けたばかりの中は、まっ暗
    rim = (rim * min(1, o * 6) * 0.97)[..., None]
    im[:] = im * (1 - rim) + np.array([0.015, 0.02, 0.09], F32) * rim


class Hakaru(Pic):
    """函量所の絵。座標は元画像のピクセルで書き、中で S 倍に直す"""
    # 目：(ふちの形, ひとみの中心, 目の半径)
    EYES = [([(1829.5, 293), (1831, 287.5), (1835, 284.5), (1840, 284.5), (1844, 288), (1845, 293), (1843.5, 298), (1839.5, 301), (1834.5, 301), (1831, 298)], (1837.5, 293), 7.6),
            ([(1861, 315.5), (1862.5, 312), (1868, 308.8), (1874.5, 308.2), (1877.5, 310.5), (1877.8, 314.5), (1874.5, 318.2), (1868, 319.8), (1862.5, 318.5)], (1869.5, 314), 6.2),
            ([(1819, 327.5), (1822.5, 322), (1828.5, 320.5), (1832.3, 324), (1830.8, 328.5), (1826, 331.2), (1820.5, 330.5)], (1825.5, 326), 5.4)]
    NEW = (1869, 277.5)  # 四つめの目

    def __init__(self):
        super().__init__(MOHON % 42, 1.55, 1.6, [0.60, 0.84, 1.04])
        raw = self.raw[0:Y1, X0:X1]
        self.raw = np.clip(cv2.resize(raw, None, fx=S, fy=S, interpolation=cv2.INTER_CUBIC), 0, 255)
        self.h, self.w = self.raw.shape[:2]
        self.bounds = (2 * S, 12 * S, (2160 - X0) * S, 1050 * S)
        self.gy, self.gx = np.mgrid[0:self.h // D, 0:self.w // D].astype(F32) * D

    def P(self, pts, soft):
        return self.poly([((x - X0) * S, y * S) for x, y in pts], soft * S)

    def turn(self, part, cx, cy, deg):
        self.rot(part, (cx - X0) * S, cy * S, deg)

    def shift(self, part, x, y):
        self.move(part, x * S, y * S)

    def ready(self):
        """色を整え、もとの三つの目を、ひとみが動かせるように描き直す"""
        self.finish()
        n = np.random.default_rng(4).standard_normal((self.h, self.w)).astype(F32)
        n = cv2.GaussianBlur(n, (0, 0), 1.6)
        self.grain = n / n.std() * 0.7
        self.sight = []
        for pts, c, r in self.EYES:
            q = (np.array(pts) - [X0, 0]) * S
            x0, y0 = q.min(0).astype(int) - 5
            x1, y1 = q.max(0).astype(int) + 6
            m = np.zeros((y1 - y0, x1 - x0), np.uint8)
            cv2.fillPoly(m, [np.round((q - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
            m = cv2.GaussianBlur(m.astype(F32) / 255, (0, 0), 1.3)
            yy, xx = np.mgrid[y0:y1, x0:x1].astype(F32)
            self.sight.append(((slice(y0, y1), slice(x0, x1)), m, xx - (c[0] - X0) * S, yy - c[1] * S, r * S))
        R = int(15 * S)
        cx, cy = round((self.NEW[0] - X0) * S), round(self.NEW[1] * S)
        yy, xx = np.mgrid[-R:R, -R:R].astype(F32)
        self.new = ((slice(cy - R, cy + R), slice(cx - R, cx + R)), xx, yy)
        self.stare([(-0.45, 0.35, 1), (-0.45, -0.2, 1), (0, -0.2, 1)])
        self.soft = cv2.GaussianBlur(self.tex, (0, 0), 0.9)
        self.raw = None

    def stare(self, gazes, fourth=None):
        """gazes：三つの目の (左右, 上下, 明るさ)。fourth：(ひらき 0〜1, 左右, 上下, ひとみの大きさ, 明るさ)"""
        for (box, m, x, y, r), (lx, ly, lit) in zip(self.sight, gazes):
            k = m[..., None]
            self.tex[box] = self.base[box] * (1 - k) + ball(self.grain[box], x, y, r, lx, ly, 1.0, lit) * k
        box, x, y = self.new
        im = self.base[box].copy()
        if fourth and fourth[0] > 0:
            o, lx, ly, size, lit = fourth
            slit(im, self.grain[box], x, y, 9 * S, o, lx, ly, size, lit)
        self.tex[box] = im


class Hi(Scene):
    """火をはかる人たち。鬼の目は三つ、人も三人。音が消えて、四つめの目があく"""
    words, A, dur = talk("火のます", "r", [
        ("M401", ["燃える炭を、", "ますで、", "はかる人たちが、", "いました。"], "r", 0.6), ("M402", ["ますを、", "ごまかした", "人たちです。"], "r", 0.2), ("M403", ["いつまでも、", "はかりつづけます。"], "l", 0.3),
        ("M404", ["鬼の目は、三つ。", "はかる人も、三人。"], "l", 0.9), ("M405", ["ひとりに、", "ひとつずつ、", "見はっている", "のです。"], "l", 0.5), ("M406", ["六太を見る目は、", "ありません。"], "l", 0.7),
        ("M407", ["目が、ひとつ、", "ふえました。"], "l", 2.6), ("M408", ["「ますに、", "指を、", "入れてみよ」"], "l", 1.5)], tail=2.2)
    FACE = A["M404"] - 0.7        # 鬼の顔へ切りかわる
    MEN = A["M404"] + 3.0         # 「はかる人も」で、三人へ切りかわる
    BACK = A["M405"] - 0.4        # 顔へもどる
    SNAP = [A["M405"] + 0.5, A["M405"] + 1.5, A["M405"] + 2.5]  # 三つのひとみが、順に、ひとりずつへ向く
    HUSH = A["M406"] + 1.7        # 音が消えはじめ、何もかも止まる
    OPEN = A["M407"] - 1.1        # 四つめがあく
    ALL = A["M408"] - 0.55        # 三つの目も、いっせいにこちらを向く

    def __init__(self):
        super().__init__()
        p = self.p = Hakaru()
        red = p.red(48, 92, 11, 12)
        p.ready()
        P = p.P
        fire = p.full(P([(1343, 733), (1555, 690), (1555, 575), (1630, 535), (1772, 545), (1750, 630), (1810, 722), (1790, 785), (1905, 805), (1980, 900), (2010, 1030), (1710, 1050), (1320, 1045)], 6))
        self.fire = red * fire
        self.flow = (self.fire * -3 * S, self.fire * -20 * S, 1.1)
        self.head = P([(1800, 325), (1812, 253), (1863, 218), (1935, 222), (1978, 262), (1955, 335), (1935, 405), (1865, 412), (1822, 378)], 9)
        self.jaw = P([(1846, 384), (1880, 380), (1912, 362), (1925, 385), (1912, 412), (1870, 424), (1850, 408)], 5)
        self.beard = P([(1780, 430), (1836, 420), (1846, 470), (1830, 540), (1790, 540)], 9)
        self.hair = P([(1945, 455), (1980, 455), (1978, 565), (1950, 560)], 6)
        self.back = P([(1975, 270), (2120, 280), (2150, 420), (2140, 560), (1990, 540), (1960, 420)], 26)
        self.fingers = [P([(1752, 640), (1815, 632), (1815, 668), (1752, 672)], 6), P([(2030, 700), (2120, 690), (2120, 725), (2030, 728)], 6)]
        self.man1 = P([(1398, 612), (1480, 606), (1496, 690), (1455, 714), (1402, 700)], 9)   # 手前の男の頭
        self.man2 = P([(1445, 484), (1530, 490), (1550, 575), (1520, 605), (1465, 592)], 9)   # うしろの男の頭
        self.box1 = P([(1350, 800), (1420, 790), (1510, 815), (1500, 920), (1380, 924), (1345, 870)], 12)
        self.scoop1 = P([(1390, 815), (1455, 822), (1450, 862), (1390, 860)], 7)
        self.arm2 = P([(1545, 700), (1605, 740), (1628, 830), (1595, 845), (1550, 790)], 11)
        self.box2 = P([(1480, 630), (1585, 630), (1590, 710), (1500, 715)], 10)
        self.woman = P([(1836, 695), (1930, 692), (1958, 750), (1925, 800), (1845, 795)], 10)
        self.armw = P([(1835, 855), (1945, 850), (1960, 905), (1900, 925), (1835, 900)], 9)
        self.boxw = P([(1775, 900), (1870, 890), (1880, 1000), (1800, 1005)], 12)
        self.talk = loud("M408")

    def paint(self, t):
        p, A = self.p, self.A
        still = ss(self.HUSH, self.HUSH + 0.7, t)          # 0：動いている、1：止まっている
        run = 1 - still
        T0 = min(t, self.HUSH + 0.7)
        # ひとみ。まず絵のまま左下を見る → ひとりずつへ → 四つめがあいて、最後に全部こちらへ
        aim = [(-0.58, 0.46), (-0.05, 0.62), (-0.62, 0.30)]
        rest = [(-0.45, 0.35), (-0.45, -0.20), (0.0, -0.20)]
        every = ss(self.ALL, self.ALL + 0.07, t)
        dark = ss(self.HUSH, self.HUSH + 1.6, t)  # 音が消えると顔は闇に沈み、目だけが明るく残る
        g = []
        for i in range(3):
            a = ss(self.SNAP[i], self.SNAP[i] + 0.08, t)
            q = [rest[i][j] + (aim[i][j] - rest[i][j]) * a for j in (0, 1)]
            count = math.exp(-((t - A["M404"] - 0.75 - i * 0.55) / 0.2) ** 2)  # 「三つ」で、数えるようにひとつずつ光る
            g.append((q[0] * (1 - every) + 0.10 * every, q[1] * (1 - every) + 0.05 * every, 1 + 0.45 * count + 0.45 * dark))
        o = 0.13 * ss(self.OPEN - 0.75, self.OPEN - 0.25, t) + 0.87 * ss(self.OPEN, self.OPEN + 0.13, t)
        turn = ss(self.OPEN + 0.85, self.OPEN + 0.95, t)   # あいた目は、はじめ上を向き、すっとこちらを見る
        p.stare(g, (o, 0.08 * turn - 0.25 * (1 - turn), 0.04 * turn - 0.55 * (1 - turn), 1.05 - 0.25 * turn, 1.6))
        p.begin()
        fx = 3.4 * np.sin(p.gy / (13 * S) + T0 * 7) + 1.5 * np.sin(p.gy / (6 * S) + T0 * 12 + p.gx / (30 * S))
        p.dx += self.fire * fx * S
        w1, w2, w3 = sin(T0 * 1.9), sin(T0 * 1.6 + 1.3), sin(T0 * 1.75 + 2.4)
        p.turn(self.man1, 1440, 705, 3.2 * w1 * run)
        p.turn(self.man2, 1490, 600, 3.0 * w2 * run)
        p.turn(self.box1, 1350, 830, 2.6 * w1 * run)       # ますを持ちあげては、かたむける
        p.shift(self.box1, 0, -4 * max(0, w1) * run)
        p.shift(self.scoop1, 5 * sin(T0 * 3.8) * run, 2 * sin(T0 * 3.8 + 1) * run)
        p.turn(self.arm2, 1555, 705, (7 * w2 - 2) * run)   # 火の中へ手を入れては、もどす
        p.turn(self.box2, 1490, 700, 1.6 * w2 * run)
        p.turn(self.woman, 1935, 790, 3.0 * w3 * run)
        p.shift(self.armw, 6 * sin(T0 * 3.5) * run, 3 * sin(T0 * 3.5 + 1.2) * run)
        p.shift(self.boxw, 2.5 * sin(T0 * 3.5 + 0.8) * run, 0)
        breath = sin(T0 * 1.3)
        p.shift(self.back, 0, -3.2 * breath * run)
        p.turn(self.head, 1950, 345, 1.6 * sin(T0 * 0.9) * run - 2.0 * every)
        p.shift(self.beard, 3 * sin(t * 1.1), 0)
        p.shift(self.hair, 2.5 * sin(t * 1.3 + 1), 0)
        for i, m in enumerate(self.fingers):
            p.shift(m, 0, -3 * max(0, sin(T0 * 4.2 + i * 2)) * run)
        i = int((t - A["M408"]) * 100)
        jaw = self.talk[i] if 0 <= i < len(self.talk) else 0
        p.shift(self.jaw, -1.2 * jaw, 6.5 * jaw)
        # カメラ。場面の中で4回、切りかわる
        if t < self.FACE:
            keys = [(0, 1440, 850, 430), (3.6, 1455, 840, 470), (A["M401"] + 2.2, 1676, 746, 950), (A["M402"] - 0.4, 1676, 746, 930), (A["M402"] + 2.2, 1580, 700, 740), (A["M403"] - 0.5, 1572, 696, 710), (A["M403"] + 1.8, 1850, 850, 580), (self.FACE, 1862, 855, 540)]
        elif self.MEN <= t < self.BACK:
            keys = [(self.MEN, 1676, 746, 950), (self.BACK, 1676, 742, 900)]
        else:
            keys = [(self.FACE, 1822, 322, 470), (self.MEN, 1824, 320, 440), (self.BACK, 1816, 330, 450), (self.HUSH, 1818, 325, 420), (self.OPEN - 0.2, 1826, 312, 370), (self.OPEN + 0.9, 1828, 310, 360), (self.ALL, 1826, 316, 350), (self.ALL + 0.3, 1832, 318, 318), (self.dur, 1834, 322, 290)]
        x, y, w = camera(keys, t)
        face = t >= self.FACE and not self.MEN <= t < self.BACK
        dim = 1 - 0.37 * dark
        flick = 1.0 + 0.35 * sin(T0 * 9) * sin(T0 * 5.3)
        out = 1 - 0.75 * ss(self.dur - 1.5, self.dur - 0.2, t)
        return shoot(p, T0 if still >= 1 else t, ((x - X0) * S, y * S, w * S), flow=self.flow, smoke=0.38 if face else 0.42, heat=0.07 + 0.05 * run, sparks=int(20 * run),
                     glow=(self.fire, [0.05, 0.25, 0.6], 0.55 * flick), gain=(1.08 if face else 1.12) * dim * out, unit=S)


RED = np.array([0.03, 0.03, 0.62], F32)


class Title(Scene):
    """闇の中の鬼。「三つ」で、目がひとつずつ光る"""
    M2 = 2.8 + 0.3 + len(J.voice("M001")) / 44100 + 1.7
    dur = round(M2 + 0.3 + len(J.voice("M002")) / 44100 + 2.2, 1)
    words = [(0.7, dur - 0.2, ["地獄の一日"], 165, -40, 20, True), (2.8, M2 - 0.3, ["この絵の鬼には、", "目が、三つ、", "あります。"], 60, -390, 200, False, "M001"),
             (M2, dur - 0.9, ["よく、", "かぞえておいて", "ください。"], 60, -390, 200, False, "M002")]

    def __init__(self):
        super().__init__()
        p = self.p = Hakaru()
        p.ready()
        self.at = [2.8 + 0.3 + 3.42 + i * 0.6 for i in range(3)]
        self.spots = [np.exp(-(((p.gx - (c[0] - X0) * S) / (r * 1.5 * S)) ** 2 + ((p.gy - c[1] * S) / (r * 1.35 * S)) ** 2) ** 2) for _, c, r in p.EYES]
        self.head = p.P([(1800, 325), (1812, 253), (1863, 218), (1935, 222), (1978, 262), (1955, 335), (1935, 405), (1865, 412), (1822, 378)], 9)

    def paint(self, t):
        p = self.p
        on = [ss(a, a + 0.12, t) for a in self.at]
        again = [math.exp(-((t - self.M2 - 1.9 - i * 0.5) / 0.22) ** 2) for i in range(3)]  # 「かぞえておいて」で、もう一度
        p.stare([(-0.45, 0.35, 1 + 1.0 * on[0] + again[0]), (-0.45, -0.2, 1 + 1.0 * on[1] + again[1]), (0.0, -0.2, 1 + 1.0 * on[2] + again[2])])
        p.begin()
        p.turn(self.head, 1950, 345, 1.2 * sin(t * 0.8))
        x, y, w = camera([(0, 1690, 340, 620), (self.dur, 1716, 330, 540)], t)
        cam = ((x - X0) * S, y * S, w * S)
        im = shoot(p, t, cam, smoke=0.5, heat=0.04, sparks=12, gain=1.0, unit=S)
        lit = 0.30 + 0.06 * sin(t * 2.2) + sum(o * see(p, m, cam) for o, m in zip(on, self.spots))
        return cv2.multiply(im, cv2.merge([up(np.clip(lit, 0, 1).astype(F32))] * 3))


class Rokuta(Scene):
    """函量所の文章の字の上を進む。「斗升（ます）」の字が血の色になり、米つぶのように、くずれて減る"""
    words, A, dur = talk(None, "l", [
        ("M101", ["米屋に、", "六太という子が、", "いました。"], "l"), ("M102", ["米をはかるとき、", "ますの中に、", "指を、", "入れる子でした。"], "l", 0.5), ("M103", ["指のぶんだけ、", "米は、", "すくなくなります。"], "l", 0.5),
        ("M104", ["だれも、", "見ていない、と、", "おもっていました。"], "l", 0.9)], start=1.0, tail=2.0)
    BOX = (780, 200, 875, 398)  # 「斗升」のある所

    def __init__(self):
        super().__init__()
        p = self.p = Pic(MOHON % 42, 2.0, 1.1, [0.62, 0.84, 0.98], (4, 12, 1186, 1050))
        p.finish()
        lum = p.raw.mean(2)
        x0, y0, x1, y1 = self.BOX
        self.box = (slice(y0, y1), slice(x0, x1))
        ink = np.clip((np.median(lum[:, :1180]) - 28 - lum) / 70, 0, 1)
        self.word = cv2.GaussianBlur(ink[self.box], (0, 0), 0.7)
        self.halo = cv2.GaussianBlur(np.pad(self.word, 0), (0, 0), 6)
        bare = (1 - np.clip(cv2.dilate(ink, np.ones((7, 7))) * 4, 0, 1))[..., None]
        self.paper = (cv2.GaussianBlur(p.base * bare, (0, 0), 14) / (cv2.GaussianBlur(bare, (0, 0), 14)[..., None] + 1e-4))[self.box]  # 字の下の紙。まわりの、字のない所の色
        n = cv2.resize(noise(512, 3, 31), (512, 512))[:y1 - y0, :x1 - x0]
        yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0].astype(F32)
        self.order = np.clip(yy / (y1 - y0) * 0.75 + 0.42 * n + 0.12, 0, 1.2)     # 上からくずれていく順番
        self.rise = yy / (y1 - y0)
        r = np.random.default_rng(6)
        ys, xs = np.where(self.word > 0.6)
        i = r.choice(len(xs), 700)
        self.grain = [(xs[k] + x0 + r.random(), ys[k] + y0 + r.random(), self.order[ys[k], xs[k]], r.random(), r.random()) for k in i]
        self.side = (1 - 0.80 * (1 - np.clip((J.ox[:1] - 430) / 260, 0, 1) ** 1.5))[..., None]
        self.T1, self.T2 = self.A["M102"] + 3.8, self.A["M103"] + 1.7  # 「指を」で赤くなり、「米は」でくずれだす

    def fall(self, t):
        return 0.62 * ss(self.T2, self.T2 + 3.6, t)  # 6割ほど、くずれる

    def paint(self, t):
        p, A = self.p, self.A
        red = ss(self.T1 - 0.2, self.T1 + 2.0, t) * 1.3
        gone = np.clip((self.fall(t) - self.order) * 14, 0, 1)
        q = np.clip((red - self.rise) * 6, 0, 1)
        base = p.base[self.box]
        a = (np.clip(self.word * 1.3, 0, 1) * q)[..., None]
        h = np.clip(self.halo * 0.8 * q, 0, 0.55)[..., None]
        im = (base * (1 - h) + RED * 0.45 * h) * (1 - a) + RED * 1.1 * a
        k = (np.clip(cv2.dilate(self.word, np.ones((3, 3))) * 1.6, 0, 1) * gone)[..., None]
        im = im * (1 - k) + (self.paper * (1 - 0.35 * h) + RED * 0.10 * h) * k
        p.tex = p.base.copy()
        p.tex[self.box] = im
        p.soft = p.tex
        p.begin()
        x, y, w = camera([(0, 764, 480, 804), (A["M102"] - 0.3, 780, 380, 720), (A["M102"] + 3.4, 742, 312, 520), (A["M103"], 744, 315, 480), (A["M103"] + 4.5, 752, 330, 430), (A["M104"], 752, 340, 430), (self.dur, 690, 450, 800)], t)
        im = shoot(p, t, (x, y, w), smoke=0.5, heat=0.03, sparks=6, gain=0.80 * (1 - 0.45 * ss(A["M104"], self.dur - 1, t)))
        im = im * self.side
        sp = np.zeros((H, W), F32)
        for gx, gy, order, v, c in self.grain:  # くずれた字が、米つぶのように、こぼれ落ちる
            on = self.T2 + 3.6 * order / 0.62 * 0.85 + v * 0.5
            u = t - on
            if u < 0 or u > 1.6 or order > 0.62:
                continue
            X, Y = (gx - x) * W / w + W / 2 + (c - 0.5) * 90 * u, (gy - y) * W / w + H / 2 + 60 * u + 620 * u * u
            if 0 < X < W and 0 < Y < H:
                cv2.ellipse(sp, (int(X), int(Y)), (6, 3), 60 + 60 * c + 200 * u * (v - 0.5), 0, 360, (float((1 - ss(1.0, 1.6, u)) * (0.6 + 0.4 * v)),), -1, cv2.LINE_AA)
        sp = cv2.GaussianBlur(sp, (0, 0), 0.8)[..., None]
        return (im * (1 - sp) + np.array([0.05, 0.05, 0.60], F32) * sp).astype(F32)


class Kemono(Scene):
    """文章の紙から、絵の中へすべりこむ。火をふくけものと、にげる人"""
    words, A, dur = talk("けもの", "r", [
        ("M201", ["その夜、六太は、", "巻物の中に、", "いました。"], "l", -1.6), ("M202", ["けものが、", "火をふいて、", "人を、", "おっています。"], "l", 0.6), ("M203", ["けものは、", "六太を、", "見ませんでした。"], "l", 0.7)], tail=2.2)

    def __init__(self):
        super().__init__()
        p = self.p = Pic(MOHON % 47, 2.5, 1.5, [0.60, 0.80, 0.98], (572, 28, 2836, 1084))
        red = p.red(45, 85, 5, 6)
        p.finish()
        P = p.poly
        self.fire = red * p.full(P([(1160, 515), (1240, 555), (1325, 595), (1350, 555), (1475, 545), (1505, 600), (1432, 648), (1412, 690), (1475, 718), (1462, 748), (1400, 738), (1505, 790), (1520, 822), (1440, 820), (1335, 775), (1325, 732), (1215, 705), (1215, 600)], 5))
        self.flow = (self.fire * -34, self.fire * -4, 0.7)
        self.wolf = P([(1400, 628), (1530, 628), (1600, 735), (1650, 640), (1650, 545), (1712, 540), (1712, 880), (1600, 895), (1500, 890), (1475, 945), (1450, 935), (1475, 865), (1415, 870), (1415, 830), (1495, 800), (1500, 750)], 14)
        self.whead = P([(1408, 636), (1470, 628), (1530, 648), (1556, 730), (1505, 748), (1470, 735), (1435, 695)], 11)
        self.jaw = P([(1425, 732), (1470, 722), (1500, 738), (1488, 762), (1435, 762)], 7)
        self.tail = P([(1645, 560), (1705, 545), (1706, 640), (1662, 612)], 9)
        self.paws = [P([(1420, 825), (1500, 812), (1500, 850), (1420, 868)], 8), P([(1460, 870), (1505, 860), (1500, 935), (1460, 940)], 8)]
        self.run = P([(985, 425), (1100, 385), (1250, 380), (1255, 470), (1235, 540), (1235, 620), (1290, 680), (1290, 730), (1180, 725), (1110, 745), (1035, 735), (1070, 600), (1060, 520)], 14)
        self.arms = [(P([(992, 436), (1050, 440), (1112, 500), (1092, 530), (1040, 490), (992, 480)], 8), 1115, 520), (P([(1060, 398), (1158, 395), (1158, 424), (1112, 432), (1120, 470), (1085, 482), (1060, 450)], 8), 1112, 482)]
        self.legs = [(P([(1040, 650), (1112, 625), (1115, 740), (1040, 730)], 10), 1120, 610), (P([(1200, 655), (1285, 650), (1292, 728), (1200, 725)], 9), 1195, 670)]
        self.hair = P([(1170, 482), (1232, 512), (1222, 536), (1182, 522)], 8)
        self.beasts = [(P([(1160, 385), (1246, 385), (1246, 466), (1168, 456)], 8), 1165, 440), (P([(1072, 545), (1132, 545), (1132, 612), (1072, 612)], 8), 1130, 600)]
        self.breath = p.full(P([(1455, 700), (1400, 660), (1270, 560), (1180, 500), (1140, 590), (1230, 690), (1330, 745), (1450, 745)], 24))
        self.eye = np.exp(-(((p.gx - 1480) / 7) ** 2 + ((p.gy - 671) / 4.5) ** 2))
        self.body = np.maximum(p.full(self.run), p.full(self.whead))

    def paint(self, t):
        p, A = self.p, self.A
        p.begin()
        gx, gy = p.gx, p.gy
        p.dy += self.fire * (7 * np.sin(gx / 22 + t * 9) + 3 * np.sin(gx / 10 + t * 14))
        leap = sin(t * 2.7)
        p.move(self.wolf, -9 * leap, 6 * abs(sin(t * 2.7 + 0.6)))
        p.rot(self.whead, 1545, 735, 4 * sin(t * 2.7 + 0.9))
        p.move(self.jaw, 0, 5 + 5 * sin(t * 5.4))
        p.rot(self.tail, 1700, 645, 9 * sin(t * 3.6))
        p.move(self.paws[0], -7 * sin(t * 2.7 + 0.4), 0), p.move(self.paws[1], 7 * sin(t * 2.7), 0)
        p.move(self.run, 7 * sin(t * 2.7 + 2.2), 6 * sin(t * 5.4))
        for i, (m, cx, cy) in enumerate(self.arms):
            p.rot(m, cx, cy, 9 * sin(t * 4.6 + i * 2.4))
        for i, (m, cx, cy) in enumerate(self.legs):
            p.rot(m, cx, cy, (9, -9)[i] * sin(t * 5.4))
        p.move(self.hair, 0, 5 * np.sin(gx / 14 - t * 6))
        for i, (m, cx, cy) in enumerate(self.beasts):
            p.rot(m, cx, cy, 7 * sin(t * 6.3 + i * 2))
        cam = camera([(0, 2240, 540, 1100), (1.0, 2200, 540, 1100), (4.6, 1190, 560, 1130), (A["M202"] - 0.5, 1180, 570, 1040), (A["M202"] + 1.6, 1440, 680, 560), (A["M202"] + 2.9, 1430, 680, 540), (A["M202"] + 4.6, 1165, 465, 500),
                      (A["M203"] - 0.8, 1160, 462, 470), (A["M203"] + 1.4, 1430, 690, 400), (self.dur, 1440, 678, 290)], t)
        go = ss(3.0, 4.6, t)
        flick = 1 + 0.3 * sin(t * 9) * sin(t * 5.3)
        im = shoot(p, t, cam, flow=self.flow, smoke=0.42, heat=0.02 + 0.04 * go, sparks=int(6 + 16 * go), glow=(self.fire + 0.25 * self.breath + 1.1 * self.eye * ss(A["M203"], A["M203"] + 1.2, t), [0.05, 0.25, 0.7], 1.9 * flick), gain=0.86 - 0.24 * go)
        head = 1 - ss(4.2, 5.0, t)  # 見出しが、巻物の字と重ならないようにする
        if head:
            im = im * (1 - 0.85 * head * np.clip((J.ox[:1] - 1480) / 240, 0, 1))[..., None]
        im = im.astype(F32)
        x, y, w = cam
        z = w / W
        px, py = (hx - W / 2) * z + x, (hy - H / 2) * z + y
        blow = go * (0.62 + 0.38 * sin(t * 2.7 + 0.6))
        qy = py + 30 * tile(J.N1, px * 0.8, py * 0.7 + t * 150)
        lick = 0.9 * tile(J.N1, px * 0.62 + t * 480, qy * 2.3) + 0.8 * tile(J.N2, px * 0.55 + t * 640, qy * 1.9) + 0.35 * tile(J.N2, px * 1.3 + t * 900, qy * 4.2)
        b = see(p, self.breath, cam)
        f = np.clip(b * 1.0 + 0.80 * lick - 0.62, 0, 1) * np.clip(b * 2.5, 0, 1) * blow * (1 - 0.75 * see(p, self.body, cam))
        f = f[..., None]
        return cv2.add(im, up(np.concatenate([0.08 * f ** 4, 0.40 * f ** 2.2, 0.85 * f ** 1.2], 2).astype(F32)))


class Numa(Scene):
    """黄色い沼。しずむ人は目をとじ、虫だけが目をあけている"""
    words, A, dur = talk("沼", "r", [
        ("M301", ["沼に、", "人が、", "しずんでいます。"], "l", 0.4), ("M302", ["みな、目を、", "とじていました。"], "l", 0.8), ("M303", ["虫だけが、", "目を、", "あけていました。"], "l", 1.0)], tail=2.4)
    BUGEYES = [(1353, 796), (1336, 790), (1722, 824), (1733, 820), (1242, 980), (1248, 992), (1432, 985), (1446, 986), (1340, 1035), (1349, 1042), (1779, 929), (1190, 788), (1200, 793), (1467, 1023)]

    def __init__(self):
        super().__init__()
        p = self.p = Pic(MOHON % 41, 1.75, 1.45, [0.52, 0.80, 1.0], (1108, 14, 2062, 1062))
        p.finish()
        P = p.poly
        self.water = p.full(P([(1100, 700), (2070, 700), (2070, 1075), (1100, 1075)], 14))
        self.sky = p.full(P([(1100, -20), (2070, -20), (2070, 640), (1100, 640)], 24))
        self.heads = [(P(q, 11), cx, cy) for q, cx, cy in (([(1090, 885), (1180, 885), (1196, 948), (1090, 952)], 1140, 950), ([(1205, 895), (1330, 890), (1336, 965), (1270, 1000), (1195, 990)], 1270, 990), ([(1540, 862), (1622, 866), (1640, 948), (1540, 950)], 1590, 948),
                      ([(1675, 860), (1762, 860), (1765, 945), (1680, 950)], 1720, 948), ([(1395, 672), (1522, 678), (1528, 748), (1395, 746)], 1460, 748))]
        self.hands = [(P(q, 8), cx, cy) for q, cx, cy in (([(1463, 896), (1522, 894), (1520, 948), (1472, 948)], 1498, 950), ([(1322, 955), (1362, 955), (1356, 1000), (1325, 1000)], 1340, 1002), ([(1552, 688), (1606, 690), (1590, 745), (1552, 745)], 1565, 748),
                      ([(1272, 692), (1368, 695), (1368, 732), (1322, 745), (1316, 815), (1284, 815), (1272, 742)], 1300, 815), ([(1885, 688), (2012, 680), (2012, 750), (1885, 765)], 1905, 760))]
        self.bugs = [P(q, 7) for q in ([(1172, 768), (1276, 768), (1276, 810), (1172, 810)], [(1318, 740), (1384, 750), (1384, 812), (1326, 812)], [(1658, 798), (1754, 798), (1754, 844), (1658, 844)], [(1766, 910), (1864, 910), (1864, 944), (1766, 944)],
                                                      [(1205, 962), (1258, 962), (1250, 1050), (1205, 1046)], [(1375, 950), (1462, 950), (1462, 1002), (1375, 986)], [(1328, 1014), (1408, 1014), (1408, 1062), (1328, 1058)], [(1445, 1006), (1528, 1006), (1528, 1040), (1445, 1040)])]
        self.hair = p.full(P([(1700, 942), (1880, 938), (1895, 975), (1660, 1000)], 9))
        self.glint = []
        for x, y in self.BUGEYES:
            b = (slice(y - 9, y + 10), slice(x - 9, x + 10))
            yy, xx = np.mgrid[-9:10, -9:10].astype(F32)
            d = np.sqrt(xx ** 2 + yy ** 2)
            self.glint.append((b, np.clip(4.2 - d, 0, 1), np.exp(-(d / 6) ** 2) * np.clip((9.5 - d) / 3, 0, 1)))

    def paint(self, t):
        p, A = self.p, self.A
        T1 = A["M303"] + 1.85
        p.tex = p.base.copy()
        for i, (b, core, halo) in enumerate(self.glint):  # 「目を」で、虫の目がひとつずつ光る
            g = ss(T1 + i * 0.11, T1 + i * 0.11 + 0.1, t)
            if g:
                k = (core * g * 0.92)[..., None]
                p.tex[b] = p.tex[b] * (1 - k) + np.array([0.62, 0.92, 1.0], F32) * k + np.array([0.12, 0.30, 0.36], F32) * (halo * g * 0.8)[..., None]
        p.soft = p.tex
        p.begin()
        gx, gy = p.gx, p.gy
        p.dy += self.water * (2.6 * np.sin(gx / 46 + t * 1.1) + 1.6 * np.sin(gx / 19 - t * 1.7 + gy / 30))
        p.dx += self.water * 2.5 * np.sin(gy / 24 + t * 0.9)
        p.dx += self.sky * 6 * np.sin(gy / 50 + t * 0.6)
        for i, (m, cx, cy) in enumerate(self.heads):
            p.move(m, 2 * sin(t * 0.9 + i * 2), 6 * sin(t * 1.15 + i * 1.7) + 2)
            p.rot(m, cx, cy, 2.6 * sin(t * 0.8 + i * 2.1))
        for i, (m, cx, cy) in enumerate(self.hands):
            p.rot(m, cx, cy, (8, 9, 9, 4, 3)[i] * sin(t * (1.7 + 0.2 * i) + i * 1.9))
        wake = 1 + 1.2 * ss(T1, T1 + 1, t)
        for i, m in enumerate(self.bugs):
            p.move(m, 7 * sin(t * 0.55 + i * 1.6), wake * 2.6 * np.sin(gx / 8 + gy / 11 - t * 6 + i))
        p.dy += self.hair * 3 * np.sin(gx / 22 - t * 1.6)
        cam = camera([(0, 1585, 450, 915), (3.8, 1585, 660, 915), (A["M301"] + 1.0, 1585, 770, 912), (A["M302"] - 0.6, 1570, 780, 880), (A["M302"] + 1.4, 1268, 900, 280), (A["M302"] + 2.0, 1270, 902, 280), (A["M302"] + 4.3, 1640, 885, 320),
                      (A["M303"] - 0.5, 1660, 885, 310), (A["M303"] + 1.7, 1500, 872, 590), (T1 + 1.5, 1480, 876, 565), (self.dur - 0.9, 1350, 802, 250), (self.dur, 1350, 802, 240)], t)
        return shoot(p, t, cam, smoke=0.5, fog=0.16, heat=0.02, sparks=0, gain=1.05 * (1 - 0.28 * ss(T1 - 0.4, T1 + 0.4, t)))


class Asa(Scene):
    """朝。白い紙に、からのます。もとの絵のますから、火と手をどけて、上からのぞける形にしたもの"""
    words, A, dur = talk(None, "l", [
        ("M501", ["目をさますと、", "朝でした。"], "l"), ("M502", ["指は、", "なんとも、", "ありません。"], "l", 0.6), ("M503", ["六太は、", "いつものように、", "ますを、", "とりました。"], "l", 0.7), ("M504", ["ますの底で、", "目が、", "あきました。"], "l", 1.6)], start=1.4, tail=3.0)
    EYE = (1655, 712)

    def __init__(self):
        super().__init__()
        rd = lambda n: cv2.imdecode(np.fromfile(J.PIC / (MOHON % n), np.uint8), 1)
        CW, CH = 2600, 1462
        paper = cv2.resize(cv2.rotate(rd(41)[30:1030, 2090:2720], cv2.ROTATE_90_CLOCKWISE), (CW, 1638), interpolation=cv2.INTER_CUBIC)[:CH].astype(F32)
        src = rd(42)
        L, B, R_, F_ = (1262, 668), (1600, 548), (2050, 640), (1716, 818)  # ますの口：左・奥・右・手前
        l2, r2, f2 = (1300, 860), (2008, 838), (1728, 1030)               # 底のかど
        yy, xx = np.mgrid[0:CH, 0:CW].astype(F32)
        wob = [cv2.resize(noise(512, 9, s), (CW, CH), interpolation=cv2.INTER_CUBIC) * 9 for s in (41, 42)]

        def fill(pts, soft=1.2):
            m = np.zeros((CH, CW), np.uint8)
            cv2.fillPoly(m, [np.round(np.array(pts) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
            return cv2.GaussianBlur(cv2.remap(m, xx + wob[0], yy + wob[1], cv2.INTER_LINEAR).astype(F32) / 255, (0, 0), soft)

        def skin(quad, dst):
            """もとの絵の、ますの肌を、面の形にのばす"""
            M = cv2.getPerspectiveTransform(np.float32(quad), np.float32(dst))
            return cv2.warpPerspective(src, M, (CW, CH), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype(F32)

        front = [(1428, 888), (1484, 884), (1470, 903), (1416, 910)]
        side = [(1376, 876), (1398, 878), (1412, 900), (1382, 892)]
        im = paper.copy()
        foot = cv2.GaussianBlur(fill([(1270, 850), (1728, 1040), (2090, 850), (2150, 900), (1760, 1110), (1290, 900)]), (0, 0), 26)
        im *= (1 - 0.42 * foot)[..., None]
        put = lambda im, tex, m: im * (1 - m[..., None]) + tex * m[..., None]
        im = put(im, skin(front, [F_, R_, r2, f2]) * 0.96, fill([F_, R_, r2, f2]))
        im = put(im, skin(side, [L, F_, f2, l2]) * 0.80, fill([L, F_, f2, l2]))
        c = np.mean([L, B, R_, F_], 0)
        inner = [tuple(c + (np.array(q) - c) * 0.90) for q in (L, B, R_, F_)]
        rim, hole = fill([L, B, R_, F_]), fill(inner)
        im = put(im, skin(front, [L, B, R_, F_]) * 1.05, rim)
        iL, iB, iR, iF = inner
        deep = 128
        down = lambda q: (q[0] + (c[0] - q[0]) * 0.10, q[1] + deep)
        wallL, wallR = fill([iL, iB, down(iB), down(iL)]) * hole, fill([iB, iR, down(iR), down(iB)]) * hole
        floor = fill([down(iL), down(iB), down(iR), (iF[0], iF[1] + deep)], 5) * hole
        stone = skin(front, [L, B, R_, F_])
        im = put(im, stone * 0.40, hole)
        im = put(im, stone * 0.50, wallL)
        im = put(im, stone * 0.66, wallR)
        im = put(im, stone * 0.30, floor)
        line = np.zeros((CH, CW), np.uint8)
        fat = lambda a, b, w: cv2.line(line, tuple(np.round(np.array(a) * 16).astype(int)), tuple(np.round(np.array(b) * 16).astype(int)), 255, w, cv2.LINE_AA, 4)
        for a, b, w in ((L, B, 3), (B, R_, 3), (R_, F_, 5), (F_, L, 5), (L, l2, 5), (l2, f2, 6), (f2, r2, 5), (r2, R_, 5), (F_, f2, 4), (iL, iB, 2), (iB, iR, 2)):
            fat(a, b, w)
        inside = np.zeros((CH, CW), np.uint8)
        cv2.line(inside, tuple(map(int, iB)), tuple(map(int, down(iB))), 255, 2, cv2.LINE_AA)
        ink = np.maximum(line.astype(F32), inside * hole) / 255
        ink = cv2.remap(ink, xx + wob[0] + 2.2 * cv2.resize(noise(1024, 3, 43), (CW, CH)), yy + wob[1] + 2.2 * cv2.resize(noise(1024, 3, 44), (CW, CH)), cv2.INTER_LINEAR)
        ink = np.clip(cv2.GaussianBlur(ink, (0, 0), 1.3) * 1.35, 0, 1) * np.clip(0.80 + 1.1 * cv2.resize(noise(512, 9, 45), (CW, CH), interpolation=cv2.INTER_CUBIC), 0.25, 1)
        im = im * (1 - 0.90 * ink)[..., None]
        p = self.p = Pic(MOHON % 41, 1.5, 0.9, [0.86, 0.95, 1.0])
        p.raw, (p.h, p.w), p.bounds = im, im.shape[:2], (0, 0, CW, CH)
        p.gy, p.gx = np.mgrid[0:p.h // D, 0:p.w // D].astype(F32) * D
        p.finish()
        self.masu = p.poly([(1220, 640), (1600, 510), (2100, 610), (2060, 880), (1730, 1070), (1270, 890)], 26)
        hr = 175
        ex, ey = self.EYE
        self.ebox = (slice(ey - hr, ey + hr), slice(ex - hr, ex + hr))
        y, x = np.mgrid[-hr:hr, -hr:hr].astype(F32)
        self.ex, self.ey = x, y / 0.72                  # ななめ上から見た、つぶれた丸
        self.g = noise(512, 1.6, 46)[:2 * hr, :2 * hr] * 2.6
        self.hole = hole[self.ebox][..., None]
        self.glow = np.exp(-(((p.gx - ex) / 150) ** 2 + ((p.gy - ey) / 105) ** 2) ** 1.5)
        self.OPEN = self.A["M504"] + 1.9

    def paint(self, t):
        p, A, O = self.p, self.A, self.OPEN
        o = 0.12 * ss(O - 0.7, O - 0.2, t) + 0.88 * ss(O, O + 0.14, t)
        turn = ss(O + 1.2, O + 1.3, t)
        dark = ss(A["M504"] - 1.2, A["M504"] + 0.8, t)
        p.tex = p.base
        if o > 0:
            p.tex = p.base.copy()
            old = p.base[self.ebox]
            im = old.copy()
            slit(im, self.g, self.ex, self.ey, 80, o, -0.5 * (1 - turn) + 0.02 * turn, 0.25 * (1 - turn) + 0.05 * turn, 1.05 - 0.25 * turn, 1.25, 1 - o, 0.3)
            p.tex[self.ebox] = old * (1 - self.hole) + im * self.hole
        p.soft = p.tex
        p.begin()
        T = A["M503"] + 3.2                              # 「ますを」で、手に取るように、かたむく
        u = max(0.0, t - T)
        lift = ss(T, T + 0.5, t) * (1 - ss(T + 1.6, T + 2.0, t))
        p.rot(self.masu, 1660, 860, -5 * lift + (2.2 * math.exp(-max(0, u - 2.0) * 7) * sin((u - 2.0) * 38) if u > 2.0 else 0))
        p.move(self.masu, 0, -26 * lift)
        cam = camera([(0, 1300, 720, 2350), (A["M502"], 1330, 730, 2200), (A["M503"], 1400, 745, 1950), (A["M503"] + 4.0, 1430, 755, 1750), (A["M504"] - 1.0, 1450, 760, 1640), (O - 0.3, 1505, 745, 1080), (O + 1.4, 1510, 742, 980), (self.dur, 1615, 725, 620)], t)
        im = shoot(p, t, cam, smoke=0.13, heat=0.0, sparks=0, gain=0.92 * (1 - 0.12 * dark))
        lit = 1 - 0.62 * dark * (1 - see(p, self.glow, cam))
        return cv2.multiply(im, cv2.merge([up(lit.astype(F32))] * 3))


class Owari(Scene):
    """闇の鬼。語りのあいだに、目がふえていく。声が消えると、全部がこちらを向く"""
    words = [(1.2, 1.5 + len(J.voice("M601")) / 44100 + 1.0, ["ごまかした", "数だけ、", "目は、", "ふえるのです。"], 64, "l", 110, False, "M601")]
    words.append((words[0][1] + 1.2, words[0][1] + 1.5 + len(J.voice("M602")) / 44100 + 0.9, ["あなたは、", "いくつ、", "ごまかしましたか。"], 78, "l", 110, False, "M602"))
    ASK, QUIET = words[1][0], words[1][1]  # QUIET から、音も字も消え、目だけが残る
    dur = round(QUIET + 3.2, 1)
    # (x, y, 半径)。はじめは鬼の顔と体、それから、まわりの闇
    MORE = [(1869, 277.5, 9), (1893, 338, 6.5), (1851, 347, 5), (1900, 293, 6), (1895, 425, 8), (2022, 312, 9.5), (1868, 495, 7), (2075, 352, 8), (2010, 405, 7.5), (1935, 470, 8.5), (1862, 560, 6.5), (2060, 455, 9), (2000, 500, 7),
            (1735, 255, 11), (1700, 395, 9), (1655, 180, 12), (1610, 320, 13.5), (1765, 500, 9), (1560, 455, 10.5), (1530, 225, 10), (1660, 520, 8), (1480, 350, 12), (1770, 130, 9.5), (1445, 160, 9), (1400, 470, 10), (1390, 280, 13), (1980, 130, 11), (2095, 200, 9),
            (1570, 100, 8), (1310, 380, 10), (1320, 180, 11), (1500, 545, 8.5), (1880, 120, 8), (1255, 280, 9), (1270, 490, 9), (1870, 175, 6)]

    def __init__(self):
        super().__init__()
        p = self.p = Hakaru()
        p.ready()
        r = np.random.default_rng(12)
        n, at = len(self.MORE), []
        first = 1.5 + 2.48  # 「目は」から
        for i in range(n):
            at.append(first + i * 0.42 if i < 6 else self.ASK + 0.3 + (self.QUIET - self.ASK - 0.5) * ((i - 6) / (n - 7)) ** 0.72)
        self.at = at
        self.eyes = []
        for (x, y, R), t0 in zip(self.MORE, at):
            cx, cy, k = round((x - X0) * S), round(y * S), int(R * S * 1.62)
            yy, xx = np.mgrid[-k:k, -k:k].astype(F32)
            a = r.uniform(-0.35, 0.35)
            q = r.uniform(0, 6.28)
            self.eyes.append(((slice(cy - k, cy + k), slice(cx - k, cx + k)), xx * math.cos(a) + yy * math.sin(a), yy * math.cos(a) - xx * math.sin(a), R * S, t0, 0.5 * math.cos(q), 0.45 * math.sin(q), r.uniform(0.5, 1.0)))
        spot = lambda x, y, r: np.exp(-((((p.gx - (x - X0) * S) ** 2 + (p.gy - y * S) ** 2) / (r * 1.35 * S) ** 2) ** 2))
        self.old = sum(spot(*c, r) for _, c, r in p.EYES)
        self.spots = []
        for x, y, R in self.MORE:
            k, cx, cy = int(R * 2.2 * S / D), int((x - X0) * S / D), int(y * S / D)
            b = (slice(max(0, cy - k), cy + k), slice(max(0, cx - k), cx + k))
            self.spots.append((b, spot(x, y, R)[b]))

    def paint(self, t):
        p, Q = self.p, self.QUIET
        turn = ss(Q + 0.55, Q + 0.62, t)
        near = lambda x, y: (x * (1 - turn) + 0.08 * turn, y * (1 - turn) + 0.04 * turn, 1.6)
        p.stare([near(-0.45, 0.35), near(-0.45, -0.2), near(0.0, -0.2)])
        mask = self.old.copy()
        for (box, x, y, R, t0, lx, ly, wide), (b, m) in zip(self.eyes, self.spots):
            o = ss(t0, t0 + 0.16, t)
            im = p.base[box].copy()
            if o > 0:
                a, c = lx * (1 - turn) + 0.05 * turn, ly * (1 - turn) + 0.04 * turn
                slit(im, p.grain[box], x, y, R, o * (wide + (1 - wide) * 0.8 * turn), a, c * wide, 1.0 - 0.2 * turn, 1.6, 1 - o)  # 半びらきの目も、最後に見ひらく
                mask[b] = np.maximum(mask[b], m * o)
            p.tex[box] = im
        p.soft = p.tex
        p.begin()
        x, y, w = camera([(0, 1815, 325, 430), (self.ASK - 0.6, 1800, 330, 520), (Q - 0.2, 1700, 318, 860), (self.dur, 1700, 318, 830)], t)
        cam = ((x - X0) * S, y * S, w * S)
        im = shoot(p, t, cam, smoke=0.35, heat=0.0, sparks=0, gain=1.0, unit=S)
        dim = 0.42 - 0.20 * ss(self.ASK - 0.5, self.ASK + 2, t) - 0.20 * ss(Q - 0.6, Q + 0.4, t)
        lit = np.clip(dim + see(p, np.clip(mask, 0, 1), cam), 0, 1)
        return cv2.multiply(im, cv2.merge([up(lit.astype(F32))] * 3))


SCENES = J.SCENES = {"title": Title, "rokuta": Rokuta, "kemono": Kemono, "numa": Numa, "hi": Hi, "asa": Asa, "owari": Owari}


def sound(path, names):
    sr, total = 44100, sum(SCENES[k].dur for k in names)
    n = int(total * sr)
    a, T, r = np.zeros(n), np.arange(n) / sr, np.random.default_rng(9)
    start, at = {}, 0.0
    for k in names:
        start[k] = at
        at += SCENES[k].dur

    def band(sec, f0, width):
        m = int(sec * sr) + 1
        F = np.fft.rfft(r.standard_normal(m))
        F *= np.exp(-((np.log(np.maximum(np.fft.rfftfreq(m, 1 / sr), 1) / f0)) ** 2) / width)
        x = np.fft.irfft(F, m)
        return x / np.abs(x).max()

    def add(t, sig):
        i = int(t * sr)
        if 0 <= i < n:
            a[i:i + len(sig)] += sig[:n - i]

    def drum(t, g):
        x = np.arange(int(1.4 * sr)) / sr
        add(t, g * np.sin(2 * np.pi * (50 * x + 3 * (1 - np.exp(-x * 18)))) * np.exp(-x * 4.2))

    def bell(t, g, f=98):
        x = np.arange(int(9 * sr)) / sr
        add(t, g * sum(k * np.sin(2 * np.pi * f * m * x) * np.exp(-x * d) for m, k, d in ((1, 1, .45), (2.01, .55, .7), (2.74, .4, 1.0), (4.1, .22, 1.6), (5.43, .12, 2.4))) * np.minimum(x / .004, 1))

    def ping(t, g, fs, d):
        x = np.arange(int(3 * sr)) / sr
        add(t, g * sum(np.sin(2 * np.pi * f * x) for f in fs) * np.exp(-x * d) * np.minimum(x / .002, 1))

    a += 0.055 * band(total, 190, 0.8)[:n] * (1 + 0.5 * np.sin(T * 0.7)) + 0.03 * np.sin(2 * np.pi * 55 * T) + 0.025 * np.sin(2 * np.pi * 58.3 * T)
    bell(0.4, 0.13)
    if "hi" in start:
        s, A, d = start["hi"], Hi.A, Hi.dur
        drum(s, 0.42), drum(s + 0.45, 0.28)
        x = np.arange(int(d * sr)) / sr
        far = 1 - 0.55 * ((x > Hi.FACE) & ~((x > Hi.MEN) & (x < Hi.BACK)))  # 顔を映しているあいだ、火は遠い
        far = np.convolve(far, np.ones(4410) / 4410, "same")
        add(s, 0.30 * band(d, 150, 0.5)[:len(x)] * (1 + 0.45 * np.sin(x * 8) * np.sin(x * 3.1)) * far * np.minimum(x / 0.8, 1))
        for _ in range(int(d * 13)):
            c, t0 = np.arange(int(0.05 * sr)) / sr, r.random() * (d - 0.5)
            add(s + t0, 0.15 * far[int(t0 * sr)] * r.random() * r.standard_normal(len(c)) * np.exp(-c * 160))
        for k in range(int((Hi.FACE - 1) / 1.65)):  # 炭をすくう音
            c = np.arange(int(0.55 * sr)) / sr
            add(s + 1.0 + k * 1.65, 0.10 * band(0.55, 2300, 0.25)[:len(c)] * np.sin(np.pi * c / 0.55) ** 2)
        for i in range(3):  # 目を数える
            ping(s + A["M404"] + 0.75 + i * 0.55, 0.012, (1318 + 90 * i, 2637 + 150 * i), 5)
        for t0 in Hi.SNAP:  # ひとみが動く
            drum(s + t0, 0.42)
        q0, q1 = s + Hi.HUSH, s + Hi.OPEN
        a *= 1 - 0.985 * np.clip((T - q0) / 1.3, 0, 1) * (T < q1)  # 目があくまで、ほとんど無音
        c = np.arange(int(0.35 * sr)) / sr
        add(q1 - 0.72, 0.05 * band(0.35, 700, 0.3)[:len(c)] * np.sin(np.pi * c / 0.35))  # 額が裂ける、小さなしめった音
        a[int(q1 * sr):int((s + d) * sr)] *= 0.75
        drum(q1, 0.80)
        ping(q1, 0.035, (1760, 1865), 1.8)
        drum(q1 + 0.88, 0.45)
        for t0 in np.arange(q1 + 2.2, s + Hi.ALL - 0.3, 1.15):  # 心臓
            drum(t0, 0.26), drum(t0 + 0.33, 0.17)
        drum(s + Hi.ALL, 0.70)
        ping(s + Hi.ALL, 0.022, (1760, 1865, 1975), 1.8)
        drum(s + d - 1.5, 0.5)
    slot = lambda k, sig, g: add(start[k], g * sig * np.clip(np.minimum(np.arange(len(sig)), len(sig) - np.arange(len(sig))) / sr / 0.8, 0, 1))
    sec = lambda x: np.arange(int(x * sr)) / sr

    def wet(t, g):  # 目がひらく、小さなしめった音
        c = sec(0.16)
        add(t, g * (band(0.16, 620 + 500 * r.random(), 0.2)[:len(c)] * np.exp(-c * 30) + 0.5 * np.sin(2 * np.pi * (230 * c + 900 * c * c)) * np.exp(-c * 38)))

    if "title" in start:
        for i in range(3):
            ping(start["title"] + 2.8 + 0.3 + 3.42 + i * 0.6, 0.022, (1318 + 90 * i, 2637 + 150 * i), 3.5)
            drum(start["title"] + 2.8 + 0.3 + 3.42 + i * 0.6, 0.26)
            ping(start["title"] + Title.M2 + 1.9 + i * 0.5, 0.010, (1318 + 90 * i, 2637 + 150 * i), 5)
    if "rokuta" in start:  # 米をすくう音。字が赤くなり、つぶがこぼれる
        s, A = start["rokuta"], Rokuta.A
        for t0, w in ((A["M102"] + 0.3, 1.1), (A["M102"] + 2.2, 0.9)):
            c = sec(w)
            add(s + t0, 0.14 * band(w, 3100, 0.3)[:len(c)] * np.sin(np.pi * c / w) ** 1.5)
        drum(s + A["M102"] + 3.8, 0.42), drum(s + A["M102"] + 4.2, 0.26)
        T2 = A["M103"] + 1.7
        for _ in range(260):  # 紙に落ちる、つぶの音
            c, u = sec(0.018), r.random() ** 0.9 * 3.9
            add(s + T2 + 0.35 + u, 0.055 * (0.3 + 0.7 * r.random()) * np.sin(2 * np.pi * (2100 + 2600 * r.random()) * c) * np.exp(-c * 330))
        c = sec(4.2)
        add(s + T2 + 0.2, 0.035 * band(4.2, 4200, 0.3)[:len(c)] * np.sin(np.pi * c / 4.2) ** 0.8)
        drum(s + A["M104"] + 3.9, 0.34)
    if "kemono" in start:
        s, A, d = start["kemono"], Kemono.A, Kemono.dur
        drum(s, 0.42), drum(s + 0.45, 0.28)
        x = sec(d)
        go = np.clip((x - 2.6) / 1.8, 0, 1)
        slot("kemono", band(d, 170, 0.5)[:len(x)] * (0.55 + 0.45 * np.sin(x * 2.7 + 0.6)) * go, 0.42)
        slot("kemono", band(d, 620, 0.1)[:len(x)] * (1 + 0.6 * np.sin(x * 0.8)) * (1 - 0.7 * go), 0.07)  # 絵に入る前の風
        for t0, w, g in ((A["M202"] - 0.4, 2.2, 0.26), (A["M202"] + 3.0, 1.6, 0.18), (A["M203"] + 3.4, 2.4, 0.22)):  # うなり声
            c = sec(w)
            f = 62 + 26 * np.sin(np.pi * c / w)
            ph = 2 * np.pi * np.cumsum(f) / sr
            add(s + t0, g * (sum(np.sin(ph * m) / m for m in range(1, 9)) * 0.45 + 0.8 * band(w, 330, 0.4)[:len(c)]) * (0.65 + 0.35 * np.sign(np.sin(2 * np.pi * 27 * c))) * np.sin(np.pi * c / w) ** 0.8)
    if "numa" in start:  # 重い泡と、虫のはう音
        s, A, d = start["numa"], Numa.A, Numa.dur
        drum(s, 0.42), drum(s + 0.45, 0.28)
        slot("numa", band(d, 240, 0.4)[:int(d * sr)], 0.09)
        for _ in range(int(d * 4.5)):
            c, f = sec(0.22), 70 + 110 * r.random()
            add(s + 0.6 + r.random() * (d - 1.6), 0.13 * (0.3 + 0.7 * r.random()) * np.sin(2 * np.pi * (f * c + f * 3.2 * c * c)) * np.exp(-c * 17) * np.minimum(c / 0.008, 1))
        T1 = A["M303"] + 1.85
        for _ in range(170):
            c, u = sec(0.012), r.random() * (d - T1 + 1.2)
            add(s + T1 - 1.2 + u, 0.07 * r.random() * band(0.012, 2600, 0.3)[:len(c)] * np.exp(-c * 260))
        for i in range(len(Numa.BUGEYES)):
            ping(s + T1 + i * 0.11, 0.009, (1500 + 70 * i, 3010 + 140 * i), 7)
        drum(s + T1, 0.45)
    if "asa" in start:
        s0, s1, A, O = start["asa"], start["asa"] + Asa.dur, Asa.A, start["asa"] + Asa.A["M504"] + 1.9
        a *= 1 - 0.75 * np.clip(np.minimum(T - s0, s1 - T) / 0.8, 0, 1)
        for f in (1046, 1318):
            c = sec(4)
            add(s0 + 0.6, 0.02 * np.sin(2 * np.pi * f * c) * np.exp(-c * 1.2))
        K = s0 + A["M503"] + 3.2

        def knock(t, g, f):  # 木の、ことり、という音
            c = sec(0.3)
            add(t, g * (np.sin(2 * np.pi * f * c) * np.exp(-c * 34) + 0.6 * np.sin(2 * np.pi * f * 2.6 * c) * np.exp(-c * 60)))
        knock(K, 0.14, 310), knock(K + 2.0, 0.32, 240), knock(K + 2.11, 0.14, 262)
        quiet = (T > O - 1.6) & (T < O)
        a *= 1 - 0.95 * np.convolve(quiet, np.ones(8820) / 8820, "same")
        wet(O - 0.7, 0.10)
        drum(O, 0.80), ping(O, 0.035, (1760, 1865), 1.8), wet(O, 0.20)
        drum(O + 1.25, 0.5)
    if "owari" in start:
        s = start["owari"]
        bell(s + 0.3, 0.13)
        first = 1.5 + 2.48
        n0 = len(Owari.MORE)
        for i in range(n0):
            t0 = first + i * 0.42 if i < 6 else Owari.ASK + 0.3 + (Owari.QUIET - Owari.ASK - 0.5) * ((i - 6) / (n0 - 7)) ** 0.72
            wet(s + t0, 0.13 if i < 6 else 0.085)
        for t1 in np.arange(Owari.ASK - 1.0, Owari.QUIET - 0.6, 1.0):
            drum(s + t1, 0.26), drum(s + t1 + 0.34, 0.16)
    v = np.zeros(n)
    for k in names:
        for w in SCENES[k].words:
            if len(w) > 7:
                x, i = J.voice(w[7]), int((start[k] + w[0] + 0.3) * sr)
                v[i:i + len(x)] += x[:n - i]
    x = np.arange(int(1.1 * sr)) / sr
    room = cv2.GaussianBlur(r.standard_normal(len(x)).reshape(-1, 1), (1, 31), 5).ravel() * np.exp(-x * 5.5) * np.minimum(x / 0.02, 1)
    size = 1 << (n + len(x)).bit_length()
    echo = np.fft.irfft(np.fft.rfft(v, size) * np.fft.rfft(room / np.sqrt((room ** 2).sum()), size), size)[:n]
    q = np.convolve(np.abs(v[::441]), np.ones(45) / 45, "same")
    a = a * (1 - 0.5 * np.interp(np.arange(n), np.arange(len(q)) * 441, np.clip(q / 0.03, 0, 1))) + v + 0.22 * echo
    if "owari" in start:  # 最後は無音
        a *= np.clip(1 - (T - start["owari"] - Owari.QUIET + 0.5) / 0.5, 0, 1)
    a *= np.minimum(1, (total - T) / 1.2) * np.minimum(1, T / 0.3)
    a = np.tanh(a * 2.15) * 0.704  # 大きさを鶏地獄にそろえる
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(sr)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


J.sound = sound

if __name__ == "__main__":
    J.OUT.mkdir(parents=True, exist_ok=True)
    mode, arg, rest = sys.argv[1], sys.argv[2], sys.argv[3:]
    cv2.setNumThreads(2 if mode != "part" else 1)
    if mode == "still":
        s = SCENES[arg]()
        for t in rest[0].split(","):
            cv2.imencode(".jpg", s.frame(float(t)), [cv2.IMWRITE_JPEG_QUALITY, 90])[1].tofile(J.OUT / f"{arg}_{float(t):05.1f}.jpg")
    elif mode == "part":
        J.render(arg, int(rest[0]), int(rest[1]))
    elif mode == "scene":
        J.scenes([arg, *rest], 150)
    else:
        if mode == "full":
            J.scenes(rest or list(SCENES), 150)
        J.join(arg, rest or list(SCENES))
