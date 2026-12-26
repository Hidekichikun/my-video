"""「地獄の一日 鶏地獄」。動かし方・字・書き出しは前作（jigoku_ugokue.py）のものを使う

  python scripts/jigoku_tori.py still <場面> 1.0,4.5   → out/jigoku_tori/<場面>_<秒>.jpg
  python scripts/jigoku_tori.py scene <場面>           → 音なしの mp4
  python scripts/jigoku_tori.py full <名前> [場面…]    → 場面を書き出し、音と声をつける
  python scripts/jigoku_tori.py join <名前> [場面…]    → 書き出し済みの場面に音をつけてつなぐだけ

声は jigoku_tori_koe.py で先に作る。
絵は ColBase の「地獄草紙（模本）」東京国立博物館 A-1546。鶏はもともと線だけで、色と火はこの作品でつけたもの。
"""
import math
import sys
import wave

import cv2
import numpy as np

import jigoku_ugokue as J
from jigoku_ugokue import D, F32, H, W, Pic, Scene, camera, hx, hy, noise, shoot, sin, ss, talk, tile, up

J.__file__ = __file__  # 同時書き出しが、このファイルを呼ぶようにする
J.OUT = J.ROOT / "out/jigoku_tori"
J.VOICE = J.ROOT / "voice/地獄の一日 鶏地獄"
MOHON = "tnm_A-1546/A-1546_E01058%d.jpg"


