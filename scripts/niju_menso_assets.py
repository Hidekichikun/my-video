"""二重面相 MV の素材づくり（src/NijuMenso 用）。
  python scripts/niju_menso_assets.py         … 全部つくり直す
  python scripts/niju_menso_assets.py phase2  … Phase 2 の静止画と小物だけつくり直す
  python scripts/niju_menso_assets.py clips   … 生成動画の有無だけ調べ直す（数秒。書き出しスクリプトが毎回呼ぶ）
photo/二重面相/layers_mv の15レイヤーから public/niju-menso/ を作る。
  layers/  … 余白を切り落とした元レイヤー（位置は src/NijuMenso/layers.ts に書き出す。座標は原画 2048 四方）
  plates/  … 印刷の「版」に分けた顔（紙・ピンクのベタ版＋黒の網点版）、翼の延長、白い切り抜き
  maps/    … インク・修正液の到達時刻マップ（黒いほど早く届く。白=届かない）
  tex/     … 紙の粒子・インクのかすれ・指紋
  stills/  … photo/二重面相/phase2_stills の 02〜05 を「ピンクを抜いた紙の絵（_paper）」と「ピンクの版（_pink）」に分けたもの
  sprites/ … 顔の切り抜き・瞳・行列用の胸像
  clips/   … ここに MP4 を置くと本編が静止画から動画に切り替わる（ファイル名は CLIP_NAMES）
音源は music/二重面相.wav を audio.wav としてコピーする。
"""
import json, re, shutil, sys
from pathlib import Path
import cv2
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "photo/二重面相/layers_mv"
OUT = ROOT / "public/niju-menso"
PAPER = (233, 228, 218)
PINK = (255, 79, 160)
S = 2048
rng = np.random.default_rng(56)
boxes = {}


def read(name):
    im = cv2.imdecode(np.fromfile(SRC / name, np.uint8), cv2.IMREAD_UNCHANGED)
    if im.shape[2] == 3:
        im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    return cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA)


def write(rel, im):
    p = OUT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    if im.ndim == 3:
        im = cv2.cvtColor(im, cv2.COLOR_RGBA2BGRA if im.shape[2] == 4 else cv2.COLOR_RGB2BGR)
    args = [cv2.IMWRITE_JPEG_QUALITY, 92] if p.suffix == ".jpg" else []
    ok, buf = cv2.imencode(p.suffix, im, args)
    assert ok
    buf.tofile(p)


def crop(im, pad=2, thr=4):
    ys, xs = np.where(im[..., 3] > thr)
    x0, x1 = max(0, xs.min() - pad), min(im.shape[1], xs.max() + 1 + pad)
    y0, y1 = max(0, ys.min() - pad), min(im.shape[0], ys.max() + 1 + pad)
    return im[y0:y1, x0:x1], [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]


def save_layer(key, rel, im, offset=(0, 0)):
    c, b = crop(im)
    write(rel, c)
    boxes[key] = {"src": "niju-menso/" + rel, "box": [b[0] + offset[0], b[1] + offset[1], b[2], b[3]]}


def noise(h, w, scale, octaves=4):
    out = np.zeros((h, w), np.float32)
    amp = 1.0
    for o in range(octaves):
        s = max(1.0, scale / 2**o)
        n = rng.standard_normal((int(h / s) + 3, int(w / s) + 3)).astype(np.float32)
        out += amp * cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
        amp *= 0.55
    return (out - out.mean()) / out.std()


# ---------- 1. 元レイヤー ----------
def layers():
    for key, f in {
        "wingL": "02_wing_left", "wingR": "03_wing_right", "coat": "04_black_body",
        "whiteFace": "05_white_face", "whiteNeck": "06_white_neck", "pinkFace": "07_pink_face",
        "pinkNeck": "08_pink_neck", "pinkBody": "09_pink_body", "pinkPaint": "10_pink_paint",
        "shadow": "11_face_shadow", "halo": "12_halo", "grunge": "13_grunge", "frame": "14_frame",
        "typography": "15_typography",
    }.items():
        im = read(f + ".png")
        if key in ("wingL", "wingR"):  # 原画の端で切れた辺をぼかし、外側の延長とつなぐ
            ramp = np.clip(np.arange(S) / 70, 0, 1)
            im[..., 3] = (im[..., 3] * (ramp if key == "wingL" else ramp[::-1])).astype(np.uint8)
        save_layer(key, f"layers/{f}.png", im)
    write("layers/01_background.jpg", read("01_background.jpeg")[..., :3])
    boxes["background"] = {"src": "niju-menso/layers/01_background.jpg", "box": [0, 0, S, S]}
    write("layers/background_16x9.jpg", read("background_16x9.png")[..., :3])


