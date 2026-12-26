# 世界はまだ途中 MV「スケッチブック方式」の試作（サビ1）
# 鉛筆の線画 → 色がじわっと塗られる。カットの頭でページがめくれる。「ドン」で一気に色がつく。
# 使い方: python scripts/sekai_sketchbook_test.py [開始秒] [終了秒] [出力ファイル]
import json, math, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public', 'sekai-mada-tochu')
W, H, FPS = 1920, 1080, 30
HITS = [59.52, 71.92, 125.73, 137.57, 217.4]
CHORUS = [(59.52, 83.76), (125.73, 149.36), (205.42, 237.84)]
FONT = os.path.join(ROOT, 'public', 'fonts', 'ShipporiMincho-SemiBold.ttf')

# ページの配置
PW, PH = 1640, 1040
PX, PY = (W - PW) // 2, 22
IX, IY, IW, IH = 60, 66, 1520, 855          # ページ内の絵の場所
CAP_Y = PY + IY + IH + 64                    # 歌詞の行（ページ下の余白）
FLIP = 0.30                                  # ページをめくる時間（秒）

# 色が広がりはじめる場所（絵の中の割合）。ミチや見せ場のあたり
ORIGIN = {'c11': (0.5, 0.6), 'c12': (0.47, 0.55), 'c13': (0.5, 0.45), 'c14': (0.72, 0.4),
          'c15': (0.38, 0.45), 'c16': (0.3, 0.62), 'c17': (0.5, 0.35), 'c18': (0.6, 0.45),
          'c19': (0.8, 0.42), 'c20': (0.5, 0.6)}

clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
def ease_out(x): x = clamp(x); return 1 - (1 - x) ** 3
def ease_io(x): x = clamp(x); return x * x * (3 - 2 * x)
def in_chorus(t): return any(a <= t < b for a, b in CHORUS)

CUTS = json.load(open(os.path.join(ROOT, 'src', 'SekaiMadaTochu', 'cuts.json'), encoding='utf-8'))['cuts']
CUTS = [c for c in CUTS if c['id'].startswith('c')]
for i, c in enumerate(CUTS):
    c['end'] = CUTS[i + 1]['start'] if i + 1 < len(CUTS) else 267.96

# 歌詞（LRC）
LYR = []
for line in open(os.path.join(ROOT, 'lyrics', '世界はまだ途中.lrc'), encoding='utf-8'):
    m = re.match(r'\[(\d+):(\d+\.\d+)\](.*)', line.strip())
    if m and m.group(3).strip():
        LYR.append({'t': int(m.group(1)) * 60 + float(m.group(2)), 'text': m.group(3).strip()})
for i, l in enumerate(LYR):
    nxt = LYR[i + 1]['t'] if i + 1 < len(LYR) else l['t'] + 4
    l['end'] = min(nxt - 0.05, l['t'] + 6)