class Tori(Scene):
    """色のない鶏。語りのたびに血がしみるように色がつき、目があいて火がつく"""
    words, A, dur = talk("鶏地獄", "l", [
        ("N401", ["そこに、", "色のない鶏が、", "いました。"], "l"), ("N402", ["羽を、", "むしった。"], "l", 0.5), ("N403", ["石を、", "なげた。"], "l", 0.7),
        ("N404", ["鳴くのを、", "わらった。"], "r", 0.7), ("N405", ["目が、", "あきました。"], "r", 1.6), ("N406", ["生き物を", "いじめた人は、", "この鶏に、", "ふまれるのです。"], "l", 2.4),
        ("N407", ["体は、", "ずたずたになり、", "その苦しみは、", "たえられません。"], "r", 0.3)], tail=3.0)
    OPEN = A["N405"] - 0.9  # 目があく秒
    FIRE = A["N405"] + 1.9  # 火がつく秒

    def __init__(self):
        super().__init__()
        p = self.p = Pic(MOHON % 45, 1.9, 1.2, [0.62, 0.84, 0.98], (972, 12, 2822, 1056))
        p.raw[0:22, 2080:2105] = p.raw[24:46, 2080:2105]  # 紙をとめるピンを消す
        p.finish()
        lum = p.raw.mean(2)
        bg = cv2.resize(cv2.GaussianBlur(cv2.dilate(cv2.resize(lum, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA), np.ones((9, 9))), (0, 0), 6), (p.w, p.h))
        ink = np.clip((bg - lum - 9) / 60, 0, 1)
        self.ink = np.clip(cv2.GaussianBlur(ink, (0, 0), 0.7) * 1.35, 0, 1)
        big = cv2.resize(noise(512, 9, 21), (p.w, p.h), interpolation=cv2.INTER_CUBIC)
        fine = cv2.resize(noise(1024, 1.3, 22), (p.w, p.h))
        yy, xx = np.mgrid[0:p.h, 0:p.w].astype(F32)

        def area(pts, soft=2.5):
            m = np.zeros((p.h, p.w), np.uint8)
            cv2.fillPoly(m, [np.array(pts, np.int32)], 255, cv2.LINE_AA)
            return cv2.GaussianBlur(m.astype(F32) / 255, (0, 0), soft)

        lw = [(1650, 438), (1740, 415), (1800, 395), (1850, 402), (1905, 470), (1925, 560), (1942, 600), (1880, 612), (1825, 603), (1800, 580), (1735, 555), (1720, 525), (1680, 505), (1690, 470)]
        rw = [(2005, 420), (2100, 412), (2160, 380), (2205, 322), (2250, 308), (2420, 302), (2600, 298), (2680, 306), (2640, 322), (2500, 362), (2400, 415), (2385, 455), (2350, 478), (2330, 520), (2322, 562), (2262, 570), (2240, 603), (2170, 598), (2085, 540), (2020, 450)]
        body = [(1872, 225), (1925, 205), (1938, 240), (1965, 248), (1995, 220), (2005, 90), (2035, 112), (2060, 160), (2090, 215), (2110, 290), (2108, 345), (2092, 415), (2030, 425), (2085, 520), (2092, 640), (2022, 640), (1965, 620), (1935, 580), (1908, 480), (1899, 410), (1905, 352), (1925, 325), (1885, 305), (1871, 270)]
        leg = [(1945, 590), (2020, 630), (2088, 630), (2090, 765), (2030, 770), (1890, 725), (1826, 690), (1835, 680), (1985, 695)]
        tail = [(2088, 520), (2150, 590), (2230, 612), (2350, 585), (2480, 590), (2560, 610), (2620, 665), (2645, 740), (2665, 820), (2712, 888), (2822, 925), (2822, 1052), (2690, 1050), (2540, 1030), (2470, 990), (2435, 930), (2425, 850), (2385, 800), (2325, 870), (2250, 905), (2120, 945), (2030, 925), (2050, 880), (2000, 830), (1920, 795), (2085, 775)]
        comb = [(1848, 108), (1852, 80), (1870, 45), (1910, 18), (1960, 8), (2078, 8), (2060, 28), (2035, 45), (2028, 72), (2000, 86), (1950, 90), (1930, 82), (1900, 94), (1880, 118), (1905, 112), (1960, 100)]
        face = [(1878, 120), (1895, 98), (1930, 84), (2000, 90), (2030, 112), (2058, 160), (2040, 185), (2003, 208), (1994, 217), (1980, 235), (1955, 249), (1935, 235), (1930, 205), (1900, 193), (1940, 178), (1900, 144)]
        beak = [(1880, 118), (1862, 142), (1850, 160), (1849, 180), (1868, 196), (1890, 192), (1910, 186), (1945, 178), (1930, 165), (1901, 143)]
        gold, flame, red = np.array([0.08, 0.36, 0.62], F32), np.array([0.05, 0.20, 0.52], F32), np.array([0.035, 0.03, 0.46], F32)
        # (範囲, 色, しみ出す中心, しみ終わる遠さ, 段)  段：0=羽 1=体 2=とさか
        layers = [(tail, gold, (2110, 620), 780, 1), (lw, gold, (1900, 480), 300, 0), (rw, gold, (2060, 430), 680, 0), (leg, flame * 0.9, (2020, 640), 250, 1),
                  (body, flame, (2000, 470), 440, 1), (face, red, (1960, 170), 200, 2), (comb, red * 1.1, (1950, 90), 230, 2), (beak, gold * 0.8, (1900, 160), 110, 2)]
        self.col, self.bird = np.zeros((p.h, p.w, 3), F32), np.zeros((p.h, p.w), F32)
        self.when, self.al = np.full((3, p.h, p.w), 1.2, F32), np.zeros((3, p.h, p.w), F32)
        got = np.zeros((p.h, p.w), F32)
        for i, (pts, c, (cx, cy), far, step) in enumerate(layers):
            head = step == 2
            if i == 5:  # 羽・胴・尾は、境目が出ないように色をまぜる
                a = cv2.GaussianBlur(got, (0, 0), 20)[..., None] + 1e-3
                self.col = cv2.GaussianBlur(self.col * got[..., None], (0, 0), 20) / a
            m = area(pts, 3 if head else 7)
            m = np.clip((m - 0.5 + 0.16 * fine + 0.10 * big) * (3.2 if head else 2.2) + 0.5, 0, 1)  # 筆でぬったような、かすれたふち
            if pts is face:  # 首の色へなじませる
                m = m * np.clip((2052 - xx) / 62, 0, 1) ** 0.8
            q = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / far
            tone = c * (1 - 0.42 * np.clip(q, 0, 1))[..., None] + np.array([0.0, -0.07, 0.0], F32) * np.clip(q, 0, 1)[..., None]
            self.col = self.col * (1 - m[..., None]) + tone * m[..., None]
            got = np.maximum(got, m)
            self.when[step] = np.where(m > self.al[step], q * 0.8 + 0.30 * big + 0.06 * fine, self.when[step])
            self.al[step] = np.maximum(self.al[step], m)
        self.bird = got
        grain = p.base.mean(2) / cv2.GaussianBlur(p.base.mean(2), (0, 0), 12)  # 紙の目を残す
        self.col = np.clip(self.col * (np.clip(0.80 + 0.50 * big + 0.55 * fine, 0.25, 1.4) * np.clip(grain, 0.4, 1.3))[..., None], 0, 1)
        self.al *= 0.93
        self.col *= (1 - 0.92 * self.ink)[..., None]
        ground = np.array([0.030, 0.040, 0.055], F32) * np.clip(1 + 0.9 * big + 0.7 * fine, 0.2, 2.2)[..., None]
        self.dark = ground + (self.ink * (1 - self.bird))[..., None] * np.array([0.045, 0.28, 1.12], F32)  # 夜の地と、燃える線
        self.key = self.last = None
        self.dusk = np.sqrt((xx - 1932) ** 2 + (yy - 126) ** 2) / 1300 + 0.16 * big
        # 目
        x0, y0, x1, y1 = 1900, 106, 1958, 150
        self.ebox = (slice(y0, y1), slice(x0, x1))
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        cv2.fillPoly(m, [np.round((np.array([(1911, 129), (1914, 126), (1919, 123), (1925, 120), (1931, 118.5), (1937, 120), (1942, 123), (1947, 126), (1945, 131), (1941, 135.5), (1935, 138.5), (1928, 139), (1921, 137), (1915, 133.5)]) - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
        self.em = cv2.GaussianBlur(m.astype(F32) / 255, (0, 0), 0.9)
        self.ex, self.ey = xx[self.ebox] - 1930, yy[self.ebox] - 128.5
        # 動く部品
        P = p.poly
        self.mw = [P(lw, 22), P(rw, 22)]
        self.mh = P(comb + [(2030, 110), (2040, 200), (1995, 262), (1900, 262), (1846, 200)], 22)
        self.mt = p.full(P(tail, 26)) * np.clip((p.gx - 2100) / 500, 0, 1.2)
        self.ml = p.full(P([(980, 600), (1330, 600), (1340, 1056), (980, 1056)], 40))
        self.men = [(P([(1270, 40), (1520, 40), (1560, 400), (1540, 580), (1270, 580)], 24), 1420, 330), (P([(1500, 380), (1650, 380), (1670, 600), (1520, 600)], 16), 1590, 480),
                    (P([(975, 820), (1240, 820), (1240, 1040), (975, 1040)], 20), 1060, 1000), (P([(1310, 790), (1740, 790), (1740, 1050), (1310, 1050)], 22), 1560, 1010),
                    (P([(1170, 290), (1280, 290), (1280, 350), (1170, 350)], 10), 1230, 325)]
        half = lambda a: cv2.resize(a, (p.w // D, p.h // D), interpolation=cv2.INTER_AREA)
        b = half(self.bird)
        self.hb = b
        self.aura = np.clip(cv2.GaussianBlur(b, (0, 0), 14) * 1.1 + 0.9 * cv2.GaussianBlur(np.roll(b, -28, 0), (0, 0), 20), 0, 1.3)
        self.breath = p.full(P([(1862, 178), (1700, 170), (1520, 120), (1470, 330), (1500, 470), (1640, 400), (1780, 280), (1862, 200)], 34))
        self.eglow = np.exp(-(((p.gx - 1930) / 60) ** 2 + ((p.gy - 128) / 45) ** 2))

    def mix(self, qs, n, eye):
        """絵の色。qs=羽・体・とさかの、色のしみぐあい（None=まだ、9=しみ終わり）、n=夜の広がり、eye=(あき具合, ひとみx, y, 大きさ)。前のコマと同じなら使い回す"""
        key = (qs, n, eye)
        if key == self.key:
            return self.last
        X = slice(960, 2830)  # 絵のある所だけ計算する
        im = self.p.base.copy()
        v = im[:, X]
        ink = self.ink[:, X, None]
        if n > 0:
            k = np.clip((n - self.dusk[:, X]) * 5, 0, 1)[..., None]
            v[:] = v * (1 - k) + self.dark[:, X] * k
        for s, q in enumerate(qs):
            if q is None:
                continue
            al, when = self.al[s][:, X], self.when[s][:, X]
            k = (al if q == 9 else np.clip((q - when) * 9, 0, 1) * al)[..., None]
            v[:] = v * (1 - k) + self.col[:, X] * k
            if q != 9:  # しみの先は血の色
                wet = (np.clip(1 - np.abs(q - when - 0.05) * 9, 0, 1) * 0.9 * al)[..., None]
                v[:] = v * (1 - wet) + np.array([0.015, 0.015, 0.36], F32) * (1 - 0.8 * ink) * wet
        o, x, y, size = eye
        if o > 0:
            d = np.sqrt((self.ex - x) ** 2 + (self.ey - y) ** 2)
            pupil = np.clip(size - d + 0.5, 0, 1)[..., None]
            lid = np.clip((self.ey + 11) / 13, 0.12, 1) * np.clip(1.25 - np.abs(self.ex) / 19, 0.35, 1)  # まぶたの影
            ring = 0.62 + 0.38 * np.clip((d - 6) / 6, 0, 1)
            c = np.array([0.07, 0.50, 0.92], F32) * (lid * ring)[..., None] * (1 - pupil) + 0.008 * pupil
            m = (self.em * o)[..., None]
            im[self.ebox] = im[self.ebox] * (1 - m) + c * m
        self.key, self.last = key, im
        return im

    def dye(self, t):
        """いまの絵の色。紙 → 血がしみて色 → 夜の地に炎の線"""
        A = self.A
        seep = lambda q: None if q <= 0 else 9 if q >= 1.23 else 1.45 * (1 - (1 - min(q, 1)) ** 1.7) - 0.2
        o, turn = ss(self.OPEN, self.OPEN + 0.12, t), ss(self.OPEN + 1.0, self.OPEN + 1.12, t)  # 目があき、ひとみが動いて、こちらを向く
        return self.mix(tuple(seep((t - A[k] - 0.25) / 2.6) for k in ("N402", "N403", "N404")), ss(self.FIRE - 0.5, self.FIRE + 1.6, t) * 1.7,
                        (o, -6 + 6.5 * turn, -0.5 + turn, 6.2 - 2.2 * ss(self.FIRE - 0.2, self.FIRE, t)))

    def paint(self, t):
        A, p = self.A, self.p
        p.tex = p.soft = self.dye(t)
        p.begin()
        gx, gy = p.gx, p.gy
        live = ss(self.FIRE - 0.2, self.FIRE + 0.8, t)
        jolt = lambda a: math.exp(-max(0, t - a) * 5) * sin((t - a) * 34) if t > a else 0  # びくっ、と動く
        flap = live * sin(t * 2.6)
        p.rot(self.mw[0], 1915, 500, 9 * flap + 3 * jolt(A["N402"] + 0.5))
        p.rot(self.mw[1], 2080, 470, -8 * flap - 3 * jolt(A["N402"] + 0.5))
        p.rot(self.mh, 2010, 250, 2.6 * jolt(A["N404"] + 0.5) + live * 4 * sin(t * 1.7) + 3 * jolt(self.OPEN))
        p.dy += self.mt * live * 15 * np.sin(gx / 110 - t * 3.2)
        p.dx += self.mt * live * 9 * np.sin(gy / 80 - t * 2.7)
        for i, (m, cx, cy) in enumerate(self.men):
            p.rot(m, cx, cy, live * (7 if i < 2 or i == 4 else 4) * sin(t * (2.1 + 0.3 * i) + i * 1.9))
        p.dx += self.ml * live * 5 * np.sin(gy / 30 + t * 6)
        O, F = self.OPEN, self.FIRE
        cam = camera([(0, 2066, 520, 1490), (3.8, 2060, 520, 1420), (A["N401"] + 1.4, 1960, 530, 1330), (A["N402"] - 0.6, 1950, 520, 1290), (A["N402"] + 1.6, 1900, 470, 900), (A["N403"] - 0.5, 1900, 480, 860),
                      (A["N403"] + 1.5, 1960, 500, 760), (A["N404"] - 0.5, 1965, 480, 720), (A["N404"] + 1.5, 1985, 185, 580), (O - 0.7, 1965, 160, 480), (O + 0.9, 1955, 140, 330), (F - 0.1, 1950, 136, 300), (F + 1.3, 1900, 534, 1780),
                      (A["N406"], 1900, 534, 1760), (A["N406"] + 3.2, 1700, 470, 1420), (A["N407"] - 0.3, 1690, 480, 1380), (A["N407"] + 2.6, 1500, 430, 960), (A["N407"] + 4.5, 1510, 440, 940), (self.dur, 1890, 262, 860)], t, 0.0035 * live * math.exp(-max(0, t - F) * 1.1))
        glow = (self.eglow * ss(O, O + 0.3, t) * (1 - 0.6 * live) + self.hb * 0.16 * live, [0.05, 0.35, 0.8], 0.8)
        im = shoot(p, t, cam, smoke=0.42, heat=0.02 + 0.14 * live, sparks=int(6 + 60 * live), glow=glow, gain=0.86 + 0.30 * live)
        if live <= 0:
            return im
        # 火：鶏のまわりを立ちのぼる炎と、口からふく炎
        x, y, w = cam
        z = w / W
        px, py = (hx - W / 2) * z + x, (hy - H / 2) * z + y
        see = lambda a: cv2.remap(a, px / D, py / D, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        wob = 34 * tile(J.N1, px * 0.8, py * 0.7 + t * 150)
        qx = px + wob
        lick = 0.9 * tile(J.N1, qx * 2.3, py * 0.62 + t * 260) + 0.8 * tile(J.N2, qx * 1.9, py * 0.55 + t * 380) + 0.35 * tile(J.N2, qx * 4.2, py * 1.3 + t * 640)
        f = np.clip(see(self.aura) * 1.15 + 0.75 * lick - 0.52, 0, 1) * np.clip(see(self.aura) * 3, 0, 1) * (1 - 0.80 * see(self.hb))
        blow = ss(A["N406"] - 1.4, A["N406"] - 0.6, t) * (0.75 + 0.25 * sin(t * 2.3))
        if blow > 0:
            qy = py + wob
            lick = 0.9 * tile(J.N1, px * 0.62 + t * 480, qy * 2.3) + 0.8 * tile(J.N2, px * 0.55 + t * 640, qy * 1.9) + 0.35 * tile(J.N2, px * 1.3 + t * 900, qy * 4.2)
            b = see(self.breath)
            f = np.maximum(f, np.clip(b * 1.05 + 0.80 * lick - 0.45, 0, 1) * np.clip(b * 2.5, 0, 1) * blow)
        f = f * live
        edge = np.clip(np.minimum(np.minimum(px - 972, 2822 - px), np.minimum(py - 12, 1056 - py)) / 20, 0, 1)
        f = (f * edge)[..., None]
        fire = np.concatenate([0.10 * f ** 4, 0.50 * f ** 2.2, 0.95 * f ** 1.2], 2)
        return cv2.add(im, up(fire.astype(F32)))


RED = np.array([0.03, 0.03, 0.62], F32)


class Title(Scene):
    words = [(0.7, 17.6, ["地獄の一日"], 165, 60, 20, True), (2.8, 10.2, ["この巻物には、", "色のない絵が、", "ひとつだけ、", "あります。"], 60, -300, 200, False, "N001"),
             (10.4, 16.7, ["なぜ、", "色がないのか。", "だれも、", "知りません。"], 60, -300, 200, False, "N002")]
    dur = 17.8

    def __init__(self):
        super().__init__()
        self.p = Pic(MOHON % 45, 2.0, 1.1, [0.62, 0.84, 0.98], (972, 12, 2822, 1056))
        self.p.finish()

    def paint(self, t):  # 尾から羽へ。頭はまだ見せない
        self.p.begin()
        return shoot(self.p, t, camera([(0, 2420, 760, 760), (self.dur, 2250, 590, 860)], t), smoke=0.55, heat=0.05, sparks=14, gain=0.62)


class Yasuke(Scene):
    """鶏地獄の文章の字の上を進む。虫の話で虫の絵へ。最後に「いけるものをなやませるもの」の字が血の色になる"""
    words, A, dur = talk(None, "l", [
        ("N101", ["弥助という子が、", "いました。"], "l"), ("N102", ["虫の羽を、", "むしる子でした。"], "r", 0.5), ("N103", ["鶏に、石を、", "なげる子でした。"], "l", 0.5),
        ("N104", ["鳴くのが、", "おもしろい、と、", "わらいました。"], "l", 0.5)], start=1.0, tail=1.8)

    def __init__(self):
        super().__init__()
        p = self.p = Pic(MOHON % 45, 2.0, 1.1, [0.62, 0.84, 0.98], (4, 12, 956, 1052))
        p.finish()
        lum = p.raw.mean(2)
        ink = np.clip((np.median(lum[:, :950]) - 28 - lum) / 70, 0, 1)
        yy, xx = np.mgrid[0:p.h, 0:p.w].astype(F32)
        m = np.zeros((p.h, p.w), np.uint8)
        cv2.rectangle(m, (242, 545), (345, 1050), 255, -1)  # なやませるもの
        cv2.rectangle(m, (375, 480), (440, 830), 255, -1)  # いけるもの
        self.word = cv2.GaussianBlur(ink * (m > 0), (0, 0), 0.8)
        self.halo = cv2.GaussianBlur(self.word, (0, 0), 7)
        self.order = np.where(xx > 360, (yy - 480) / 350 * 0.4, 0.4 + (yy - 545) / 505 * 0.6)
        self.side = (1 - 0.80 * (1 - np.clip((J.ox[:1] - 370) / 260, 0, 1) ** 1.5))[..., None]  # 語りが巻物の字と重ならないよう、左を暗くする
        b = self.b = Pic(MOHON % 46, 2.1, 1.5, [0.62, 0.86, 1.04], (1000, 14, 2342, 1040))
        x0, y0, x1, y1 = 1660, 420, 1920, 700
        self.wbox = (slice(y0, y1), slice(x0, x1))
        full = b.grade(b.raw)[self.wbox]
        m = np.zeros((y1 - y0, x1 - x0), np.uint8)
        cv2.fillPoly(m, [np.array([(1800, 462), (1814, 462), (1832, 466), (1830, 500), (1815, 535), (1797, 555), (1783, 553), (1785, 525), (1790, 500)]) - [x0, y0]], 255)
        lum = b.raw[self.wbox].mean(2)
        dark = np.clip((cv2.GaussianBlur(lum, (0, 0), 30) + 6 - lum) / 22, 0, 1) * (m > 0)
        self.wa = cv2.GaussianBlur(np.maximum(dark, cv2.erode(m, np.ones((5, 5))).astype(F32) / 255 * 0.92), (0, 0), 0.8)
        self.wing = full
        k = cv2.GaussianBlur(cv2.dilate(m, np.ones((9, 9))).astype(F32) / 255, (0, 0), 3)[..., None]
        b.raw[self.wbox] = b.raw[self.wbox] * (1 - k) + b.raw[y0:y1, x0 + 105:x1 + 105] * k  # 羽のあとは、となりの空の絵でうめる
        b.finish()
        b.tex = b.base.copy()
        b.soft = b.tex
        P = b.poly
        self.wings = [(P([(1742, 455), (1788, 455), (1790, 545), (1760, 548)], 7), 1772, 548)]
        self.fly = P([(1720, 445), (1850, 445), (1860, 670), (1720, 610)], 16)
        self.legs = P([(1785, 575), (1850, 580), (1860, 665), (1810, 650)], 10)

    def paint(self, t):
        A = self.A
        s0, s1 = A["N102"] - 0.5, A["N103"] - 0.6  # この間だけ虫の絵
        dip = 1 - ss(s0 - 0.35, s0, t) * (1 - ss(s0, s0 + 0.4, t)) - ss(s1 - 0.35, s1, t) * (1 - ss(s1, s1 + 0.4, t))
        if s0 <= t < s1:
            p = self.b
            p.begin()
            p.move(self.fly, 5 * sin(t * 1.3), 6 * sin(t * 2.1))
            T1 = A["N102"] + 1.6
            pluck, u = ss(T1, T1 + 0.15, t), max(0.0, t - T1)
            p.rot(*self.wings[0], (8 - 5 * pluck) * sin(t * 47))
            deg = 8 * sin(t * 47 + 2) if u == 0 else 30 * sin(u * 2.6) + 14 * u  # もげた羽が、ひらひら落ちる
            M = cv2.getRotationMatrix2D((128, 134), -deg, 1.0)
            M[:, 2] += (22 * sin(u * 2.6) + 14 * ss(0, 0.6, u), 34 * u + 6 * u * u)
            size = (self.wa.shape[1], self.wa.shape[0])
            a = cv2.warpAffine(self.wa, M, size)[..., None]
            p.tex[self.wbox] = p.base[self.wbox] * (1 - a) + cv2.warpAffine(self.wing, M, size, borderMode=cv2.BORDER_REPLICATE) * a
            p.move(self.legs, 5 * sin(t * 9) * (0.3 + pluck), 3 * sin(t * 11))
            im = shoot(p, t, camera([(s0, 1800, 560, 560), (s1, 1790, 552, 400)], t, 0.004 * pluck * math.exp(-max(0, t - A["N102"] - 1.6) * 3)), smoke=0.4, heat=0.03, sparks=8, gain=0.95)
        else:
            p = self.p
            k = ss(A["N104"] + 0.2, A["N104"] + 3.4, t) * 1.25
            p.tex = p.soft = p.base
            if k > 0:
                q = np.clip((k - self.order) * 8, 0, 1)
                a = (np.clip(self.word * 1.3, 0, 1) * q)[..., None]
                h = np.clip(self.halo * 0.8 * q, 0, 0.6)[..., None]
                p.tex = p.soft = (p.base * (1 - h) + RED * 0.45 * h) * (1 - a) + RED * a
            p.begin()
            p.dy += 5 * ss(A["N104"], A["N104"] + 3, t) * p.full(p.poly([(242, 545), (345, 545), (345, 1050), (242, 1050)], 20)) * np.sin(p.gx / 16 + t * 3)
            im = shoot(p, t, camera([(0, 566, 330, 760), (s0, 560, 400, 700), (s1, 520, 640, 700), (A["N104"], 400, 740, 640), (A["N104"] + 3.0, 330, 770, 540), (self.dur, 318, 775, 500)], t), smoke=0.5, heat=0.04, sparks=10, gain=0.80)
            im = im * self.side
        return im * max(0.0, dip)


class Suna(Scene):
    words, A, dur = talk("黒い雲", "r", [
        ("N201", ["その夜、弥助は、", "暗い野原に、", "立っていました。"], "r"), ("N202", ["空から、", "熱い砂が、", "ふってきます。"], "l", 0.3), ("N203", ["砂の下で、人が、", "うごいていました。"], "l", 0.8)], tail=2.6)

    def __init__(self):
        super().__init__()
        p = self.p = Pic(MOHON % 44, 1.8, 1.7, [0.56, 0.82, 1.06], (516, 12, 1492, 1052))
        m = np.zeros((60, 70), np.uint8)
        cv2.ellipse(m, (35, 32), (17, 15), 0, 0, 360, 255, -1)
        p.raw[965:1025, 1192:1262] = cv2.inpaint(p.raw[965:1025, 1192:1262].astype(np.uint8), m, 5, cv2.INPAINT_TELEA)  # 体に重なって誤解されそうな小さな炎を消す
        red = p.red(22, 60, 5, 6)
        p.finish()
        P = p.poly
        self.cloud = p.full(P([(480, -40), (1540, -40), (1540, 330), (480, 345)], 24))
        self.flow = (self.cloud * 46, self.cloud * 5, 4.2)
        self.fire = red * p.full(P([(516, 720), (1492, 720), (1492, 1060), (516, 1060)], 12))
        self.men = [(P([(516, 740), (850, 740), (850, 930), (516, 930)], 18), 640, 850), (P([(590, 930), (870, 960), (900, 1060), (590, 1060)], 16), 790, 1040), (P([(735, 890), (960, 890), (960, 1030), (860, 1010), (735, 960)], 14), 930, 960),
                    (P([(970, 810), (1260, 810), (1260, 930), (970, 940)], 14), 1100, 900), (P([(1230, 800), (1450, 800), (1460, 930), (1230, 935)], 14), 1330, 910), (P([(1120, 920), (1400, 920), (1400, 1050), (1120, 1050)], 14), 1270, 1010)]
        self.hands = [(P([(640, 910), (680, 910), (710, 990), (670, 990)], 9), 700, 995), (P([(1400, 800), (1445, 800), (1445, 870), (1400, 870)], 9), 1400, 875), (P([(730, 915), (780, 915), (780, 965), (730, 965)], 8), 785, 950)]
        r = np.random.default_rng(3)
        self.grain = r.random((420, 4))

    def paint(self, t):
        p, A = self.p, self.A
        p.begin()
        gx, gy = p.gx, p.gy
        p.dx += self.cloud * 7 * np.sin(gy / 40 + t * 0.9)
        p.dy += self.cloud * 6 * np.sin(gx / 70 - t * 0.8)
        p.dx += self.fire * (8 * np.sin(gy / 20 + t * 7) + 3 * np.sin(gy / 9 + t * 12))
        crawl = 0.35 + 0.65 * ss(A["N203"] - 0.6, A["N203"] + 0.8, t)
        for i, (m, cx, cy) in enumerate(self.men):
            p.rot(m, cx, cy, crawl * 3.2 * sin(t * 1.5 + i * 1.7))
            p.move(m, crawl * 7 * sin(t * 1.1 + i * 2.3), crawl * 4 * sin(t * 2.2 + i))
        for i, (m, cx, cy) in enumerate(self.hands):
            p.rot(m, cx, cy, crawl * 15 * sin(t * 3.1 + i * 2))
        x, y, w = cam = camera([(0, 1004, 290, 940), (4.4, 1004, 300, 900), (A["N201"] + 1.5, 1010, 400, 900), (A["N202"] - 0.6, 1004, 330, 900), (A["N202"] + 2.4, 1004, 640, 900), (A["N203"] - 0.8, 1000, 700, 860),
                               (A["N203"] + 1.6, 1010, 890, 560), (A["N203"] + 4.2, 1180, 900, 480), (self.dur, 1215, 905, 440)], t)
        im = shoot(p, t, cam, flow=self.flow, smoke=0.5, heat=0.05, sparks=10, glow=(self.fire, [0.05, 0.25, 0.6], 1.4), gain=1.15)
        fall = ss(A["N202"] + 0.2, A["N202"] + 2.0, t)
        if fall > 0:  # 赤く焼けた砂。遠い粒は細くおそく、近い粒は太くはやい
            sp = np.zeros((H // 2, W // 2), F32)
            zoom = 930 / w
            for a, b, c, d in self.grain[:int(420 * fall)]:
                near = 0.5 + 1.3 * d ** 3
                q = (t * (0.45 + 0.5 * near) + b) % 1
                sx = ((a * 1.3 - 0.15 - 0.05 * q - (x - 1004) / w * 0.6) % 1.15 - 0.07) * W / 2
                sy = (q * 1.15 - 0.08) * H / 2
                L = 9 * near * zoom
                cv2.line(sp, (int(sx * 16), int(sy * 16)), (int((sx + L * 0.10) * 16), int((sy - L) * 16)), 0.35 + 0.6 * c, 1 if near < 1.2 else 2, cv2.LINE_AA, 4)
            im = cv2.add(im, up(((sp + 1.2 * cv2.GaussianBlur(sp, (0, 0), 3))[..., None] * np.array([0.05, 0.28, 0.95], F32)).astype(F32)))
        return im


class Usu(Scene):
    words, A, dur = talk("鉄のうす", "l", [
        ("N301", ["鬼が、うすを、", "まわしています。"], "r"), ("N302", ["なにを、", "ひいているのか、", "弥助は、", "きけませんでした。"], "r"), ("N303", ["「おまえは、", "ここではない」"], "r", 1.0), ("N304", ["鬼は、奥を、", "見ました。"], "r", 0.6)], tail=2.2)

    def __init__(self):
        super().__init__()
        p = self.p = Pic(MOHON % 43, 1.55, 1.6, [0.60, 0.84, 1.04], (240, 10, 2194, 1050))
        white = (196, 218, 226)
        p.eye([(561, 508), (566, 506), (570, 508), (575, 511), (580, 516), (580, 520), (576, 524), (570, 525), (564, 522), (561, 516)], (571, 516), 4.4, white)
        p.eye([(601, 520), (603, 515), (609, 510), (614, 510), (619, 512), (621, 517), (619, 521), (613, 524), (607, 524)], (611, 517), 4.4, white)
        red = p.red(45, 85, 5, 7)
        p.finish()
        P = p.poly
        self.blood = red * p.full(P([(560, 745), (1400, 745), (1400, 1055), (560, 1055)], 14))
        self.flow = (np.zeros_like(self.blood), self.blood * 26, 2.0)
        self.mill = P([(778, 500), (790, 370), (840, 320), (1000, 310), (1090, 350), (1115, 480), (1128, 740), (1125, 775), (780, 750)], 16)
        self.beak = P([(870, 150), (960, 120), (1050, 170), (1050, 205), (960, 190), (880, 175)], 9)
        self.head = P([(690, 60), (900, 60), (1050, 150), (1050, 210), (880, 225), (800, 200), (760, 120)], 22)
        self.hand = P([(820, 230), (980, 190), (1000, 360), (915, 370), (830, 300)], 14)
        self.arm = P([(610, 590), (820, 620), (825, 700), (740, 690), (620, 650)], 14)
        self.ape = P([(1140, 660), (1240, 510), (1400, 540), (1590, 680), (1560, 740), (1420, 900), (1300, 850), (1250, 720), (1140, 730)], 26)
        self.apehead = P([(1230, 540), (1330, 525), (1440, 560), (1440, 640), (1330, 670), (1240, 650)], 16)
        self.fan = P([(1780, 720), (1880, 690), (2010, 720), (2170, 810), (1960, 910), (1860, 1010), (1790, 860)], 18)
        self.redhead = P([(1760, 380), (1880, 335), (2000, 380), (1990, 510), (1850, 550), (1770, 500)], 20)
        self.legs = [P([(735 + i * 55, 745), (785 + i * 55, 745), (785 + i * 55, 850), (735 + i * 55, 850)], 8) for i in (0, 1, 2, 7, 8)]
        self.hair = P([(340, 520), (520, 420), (540, 460), (480, 520), (360, 560)], 14)

    def paint(self, t):
        p, A = self.p, self.A
        stop = ss(A["N303"] - 1.3, A["N303"] - 0.6, t)  # 鬼たちの手が止まる
        look, back = ss(A["N303"] - 0.5, A["N303"] - 0.35, t), ss(A["N304"] + 0.9, A["N304"] + 1.05, t)
        p.gaze(0.35 * (1 - look) + 0.05 * look * (1 - back) - 1.5 * back, -0.65 * (1 - look) + 0.05 * look, 0.95 - 0.2 * look)
        p.begin()
        gx, gy = p.gx, p.gy
        T0 = min(t, A["N303"] - 0.9)
        run, w = 1 - stop, sin(T0 * 2.6)
        p.rot(self.mill, 950, 760, 1.3 * w * run)
        p.move(self.mill, 2.2 * sin(t * 31) * run, 1.5 * sin(t * 37) * run)
        p.move(self.arm, 13 * w * run, 0)
        p.move(self.ape, 13 * w * run, 3 * abs(w) * run)
        p.rot(self.apehead, 1420, 640, 4 * sin(T0 * 2.6 + 0.6) * run)
        p.rot(self.head, 740, 160, 2.2 * sin(T0 * 1.7) * run)
        p.rot(self.beak, 880, 165, -6 * max(0, sin(T0 * 5.2)) * run)
        p.move(self.hand, 0, 7 * sin(T0 * 2.6) * run)
        p.rot(self.fan, 1800, 780, 3.5 * sin(T0 * 3.4) * run)
        p.rot(self.redhead, 1880, 520, 2.5 * sin(T0 * 3.4 + 0.5) * run)
        for i, m in enumerate(self.legs):
            p.move(m, 5 * sin(t * 7 + i * 1.7) * run, 3 * sin(t * 9 + i) * run)
        p.move(self.hair, 0, 4 * np.sin(gx / 24 - t * 2.5))
        cam = camera([(0, 1112, 534, 1720), (4.0, 1095, 536, 1680), (A["N301"] + 1.2, 960, 560, 1100), (A["N302"] - 0.4, 960, 580, 1060), (A["N302"] + 1.8, 930, 800, 620), (A["N302"] + 4.4, 1010, 810, 580), (A["N303"] - 0.9, 1010, 800, 580),
                      (A["N303"] + 0.1, 650, 520, 430), (A["N304"] + 0.6, 645, 518, 380), (A["N304"] + 1.6, 640, 518, 370), (self.dur, 430, 480, 380)], t)
        return shoot(p, t, cam, flow=self.flow, smoke=0.5, heat=0.05, sparks=16, gain=1.05 * (1 - 0.65 * ss(self.dur - 1.8, self.dur, t)))


class Asa(Scene):
    """朝。白い紙に線だけの鶏がならび、いっせいにこちらを見る"""
    words, A, dur = talk(None, "l", [
        ("N501", ["目をさますと、", "朝でした。"], "l"), ("N502", ["庭の鶏が、", "鳴いていません。"], "l", 0.8), ("N503", ["みんな、だまって、", "弥助を、", "見ていました。"], "l", 0.8)], start=1.6, tail=2.6)
    # (目のx, 目のy, 大きさ, 左右反転)
    SEATS = [(1580, 500, 1.35, 0), (1180, 420, 1.0, 1), (2060, 560, 1.7, 1), (1330, 960, 2.1, 0), (1880, 1100, 2.5, 0), (730, 980, 1.6, 1)]

    def __init__(self):
        super().__init__()
        src = cv2.imdecode(np.fromfile(J.PIC / (MOHON % 41), np.uint8), 1)[30:1030, 2090:2720]
        paper = cv2.resize(cv2.rotate(src, cv2.ROTATE_90_CLOCKWISE), (2600, 1638), interpolation=cv2.INTER_CUBIC)[:1462].astype(F32)
        line = cv2.imdecode(np.fromfile(J.PIC / (MOHON % 45), np.uint8), 1).astype(F32).mean(2)[14:560, 1790:2180]
        line[0:20, 280:325] = line[24:44, 280:325]
        bg = cv2.GaussianBlur(cv2.dilate(line, np.ones((25, 25))), (0, 0), 14)
        ink = np.clip((bg - line - 9) / 62, 0, 1)
        yy, xx = np.mgrid[0:546, 0:390].astype(F32)
        ink *= np.clip((520 - yy) / 240, 0, 1) * np.clip(xx / 60, 0, 1) * np.clip((389 - xx) / 40, 0, 1)
        self.eyes, layers = [], []
        for ex, ey, k, flip in self.SEATS:
            M = np.float32([[-k if flip else k, 0, ex + (142 * k if flip else -142 * k)], [0, k, ey - 113 * k]])
            layers.append(cv2.warpAffine(ink, M, (2600, 1462), flags=cv2.INTER_CUBIC))
            pts = np.array([(1911, 129), (1914, 126), (1919, 123), (1925, 120), (1931, 118.5), (1937, 120), (1942, 123), (1947, 126), (1945, 131), (1941, 135.5), (1935, 138.5), (1928, 139), (1921, 137), (1915, 133.5)]) - [1790, 14]
            q = pts @ M[:, :2].T + M[:, 2]
            x0, y0 = q.min(0).astype(int) - 6
            x1, y1 = q.max(0).astype(int) + 7
            m = np.zeros((y1 - y0, x1 - x0), np.uint8)
            cv2.fillPoly(m, [np.round((q - [x0, y0]) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
            gy, gx = np.mgrid[y0:y1, x0:x1].astype(F32)
            self.eyes.append(((slice(y0, y1), slice(x0, x1)), cv2.GaussianBlur(m.astype(F32) / 255, (0, 0), 1.2), gx - q[:, 0].mean(), gy - q[:, 1].mean(), k, -1 if flip else 1))
        self.layers = layers
        p = self.p = Pic(MOHON % 41, 1.5, 0.9, [0.86, 0.95, 1.0])
        p.raw, (p.h, p.w), p.bounds = paper, paper.shape[:2], (0, 0, 2600, 1462)
        p.gy, p.gx = np.mgrid[0:p.h // D, 0:p.w // D].astype(F32) * D
        p.finish()
        self.key = None
        self.nod = [p.oval(ex, ey + 40 * k, 150 * k, 170 * k) for ex, ey, k, _ in self.SEATS]

    def paint(self, t):
        p, A = self.p, self.A
        show = tuple(round(ss(A["N502"] - 1.6 + i * 0.45, A["N502"] - 0.2 + i * 0.45, t), 3) for i in range(6))
        T0 = A["N503"] + 0.9  # いっせいに見る
        o, turn = ss(T0 - 0.05, T0 + 0.05, t), ss(T0 + 1.3, T0 + 1.38, t)
        if (show, o, turn) != self.key:
            self.key = (show, o, turn)
            a = np.zeros((p.h, p.w), F32)
            for s, l in zip(show, self.layers):
                if s:
                    a = np.maximum(a, l * s)
            im = p.base * (1 - 0.9 * a)[..., None]
            if o:
                for box, m, x, y, k, side in self.eyes:
                    d = np.sqrt((x - side * -6 * k * (1 - turn)) ** 2 + y ** 2)
                    pupil = np.clip(5.2 * k - d + 0.5, 0, 1)
                    c = np.array([0.45, 0.62, 0.72], F32) * np.clip((y / k + 11) / 13, 0.15, 1)[..., None] * (1 - pupil[..., None]) + 0.01
                    im[box] = im[box] * (1 - (m * o)[..., None]) + c * (m * o)[..., None]
            p.tex = p.soft = im
        p.begin()
        for i, m in enumerate(self.nod):  # 目があくまでは、かすかに首がゆれる。あいたあとは、ぴたりと止まる
            p.move(m, 3 * sin(t * 0.8 + i * 1.3) * (1 - o), 5 * sin(t * 1.1 + i * 2) * (1 - o))
        cam = camera([(0, 1300, 700, 2300), (A["N502"], 1350, 720, 2200), (A["N503"] - 0.6, 1420, 760, 2000), (T0 + 1.2, 1480, 780, 1800), (T0 + 1.6, 1500, 800, 1560), (self.dur, 1560, 840, 1400)], t)
        return shoot(p, t, cam, smoke=0.22, heat=0.0, sparks=0, gain=0.92 - 0.30 * ss(T0, T0 + 1.5, t))


class Owari(Tori):
    words = [(1.2, 1.5 + len(J.voice("N601")) / 44100 + 1.0, ["色がつくのは、", "だれかが、", "見にきたとき", "だけです。"], 64, "l", 110, False, "N601")]
    words.append((words[0][1] + 1.2, words[0][1] + 1.5 + len(J.voice("N602")) / 44100 + 0.9, ["あなたは、", "なにを、", "いじめましたか。"], 78, "r", 110, False, "N602"))
    ASK, QUIET = words[1][0], words[1][1]  # QUIET から、音も字も消え、目だけが残る
    dur = round(QUIET + 3.0, 1)

    def paint(self, t):
        p, Q = self.p, self.QUIET
        q = 0.98 * ss(4.2, self.ASK + 3.5, t)  # 見ているあいだに、また色がつきはじめる
        dark, o, turn = ss(Q - 0.9, Q + 0.3, t), ss(Q + 0.55, Q + 0.62, t), ss(Q + 1.35, Q + 1.45, t)
        q = round(q, 3)
        p.tex = p.soft = self.mix((None if q < 0.02 else q * 0.45, None if q < 0.02 else q * 0.7, None if q < 0.02 else q * 1.25), 0, (o, -6 + 6.5 * turn, -0.5 + turn, 6.2 - 1.6 * turn))
        p.begin()
        x, y, w = cam = camera([(0, 2060, 420, 1300), (self.ASK - 0.4, 1975, 210, 640), (Q, 1950, 150, 420), (self.dur, 1935, 134, 330)], t)
        im = shoot(p, t, cam, smoke=0.5 * (1 - dark), heat=0.0, sparks=0 if dark > 0.5 else 8, gain=0.72 + 0.35 * dark)
        z = w / W
        d = ((hx - W / 2) * z + x - 1930) ** 2 / 27 ** 2 + ((hy - H / 2) * z + y - 129) ** 2 / 17 ** 2
        lit = np.exp(-d ** 1.5) * o
        return cv2.multiply(im, cv2.merge([up((1 - dark * (1 - lit)).astype(F32))] * 3))


SCENES = J.SCENES = {"title": Title, "yasuke": Yasuke, "suna": Suna, "usu": Usu, "tori": Tori, "asa": Asa, "owari": Owari}



def sound(path, names):
    sr, total = 44100, sum(SCENES[k].dur for k in names)
    n = int(total * sr)
    a, T, r = np.zeros(n), np.arange(n) / sr, np.random.default_rng(8)
    start, at = {}, 0.0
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
        if 0 <= i < n:
            a[i:i + len(sig)] += sig[:n - i]

    def drum(t, g):
        x = np.arange(int(1.4 * sr)) / sr
        add(t, g * np.sin(2 * np.pi * (50 * x + 3 * (1 - np.exp(-x * 18)))) * np.exp(-x * 4.2))

    def bell(t, g, f=98):
        x = np.arange(int(9 * sr)) / sr
        add(t, g * sum(k * np.sin(2 * np.pi * f * m * x) * np.exp(-x * d) for m, k, d in ((1, 1, .45), (2.01, .55, .7), (2.74, .4, 1.0), (4.1, .22, 1.6), (5.43, .12, 2.4))) * np.minimum(x / .004, 1))

    a += 0.055 * band(total, 190, 0.8)[:n] * (1 + 0.5 * np.sin(T * 0.7)) + 0.03 * np.sin(2 * np.pi * 55 * T) + 0.025 * np.sin(2 * np.pi * 58.3 * T)
    bell(0.4, 0.13)
    if "tori" in start:
        s, A = start["tori"], Tori.A
        for k in ("N402", "N403", "N404"):  # 色がしみるたび、心臓のように鳴る
            drum(s + A[k] + 0.3, 0.42), drum(s + A[k] + 0.68, 0.26)
        O, F = s + Tori.OPEN, s + Tori.FIRE
        a *= 1 - 0.97 * np.clip((T - O + 1.5) / 0.9, 0, 1) * (T < F)  # 目があく前から火がつくまで、ほとんど無音
        x = np.arange(int(3 * sr)) / sr
        add(O, 0.035 * sum(np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, d in ((1760, 2.0), (2637, 3.0))))
        drum(F, 0.75)
        rest = s + Tori.dur - F
        x = np.arange(int(rest * sr)) / sr
        fire = band(rest, 150, 0.5)[:len(x)] * (1 + 0.45 * np.sin(x * 8) * np.sin(x * 3.1)) * (0.30 + 0.45 * np.exp(-x * 1.4)) * np.minimum(x / 0.05, 1)
        add(F, fire)
        for _ in range(int(rest * 14)):
            c = np.arange(int(0.05 * sr)) / sr
            add(F + r.random() * (rest - 0.3), 0.15 * r.random() * r.standard_normal(len(c)) * np.exp(-c * 160))
        for t0, g in ((F + 0.25, 0.16), (s + A["N407"] - 1.0, 0.10)):  # 鶏の声：低くこもった、人とも鳥ともつかない叫び
            x = np.arange(int(1.9 * sr)) / sr
            f = 210 + 190 * np.sin(np.pi * np.clip(x / 1.5, 0, 1)) ** 0.8 + 9 * np.sin(x * 46)
            ph = 2 * np.pi * np.cumsum(f) / sr
            v = sum(np.sin(ph * m) / m ** 0.8 for m in range(1, 9)) * 0.35 + 0.9 * band(1.9, 900, 0.3)[:len(x)]
            add(t0, g * v * np.minimum(x / 0.05, 1) * np.clip((1.9 - x) / 0.8, 0, 1) * (0.75 + 0.25 * np.sign(np.sin(2 * np.pi * 31 * x))))
        for t0 in (s + A["N406"] + 2.6, s + A["N407"] + 1.0, s + A["N407"] + 2.9):  # ふみつける音
            drum(t0, 0.5)
    slot = lambda k, sig, g: add(start[k], g * sig * np.clip(np.minimum(np.arange(len(sig)), len(sig) - np.arange(len(sig))) / sr / 0.8, 0, 1))
    on = lambda k, line: start[k] + SCENES[k].A[line]
    for k in ("suna", "usu"):
        if k in start:
            drum(start[k], 0.42), drum(start[k] + 0.45, 0.28)
    if "yasuke" in start:
        x = np.arange(int(2.6 * sr)) / sr  # 虫の羽音が、ぶつりと止まる
        t0 = on("yasuke", "N102")
        add(t0 - 1.0, 0.05 * np.sign(np.sin(2 * np.pi * (148 * x + 1.2 * np.sin(x * 11)))) * np.minimum(x / 0.4, 1) * (0.7 + 0.3 * np.sin(x * 17)) * (x < 2.6))
        drum(t0 + 1.6, 0.30)
        for t1 in (0.3, 0.72, 1.7, 2.12):
            drum(on("yasuke", "N104") + t1, 0.30)
    if "suna" in start:
        d = Suna.dur
        x = np.arange(int(d * sr)) / sr
        f = np.clip((x - Suna.A["N202"] - 0.2) / 2.0, 0, 1)
        slot("suna", band(d, 3600, 0.35)[:len(x)] * f * (0.8 + 0.2 * np.sin(x * 2.3)), 0.075)
        slot("suna", band(d, 260, 0.25)[:len(x)] * (1 + 0.6 * np.sin(x * 0.9)), 0.12)
    if "usu" in start:  # 石をひく音。往復ごとにきしむ。「おまえは」の前で止まる
        d = Usu.dur
        x = np.arange(int(d * sr)) / sr
        run = np.clip((Usu.A["N303"] - 0.8 - x) / 0.35, 0, 1)
        w = np.abs(np.cos(x * 2.6))
        slot("usu", band(d, 120, 0.5)[:len(x)] * w * run, 0.42)
        slot("usu", band(d, 900, 0.10)[:len(x)] * w ** 3 * run, 0.07)
        drum(on("usu", "N303") - 0.45, 0.6)
        bell(on("usu", "N304") + 0.9, 0.09, 82)
    if "asa" in start:  # 朝。鶏の声がしない静けさ
        s0, s1, T0 = start["asa"], start["asa"] + Asa.dur, on("asa", "N503") + 0.9
        a *= 1 - 0.75 * np.clip(np.minimum(T - s0, s1 - T) / 0.8, 0, 1)
        x = np.arange(int(4 * sr)) / sr
        for f in (1046, 1318):
            add(s0 + 0.6, 0.02 * np.sin(2 * np.pi * f * x) * np.exp(-x * 1.2))
        drum(T0, 0.75), drum(T0 + 1.3, 0.5)
        x = np.arange(int(3 * sr)) / sr
        add(T0, 0.035 * sum(np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, d in ((1760, 2.0), (1865, 2.0))))
    if "owari" in start:
        bell(start["owari"] + 0.3, 0.13)
        for t1 in (0.0, 0.45, 2.0, 2.45, 4.0, 4.45):
            drum(start["owari"] + Owari.ASK - 1.0 + t1, 0.22)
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
    a = np.tanh(a * 2.15) * 0.79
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
        J.scenes([arg])
    else:
        if mode == "full":
            J.scenes(rest or list(SCENES))
        J.join(arg, rest or list(SCENES))