# ---------- 2. 版 ----------
def plates():
    # 顔：4倍に拡大し、ベタ版（紙 / ピンク）と、濃さを網点にした黒版に分ける。寄っても粗が出ない
    for key, f, ink in (("white", "05_white_face", PAPER), ("pink", "07_pink_face", PINK), ("pinkNeck", "08_pink_neck", PINK)):
        im, b = crop(read(f + ".png"), pad=8)
        big = cv2.resize(im, None, fx=4, fy=4, interpolation=cv2.INTER_LANCZOS4).astype(np.float32) / 255
        a = np.clip((cv2.GaussianBlur(big[..., 3], (0, 0), 2.2) - 0.5) * 6 + 0.5, 0, 1)
        lum = big[..., 0] if key != "white" else big[..., :3].mean(2)
        lum = np.where(big[..., 3] > 0.05, lum, 1)
        lum = np.clip(lum + 0.9 * (lum - cv2.GaussianBlur(lum, (0, 0), 7)), 0, 1)
        dens = np.clip((0.90 - lum) / 0.80, 0, 1) ** 1.05
        h, w = dens.shape
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        th, cell = np.deg2rad(45 if key == "white" else 22), 15.0
        u, v = (xx * np.cos(th) + yy * np.sin(th)) / cell, (-xx * np.sin(th) + yy * np.cos(th)) / cell
        spot = 0.5 + 0.25 * (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v))
        k = np.clip((dens - (1 - spot) * 0.92 - 0.03) * 9 + 0.5, 0, 1) * (dens > 0.02)
        k = np.maximum(k, np.clip((dens - 0.80) * 12, 0, 1)) * a
        tex = 1 + 0.028 * noise(h, w, 60, 5) + 0.02 * rng.standard_normal((h, w))
        base = np.dstack([np.clip(np.array(ink, np.float32) * tex[..., None], 0, 255), a * 255]).astype(np.uint8)
        kk = np.dstack([np.full((h, w), 20), np.full((h, w), 17), np.full((h, w), 18), k * 255]).astype(np.uint8)
        write(f"plates/{key}_base.png", base)
        write(f"plates/{key}_k.png", kk)
        for part in ("base", "k"):
            boxes[f"{key}Big_{part}"] = {"src": f"niju-menso/plates/{key}_{part}.png", "box": b}

    # 顔のない白い切り抜き：白い顔＋首＋胴体の輪郭を紙の白でベタにする。ハサミの跡のように角を少し立てる
    a = np.zeros((S, S), np.float32)
    for f in ("04_black_body", "05_white_face", "06_white_neck"):
        a = np.maximum(a, read(f + ".png")[..., 3].astype(np.float32) / 255)
    a = cv2.morphologyEx((a > 0.4).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((41, 41)))
    cs, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    m = np.zeros((S, S), np.uint8)
    c = max(cs, key=cv2.contourArea)
    cv2.fillPoly(m, [cv2.approxPolyDP(c, 4.5, True)], 255, cv2.LINE_AA)
    n = noise(S, S, 220, 6)
    tex = 1 + 0.022 * n + 0.016 * rng.standard_normal((S, S))
    g = read("13_grunge.png")[..., 3].astype(np.float32) / 255
    rgb = np.array(PAPER, np.float32) * (tex * (1 - 0.35 * g))[..., None]
    save_layer("cutout", "plates/cutout_white.png", np.dstack([np.clip(rgb, 0, 255), m]).astype(np.uint8))

    # 翼の延長：原画の端で切れている翼の外側を、同じ翼の拡大コピーで継ぐ（16:9 に広げたときに使う）
    def extend(name, src_pt, dst_pt, scale, rot, key):
        im = read(name)
        M = cv2.getRotationMatrix2D(src_pt, rot, scale)
        off = 1400
        M[0, 2] += dst_pt[0] - src_pt[0] + off
        M[1, 2] += dst_pt[1] - src_pt[1] + 500
        big = cv2.warpAffine(im, M, (S + 2 * off, S + 1000), flags=cv2.INTER_LINEAR)
        save_layer(key, f"plates/{key}.png", big, (-off, -500))

    extend("02_wing_left.png", (640, 860), (20, 530), 1.6, -3, "wingLOuter")
    extend("03_wing_right.png", (1460, 700), (2035, 70), 1.7, 2, "wingROuter")