rng = np.random.default_rng(3)
def smooth_noise(h, w, sigma, seed):
    r = np.random.default_rng(seed).standard_normal((h // 4 + 1, w // 4 + 1)).astype(np.float32)
    r = cv2.GaussianBlur(r, (0, 0), sigma / 4)
    r = cv2.resize(r, (w, h), interpolation=cv2.INTER_CUBIC)
    return r / (np.abs(r).max() + 1e-6)

# ---------- 机とページの土台 ----------
PAPER = np.array([226, 238, 245], np.float32)   # BGR（あたたかい白）
grain = smooth_noise(PH, PW, 2, 11) * 0.5 + smooth_noise(PH, PW, 40, 12) * 0.5
PAGE_BLANK = np.clip(PAPER[None, None] * (1 + 0.025 * grain[..., None]), 0, 255)

def make_desk():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    base = np.array([62, 84, 108], np.float32)   # 木の机っぽい茶色
    wood = smooth_noise(H, W, 6, 5)
    stripes = 0.5 + 0.5 * np.sin(yy / 9 + wood * 6)
    f = base[None, None] * (0.85 + 0.15 * stripes[..., None])
    rad = np.hypot(xx - W / 2, yy - H / 2) / math.hypot(W / 2, H / 2)
    f *= (1 - 0.45 * rad ** 2)[..., None]
    # ページの影
    sh = np.zeros((H, W), np.float32)
    cv2.rectangle(sh, (PX + 10, PY + 18), (PX + PW + 10, PY + PH + 18), 1.0, -1)
    sh = cv2.GaussianBlur(sh, (0, 0), 16)
    f *= (1 - 0.55 * sh)[..., None]
    return f
DESK = make_desk()

# 絵の場所のふち（紙になじむようにぼかす）
def rect_fade(h, w, m):
    a = np.ones((h, w), np.float32)
    a = cv2.copyMakeBorder(a[m:-m, m:-m], m, m, m, m, cv2.BORDER_CONSTANT, value=0)
    a = cv2.GaussianBlur(a, (0, 0), m / 2.2)
    return a
EDGE = rect_fade(IH, IW, 34)
EDGE_N = np.clip(EDGE + 0.25 * smooth_noise(IH, IW, 10, 21) * (1 - EDGE) * EDGE * 4, 0, 1)

# ---------- 絵の準備 ----------
_cache = {}
def prep(cid):
    if cid in _cache: return _cache[cid]
    img = cv2.imread(os.path.join(PUB, 'stills', cid + '.png'))
    img = cv2.resize(img, (IW, IH), interpolation=cv2.INTER_AREA).astype(np.float32)
    g = cv2.cvtColor(img.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32)
    inv = 255 - g
    bl = cv2.GaussianBlur(inv, (0, 0), 5)
    dodge = np.clip(g * 255 / (256 - bl), 0, 255) / 255
    lines = dodge ** 2.2
    tone = 0.82 + 0.18 * (g / 255)
    pen = np.clip(lines * tone, 0, 1)
    paper = PAGE_BLANK[IY:IY + IH, IX:IX + IW]
    pencil = paper * pen[..., None]
    color = img * (0.94 + 0.06 * (grain[IY:IY + IH, IX:IX + IW, None] + 1) / 2)
    # 絵のふちは紙の色にとける
    e = EDGE_N[..., None]
    pencil = paper * (1 - e) + pencil * e
    ox, oy = ORIGIN.get(cid, (0.5, 0.5))
    yy, xx = np.mgrid[0:IH, 0:IW].astype(np.float32)
    d = np.hypot((xx - ox * IW) / IW * 1.6, (yy - oy * IH) / IH)
    d = d / d.max()
    field = d + 0.13 * smooth_noise(IH, IW, 22, hash(cid) % 1000) + 0.05 * smooth_noise(IH, IW, 5, hash(cid) % 777)
    _cache[cid] = (pencil, color, field, e)
    return _cache[cid]

def paint(cid, p):
    """p=0：鉛筆だけ、p=1：全部色。水彩のにじむふち付き"""
    pencil, color, field, e = prep(cid)
    if p <= 0: return pencil
    x = p * 1.35 - field
    m = np.clip(x / 0.07, 0, 1)
    rim = np.exp(-((x - 0.02) / 0.025) ** 2) * (1 - p) ** 0.5 * 0.22
    m3 = (m * e[..., 0])[..., None]
    out = pencil * (1 - m3) + color * m3
    out *= (1 - rim)[..., None]
    return out

# ---------- 文字 ----------
_txt = {}
def text_img(s, size, color=(60, 62, 70)):
    k = (s, size, color)
    if k in _txt: return _txt[k]
    f = ImageFont.truetype(FONT, size); sp = 4
    ws = [f.getlength(ch) for ch in s]; tw = int(sum(ws) + sp * (len(s) - 1)) + 40; th = int(size * 1.5) + 20
    im = Image.new('RGBA', (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 20
    for ch, w in zip(s, ws):
        d.text((x, 10), ch, font=f, fill=color + (255,)); x += w + sp
    a = np.array(im).astype(np.float32)
    _txt[k] = (a[..., :3][..., ::-1].copy(), a[..., 3] / 255.0)
    return _txt[k]

def draw_lyric(fr, t, page_alpha_fn=None):
    for l in LYR:
        if l['t'] - 0.05 <= t < l['end']:
            rgb, al = text_img(l['text'], 54 if in_chorus(l['t']) else 48)
            h, w = al.shape
            dur = min(0.9, 0.12 + 0.06 * len(l['text']))
            rv = ease_out((t - l['t'] + 0.05) / dur) * (w + 60) - 30      # 左から書いていく
            cols = np.arange(w, dtype=np.float32)
            mask = np.clip((rv - cols) / 30, 0, 1)[None, :]
            op = clamp((l['end'] - t) / 0.3)
            a = (al * mask * op * 0.92)[..., None]
            x = W // 2 - w // 2; y = CAP_Y - h // 2
            reg = fr[y:y + h, x:x + w]
            fr[y:y + h, x:x + w] = reg * (1 - a) + rgb * a
            break

# ---------- リング ----------
def draw_rings(fr):
    n = 28
    for k in range(n):
        x = int(PX + 70 + k * (PW - 140) / (n - 1))
        cv2.circle(fr, (x, PY + 22), 9, (40, 40, 44), -1, cv2.LINE_AA)
        cv2.ellipse(fr, (x, PY + 10), (8, 22), 0, 180, 360, (95, 95, 100), 5, cv2.LINE_AA)
        cv2.ellipse(fr, (x - 1, PY + 9), (7, 21), 0, 200, 300, (210, 210, 215), 2, cv2.LINE_AA)

# ---------- 1ページ ----------
def page_layer(cid, p, flash=0.0):
    pg = PAGE_BLANK.copy()
    art = paint(cid, p)
    if flash > 0:
        art = art + (255 - art) * flash
    pg[IY:IY + IH, IX:IX + IW] = art
    return pg

def put_page(fr, pg, dark=0.0):
    fr[PY:PY + PH, PX:PX + PW] = pg * (1 - dark)

def put_flipping(fr, pg, th):
    """上のリングを軸に、ページが手前にめくれ上がる"""
    c, s = math.cos(th), math.sin(th)
    if c <= 0.01: return
    src = np.float32([[0, 0], [PW, 0], [PW, PH], [0, PH]])
    spread = 70 * s
    by = PY + PH * c
    dst = np.float32([[PX, PY], [PX + PW, PY], [PX + PW + spread, by], [PX - spread, by]])
    M = cv2.getPerspectiveTransform(src, dst)
    shade = pg * (1 - 0.35 * s) + 20 * s
    warped = cv2.warpPerspective(shade.astype(np.float32), M, (W, H), flags=cv2.INTER_LINEAR)
    mask = cv2.warpPerspective(np.ones((PH, PW), np.float32), M, (W, H), flags=cv2.INTER_LINEAR)[..., None]
    # めくれたページの下に落ちる影
    shm = cv2.GaussianBlur(mask[..., 0], (0, 0), 20)[..., None]
    fr *= (1 - 0.3 * s * shm)
    fr[:] = fr * (1 - mask) + warped * mask

# ---------- タイムライン ----------
def cut_at(t):
    for i, c in enumerate(CUTS):
        if c['start'] <= t < c['end']: return i
    return len(CUTS) - 1

def progress(c, t):
    """そのページの色の進み具合"""
    dt = t - c['start']
    hit = any(abs(c['start'] - h) < 0.05 for h in HITS)
    if hit:
        return ease_out(dt / 0.28)
    ch = in_chorus(c['start'])
    hold, spread = (0.25, 1.5) if ch else (0.7, 2.6)
    if c['end'] - c['start'] > 5: spread = 3.0
    return ease_io((dt - hold) / spread)

def frame(t):
    fr = DESK.copy()
    i = cut_at(t); c = CUTS[i]
    nxt = CUTS[i + 1] if i + 1 < len(CUTS) else None
    flipping = nxt is not None and t >= nxt['start'] - FLIP
    # 下のページ（次のページはめくる間は鉛筆のまま）
    hitdt = min([t - h for h in HITS if 0 <= t - h < 1.5], default=None)
    flash = 0.55 * math.exp(-hitdt / 0.12) if hitdt is not None else 0.0
    if flipping:
        put_page(fr, page_layer(nxt['id'], 0.0), dark=0.0)
        th = ease_io((t - (nxt['start'] - FLIP)) / FLIP) * math.pi / 2
        put_flipping(fr, page_layer(c['id'], progress(c, t)), th)
    else:
        put_page(fr, page_layer(c['id'], progress(c, t), flash))
    # ドンの前の溜め（まわりが少し暗く）
    pre = min([h - t for h in HITS if 0 < h - t <= 0.5], default=None)
    if pre is not None:
        k = 1 - pre / 0.5
        fr *= 1 - 0.12 * k
    draw_rings(fr)
    draw_lyric(fr, t)
    # ドンで紙がはねる
    if hitdt is not None:
        sc = 1 + 0.03 * math.exp(-hitdt / 0.15)
        sh = 7 * math.exp(-hitdt / 0.12)
        M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, sc)
        M[0, 2] += sh * math.sin(hitdt * 90); M[1, 2] += sh * math.cos(hitdt * 70)
        fr = cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    elif in_chorus(t):  # サビは拍で小さく脈打つ
        ph = ((t - 59.52) % (60 / 165)) / (60 / 165)
        sc = 1 + 0.004 * math.exp(-ph * 6)
        if sc > 1.0005:
            M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, sc)
            fr = cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return fr

def main():
    t0 = float(sys.argv[1]) if len(sys.argv) > 1 else 55.3
    t1 = float(sys.argv[2]) if len(sys.argv) > 2 else 85.0
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(ROOT, 'out', 'sekai_sketchbook_test.mp4')
    audio = os.path.join(PUB, '世界はまだ途中_完成.wav')
    d = t1 - t0
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-ss', str(t0), '-t', str(d), '-i', audio, '-map', '0:v', '-map', '1:a',
                            '-af', f'afade=t=in:d=0.3,afade=t=out:st={d - 0.8}:d=0.8',
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p',
                            '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    n0, n1 = round(t0 * FPS), round(t1 * FPS)
    for n in range(n0, n1):
        t = n / FPS
        fr = frame(t)
        fade = min(clamp((t - t0) / 0.4), clamp((t1 - t) / 0.6))
        fr = np.clip(fr * fade, 0, 255).astype(np.uint8)
        enc.stdin.write(fr.tobytes())
        if n % 90 == 0: print(f'{t:.1f}s', flush=True)
    enc.stdin.close(); enc.wait(); print('done', out)

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'still':
        for ts in sys.argv[2:]:
            t = float(ts)
            cv2.imwrite(os.path.join(ROOT, 'out', f'_sb_{ts}.jpg'), np.clip(frame(t), 0, 255).astype(np.uint8))
    else:
        main()