# ---------- 3. 到達時刻マップ ----------
def march(cost, seeds, down=1.0):
    """cost の高い所ほど遅れて届く。down<1 で下向きに垂れやすい"""
    h, w = cost.shape
    idx = np.arange(h * w).reshape(h, w)
    r, c, d = [], [], []
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
        ys, xs = slice(max(0, -dy), h - max(0, dy)), slice(max(0, -dx), w - max(0, dx))
        yt, xt = slice(max(0, dy), h - max(0, -dy)), slice(max(0, dx), w - max(0, -dx))
        k = np.hypot(dx, dy) * (down if dy > 0 else 1.0 if dy == 0 else 1.25)
        r.append(idx[ys, xs].ravel()); c.append(idx[yt, xt].ravel())
        d.append(((cost[ys, xs] + cost[yt, xt]) / 2 * k).ravel())
    g = coo_matrix((np.concatenate(d), (np.concatenate(r), np.concatenate(c))), shape=(h * w, h * w)).tocsr()
    return dijkstra(g, indices=np.flatnonzero(seeds), min_only=True).reshape(h, w).astype(np.float32)


def splatter(t, n, src, spread, gain):
    h, w = t.shape
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    for _ in range(n):
        ang, dist = rng.uniform(-np.pi, np.pi), rng.exponential(spread)
        sx, sy = src[rng.integers(len(src))]
        x, y = sx + np.cos(ang) * dist, sy + np.sin(ang) * dist * 0.7
        rad = rng.exponential(2.4) + 0.5
        d = np.hypot((xx - x) * rng.uniform(0.7, 1.2), (yy - y) * rng.uniform(0.7, 1.2))
        d = d + (d < rad * 2) * noise(h, w, 9, 1) * 0.35 if rad > 4 else d
        t = np.minimum(t, np.where(d < rad, dist * gain + d * 2, 1e9))
    return t


def finish(rel, t, size, tmax, fine=0.012):
    t = np.clip(t / tmax, 0, 1.2)
    t = cv2.resize(t, size, interpolation=cv2.INTER_CUBIC)
    h, w = t.shape
    t = t + fine * noise(h, w, 12, 3)
    write(rel, (np.clip(t, 0, 1) * 254 + (t >= 1)).clip(0, 255).astype(np.uint8))


def art2map(x, y, w=640, h=360):
    k = 1080 / S * w / 1920
    return (x - S / 2) * k + w / 2, (y - S / 2) * k + h / 2


def maps():
    # 画面全体（16:9）のインク：ピンクの体の線から噴き出す
    h, w = 360, 640
    seeds = np.zeros((h, w), np.uint8)
    line = [art2map(*p) for p in ((1240, 520), (1260, 800), (1430, 1050), (1560, 1450), (1700, 2040))]
    cv2.polylines(seeds, [np.int32(line)], False, 1, 2)
    cost = np.exp(0.95 * noise(h, w, 46, 5))
    streak = cv2.resize(rng.standard_normal((1, w // 3)).astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
    cost *= np.exp(0.5 * streak)
    t = march(cost, seeds, 0.55)
    t = splatter(t, 420, line, 62, 0.42)
    finish("maps/ink_burst.png", t, (1920, 1080), np.percentile(t, 90))

    # 4分割の溝からにじむインク（1:1）
    h = w = 420
    seeds = np.zeros((h, w), np.uint8)
    seeds[h // 2, 8:-8] = 1
    seeds[8:-8, w // 2] = 1
    t = march(np.exp(1.0 * noise(h, w, 34, 5)), seeds, 0.6)
    t = splatter(t, 120, [(w / 2, y) for y in range(20, 400, 20)] + [(x, h / 2) for x in range(20, 400, 20)], 16, 0.7)
    finish("maps/ink_gutter.png", t, (1260, 1260), np.percentile(t, 92))

    # 修正液・消しゴム：ジグザグに塗る順番がそのまま時刻になる
    def stroke(rel, pts, radius, size, warp=5, bristle=0.05, dry=0.0):
        w, h = size
        p = np.array(pts, np.float32)
        seg = np.hypot(*np.diff(p, axis=0).T)
        L = np.concatenate([[0], np.cumsum(seg)])
        n = int(L[-1] / 3)
        s = np.linspace(0, L[-1], n)
        X, Y = np.interp(s, L, p[:, 0]), np.interp(s, L, p[:, 1])
        t = np.full((h, w), 2.0, np.float32)
        for i in range(n - 1, -1, -1):
            r = radius * (1 + 0.10 * np.sin(i * 0.11) + 0.05 * np.sin(i * 0.37))
            cv2.circle(t, (int(X[i]), int(Y[i])), int(r), float(s[i] / L[-1] * 0.92), -1)
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        t = cv2.remap(t, xx + warp * noise(h, w, 40, 5), yy + warp * noise(h, w, 40, 5), cv2.INTER_LINEAR, borderValue=2.0)
        st = cv2.resize(rng.standard_normal((h // 3, w // 90)).astype(np.float32), (w, h), interpolation=cv2.INTER_LINEAR)
        t = t + bristle * np.abs(st)
        if dry:  # かすれ：毛の筋に沿って塗り残す
            t = np.where((st > 2.1 - dry) & (t > 0.12), 1.2, t)
        finish(rel, t, size, 1.0, 0.004)

    stroke("maps/fluid_a.png", [(1180, 60), (420, 120), (1200, 230), (380, 320), (1220, 430), (400, 520), (1160, 620), (460, 690)], 74, (1500, 760), dry=0.7)
    stroke("maps/fluid_b.png", [(120, 110), (1320, 190), (160, 330), (1360, 430), (180, 560), (1300, 650)], 88, (1500, 760), dry=0.6)
    stroke("maps/eraser.png", [(60, 60), (640, 130), (80, 210), (660, 290), (70, 370), (640, 460), (90, 540), (620, 610)], 52, (720, 680), warp=7, bristle=0.09, dry=0.9)


# ---------- 4. 紙の質感 ----------
def textures():
    n = 1024
    g = rng.standard_normal((n, n)).astype(np.float32)
    g = 0.7 * g + 0.9 * cv2.GaussianBlur(np.tile(g, (3, 3)), (0, 0), 1.1)[n:2 * n, n:2 * n] * 2.5
    write("tex/grain.png", np.clip(128 + 30 * g, 0, 255).astype(np.uint8))
    # かすれ（文字・スタンプの mask-image 用。透明＝インクが乗らなかった所）
    fine = cv2.GaussianBlur(rng.standard_normal((n, n)).astype(np.float32), (0, 0), 1.0)
    fine /= fine.std()
    broad = noise(n, n, 260, 3)
    a = np.clip((fine + 2.35 - 0.55 * np.clip(broad, 0, 3)) * 3, 0, 1)
    write("tex/wear.png", np.dstack([np.full((n, n, 3), 255, np.uint8), (a * 255).astype(np.uint8)]))


# ---------- 5. Phase 2 の静止画 ----------
P2 = ROOT / "photo/二重面相/phase2_stills"
PLATE_PINK = (255, 90, 190)  # 紙の上に乗算で刷ると PALETTE.pink になる色


def read2(name, k=2):
    im = cv2.imdecode(np.fromfile(P2 / name, np.uint8), cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32)
    im = cv2.resize(im, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4)
    return np.clip(im + 0.55 * (im - cv2.GaussianBlur(im, (0, 0), 1.6 * k)), 0, 255)


def rgba(rgb, a):
    rgb = np.broadcast_to(np.array(rgb, np.float32), a.shape + (3,)) if np.ndim(rgb) == 1 else rgb
    return np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).astype(np.uint8)


def biggest(mask):
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    out = np.zeros(mask.shape, np.uint8)
    cv2.drawContours(out, [max(cs, key=cv2.contourArea)], -1, 1, -1)
    return out


def full_wings():
    """白背景の翼ペアを左右に分け、原画（2048 四方）の肩の位置に合わせる。端まで全部入っているので枠の外へ広げても切れない"""
    k, scale, root, joint = 3, 2.72, (672, 440), (1040, 1010)
    im = read2("01_wings_full_pair.png", k)
    lum = im.mean(2)
    a = np.clip((226 - lum) / 90, 0, 1)
    solid = biggest(cv2.morphologyEx((lum < 170).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))))
    a = a * cv2.GaussianBlur(cv2.dilate(solid, np.ones((13, 13))).astype(np.float32), (0, 0), 2)  # 離れた染みと薄い汚れを落とす
    rgb = np.clip((im - 236 * (1 - a[..., None])) / np.maximum(a[..., None], 0.2), 14, 120)
    x = np.arange(im.shape[1]) / k
    for key, m in (("wingFL", np.clip((694 - x) / 12, 0, 1)), ("wingFR", np.clip((x - 650) / 12, 0, 1))):
        c, b = crop(rgba(rgb, a * m))
        write(f"plates/{key}.png", c)
        boxes[key] = {"src": f"niju-menso/plates/{key}.png", "box": [round(joint[0] + (b[0] / k - root[0]) * scale), round(joint[1] + (b[1] / k - root[1]) * scale), round(b[2] / k * scale), round(b[3] / k * scale)]}


def stills():
    paper = np.array(PAPER, np.float32)
    for key, f in (("02", "02_two_faces_front"), ("03", "03_bridge_pink_profile"), ("04", "04_bridge_white_tear"), ("05", "05_final_unified_face")):
        im = read2(f + ".png")
        p = np.clip((im[..., 0] - im[..., 1] - 26) / 70, 0, 1)
        p = cv2.GaussianBlur(p, (0, 0), 0.8)
        K = np.clip(im[..., :1] / 246, 0, 1)
        base = im * (1 - p[..., None]) + paper * K * p[..., None]
        if key == "04":  # 涙は流れるまで見せない。頬に残る薄い跡を、まわりの紙の色で埋める
            h, w = p.shape
            yy, xx = np.mgrid[0:h, 0:w] / 2
            trace = (cv2.GaussianBlur(im[..., 0] - im[..., 1], (0, 0), 1.2) > 14) & (xx > 536) & (xx < 584) & (yy > 262) & (yy < 432)
            trace = cv2.dilate(trace.astype(np.uint8), np.ones((7, 7)))
            base = cv2.inpaint(np.clip(base, 0, 255).astype(np.uint8), trace, 5, cv2.INPAINT_TELEA).astype(np.float32)
        write(f"stills/{key}_paper.jpg", np.clip(base, 0, 255).astype(np.uint8))
        write(f"stills/{key}_pink.png", rgba(PLATE_PINK, p))
        L = im.mean(2)
        if key == "03":  # 闇から浮かべるための人物だけの版
            write("stills/03_figure.png", rgba(PINK, p * K[..., 0] ** 1.1))
        if key in ("02", "05"):  # 地色をピンクに刷り替えた版（ピンク100%の画面に、紙の顔と黒い翼だけが残る）
            keep = np.clip((L - 118) / 30, 0, 1) * (1 - p)
            keep = np.maximum(keep, cv2.GaussianBlur(biggest(cv2.morphologyEx((keep > 0.5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25)))).astype(np.float32), (0, 0), 2))
            ink = np.clip((L - 34) / 34, 0, 1)[..., None]
            flat = np.array((20, 17, 19), np.float32) * (1 - ink) + np.array(PINK, np.float32) * ink
            write(f"stills/{key}_onpink.jpg", np.clip(flat * (1 - keep[..., None]) + im * keep[..., None], 0, 255).astype(np.uint8))
        if key == "02":  # 正面を向いた2つの顔の切り抜きと、白い顔の白目に刷る瞳
            h, w = L.shape
            yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / 2
            # 2つの顔が接する側は輪郭を手で決め、外側は絵の明るさから拾う
            poly = lambda pts: cv2.fillPoly(np.zeros((h, w), np.uint8), [np.int32(np.array(pts) * 2)], 1)
            el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
            wp = poly([(528, 138), (696, 138), (711, 168), (713, 205), (706, 246), (701, 292), (694, 328), (676, 356), (650, 369), (604, 353), (557, 331), (528, 336)])
            white = biggest(wp & (cv2.morphologyEx(((L > 105) & (p < 0.25)).astype(np.uint8) & wp, cv2.MORPH_CLOSE, el(27)) | poly([(600, 170), (713, 160), (701, 292), (676, 358), (604, 353)])))
            pp = poly([(704, 146), (858, 146), (858, 340), (800, 396), (790, 430), (706, 430), (700, 380), (704, 300)])
            pk = biggest(pp & (cv2.morphologyEx((p > 0.4).astype(np.uint8) & pp, cv2.MORPH_CLOSE, el(31)) | poly([(712, 176), (780, 160), (790, 380), (740, 400), (706, 380), (704, 300)])))
            for name, m in (("w02", white), ("p02", pk)):
                c, b = crop(rgba(im, cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.4)))
                write(f"sprites/{name}.png", c)
                boxes[name] = {"src": f"niju-menso/sprites/{name}.png", "box": [v / 2 for v in b]}
            iris = np.zeros((h, w, 4), np.float32)
            for ex, ey in ((598, 283), (671, 284)):
                sclera = ((L > 170) & (np.hypot(xx - ex, (yy - ey) * 1.5) < 21)).astype(np.uint8)
                n, lab, st, _ = cv2.connectedComponentsWithStats(sclera)
                sclera = cv2.GaussianBlur((lab == 1 + np.argmax(st[1:, 4])).astype(np.float32), (0, 0), 1)
                d = np.hypot(xx - ex, yy - ey)
                col = np.where((d < 3.6)[..., None], (20, 17, 19), np.where((d > 8.2)[..., None], (150, 20, 84), PINK)).astype(np.float32)
                col = np.where((np.hypot(xx - ex + 3, yy - ey + 3) < 1.7)[..., None], (255, 240, 246), col)
                a = np.clip((10 - d) * 2, 0, 1) * np.clip(sclera * 1.3, 0, 1)
                iris = np.where((a > iris[..., 3])[..., None], np.dstack([col, a]), iris)
            c, b = crop(rgba(iris[..., :3], iris[..., 3]))
            write("sprites/iris02.png", c)
            boxes["iris02"] = {"src": "niju-menso/sprites/iris02.png", "box": [v / 2 for v in b]}


def props():
    # 人型の空白：ピンクの版（体・首・顔）が抜けた跡。紙の地のまま何も刷られていない
    a = np.zeros((S, S), np.float32)
    for f in ("07_pink_face", "08_pink_neck", "09_pink_body"):
        a = np.maximum(a, read(f + ".png")[..., 3].astype(np.float32) / 255)
    a = cv2.GaussianBlur(cv2.morphologyEx((a > 0.4).astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))).astype(np.float32), (0, 0), 1.2)
    tex = 1 + 0.025 * noise(S, S, 180, 6) + 0.02 * rng.standard_normal((S, S))
    save_layer("void", "plates/void.png", rgba(np.array(PAPER, np.float32) * tex[..., None], a))

    # 行列・刷り見本用の胸像（小さく何枚も並べるため、1枚に焼いておく）
    def over(dst, name):
        im = read(name).astype(np.float32) / 255
        al = im[..., 3:]
        dst[..., :3] = im[..., :3] * al + dst[..., :3] * (1 - al)
        dst[..., 3:] = al + dst[..., 3:] * (1 - al)
    bust = np.zeros((S, S, 4), np.float32)
    for f in ("04_black_body", "06_white_neck", "05_white_face"):
        over(bust, f + ".png")
    c = (np.clip(bust, 0, 1) * 255).astype(np.uint8)[260:1500, 440:1660]
    write("sprites/bust.png", cv2.resize(c, None, fx=0.6, fy=0.6, interpolation=cv2.INTER_AREA))
    kv = cv2.imdecode(np.fromfile(ROOT / "photo/二重面相/二重面相_KV.png", np.uint8), cv2.IMREAD_COLOR)[..., ::-1]
    write("sprites/kv.jpg", cv2.resize(kv, (720, 720), interpolation=cv2.INTER_AREA))

    # 1滴のにじみ（中心から外へ）
    h = w = 420
    seeds = np.zeros((h, w), np.uint8)
    cv2.circle(seeds, (w // 2, h // 2), 3, 1, -1)
    t = march(np.exp(0.8 * noise(h, w, 40, 5)), seeds, 0.8)
    t = splatter(t, 70, [(w / 2, h / 2)], 46, 0.9)
    finish("maps/ink_drop.png", t, (1000, 1000), np.percentile(t, 80))

    # 指紋（渦の線を雑音でゆがめる）
    h, w = 900, 660
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    x, y = (xx - w / 2) / (w / 2), (yy - h * 0.46) / (h / 2)
    r = np.sqrt((x * 1.05) ** 2 + (y * 0.92 + 0.22 * x * x) ** 2) + 0.045 * np.arctan2(y, x) / np.pi
    line = np.sin(2 * np.pi * (r * 13 + 0.16 * noise(h, w, 150, 2)))
    shape = np.clip((1 - np.hypot(x / 0.93, (yy - h / 2) / (h / 2) / 0.95)) * 9 + 0.12 * noise(h, w, 24, 3), 0, 1)
    press = np.clip(0.9 + 0.3 * noise(h, w, 130, 4), 0, 1)
    write("tex/fingerprint.png", rgba(PINK, np.clip(line * 2.4 + 0.9, 0, 1) * shape * press * np.clip(1.5 + 0.6 * noise(h, w, 3, 1), 0, 1)))


# ---------- 6. 生成動画の差し替え口 ----------
CLIP_NAMES = ("clip_02_two_faces_front", "clip_03_bridge_pink_breath", "clip_04_bridge_white_tear", "clip_06_final_unified")
LAYERS_TS = ROOT / "src/NijuMenso/layers.ts"
CLIPS_HEAD = "// 生成動画（public/niju-menso/clips/）。null のうちは Phase 2 の静止画で描く。"


def clips_ts():
    (OUT / "clips").mkdir(parents=True, exist_ok=True)
    rows = ""
    for name in CLIP_NAMES:
        f = OUT / "clips" / f"{name}.mp4"
        info = "null"
        if f.exists():
            c = cv2.VideoCapture(str(f))
            n, fps = c.get(cv2.CAP_PROP_FRAME_COUNT), c.get(cv2.CAP_PROP_FPS)
            if n > 0 and fps > 0:
                info = json.dumps({"src": f"niju-menso/clips/{name}.mp4", "dur": round(n / fps, 3)})
            else:
                print("読めない動画なので静止画のままにする:", f)
        print(f"{name}: {info}")
        rows += f"  {name}: {info},\n"
    return (CLIPS_HEAD + "python scripts/niju_menso_assets.py clips で調べ直す\n"
            "export type Clip = { src: string; dur: number };\n"
            f"export const CLIPS: Record<{' | '.join(repr(n) for n in CLIP_NAMES)}, Clip | null> = {{\n{rows}}};\n")


def write_ts():
    rows = "".join(f"  {k}: {json.dumps(v)},\n" for k, v in boxes.items())
    LAYERS_TS.write_text(
        "// scripts/niju_menso_assets.py が書き出す。手で直さない。box = [x, y, 幅, 高さ]（原画 2048 四方の座標。w02・p02・iris02 は 1344x756 の座標）\n"
        "export const LAYERS = {\n" + rows + "} as const;\n\nexport type LayerFile = keyof typeof LAYERS;\n\n" + clips_ts(), encoding="utf-8")


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    sys.stdout.reconfigure(encoding="utf-8")
    if mode == "clips":
        old = LAYERS_TS.read_text(encoding="utf-8")
        new = old.split(CLIPS_HEAD)[0] + clips_ts()
        if new != old:
            LAYERS_TS.write_text(new, encoding="utf-8")
        sys.exit()
    if mode == "all":
        layers(); plates(); maps(); textures()
        shutil.copyfile(ROOT / "music/二重面相.wav", OUT / "audio.wav")
    else:  # 前に書き出した位置を引き継ぐ
        for k, v in re.findall(r"^  (\w+): (\{\"src\".*\}),$", LAYERS_TS.read_text(encoding="utf-8").split("export type")[0], re.M):
            boxes[k] = json.loads(v)
    full_wings(); stills(); props(); write_ts()
    print(len(boxes), "layers")
