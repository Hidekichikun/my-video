# 世界はまだ途中 MV を Python + ffmpeg で書き出す（Remotion の SekaiMadaTochu と同じ構成＋サビの「ドーン」演出を強化）
# 使い方: python scripts/sekai_mada_tochu_render.py [開始秒] [終了秒] [出力ファイル]
import json, math, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public', 'sekai-mada-tochu')
W, H, FPS = 1920, 1080, 30
SONG = 267.96
HITS = [59.52, 71.92, 125.73, 137.57, 217.4]
CHORUS = [(59.52, 83.76), (125.73, 149.36), (205.42, 237.84)]
BEAT = 60 / 165
TITLE_OPEN = (8.5, 14.4)
TITLE_END = 256.5
FONT = os.path.join(ROOT, 'public', 'fonts', 'ShipporiMincho-SemiBold.ttf')

gen = open(os.path.join(ROOT, 'src', 'SekaiMadaTochu', 'generated.ts'), encoding='utf-8').read()
def grab(name):
    i = gen.index(name); a = gen.index('[', gen.index('=', i)); b = gen.index('];', a)
    return json.loads(gen[a:b + 1])
CUTS = grab('CUTS'); LYR = grab('LYRICS')

def in_chorus(t): return any(a <= t < b for a, b in CHORUS)
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
def ease_out(x): x = clamp(x); return 1 - (1 - x) ** 3

# ---------- 素材 ----------
def cover(img):
    h, w = img.shape[:2]; s = max(W / w, H / h)
    img = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_LANCZOS4)
    h, w = img.shape[:2]; y, x = (h - H) // 2, (w - W) // 2
    return img[y:y + H, x:x + W]

def cut_frames(c, n):
    if c['status'] == 'video':
        p = os.path.join(PUB, 'clips', c['src'] + '.mp4')
        cmd = ['ffmpeg', '-v', 'error', '-ss', str(c['clipFrom']), '-i', p, '-t', str(n / FPS + 0.5),
               '-vf', f'fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}',
               '-pix_fmt', 'bgr24', '-f', 'rawvideo', '-']
        pr = subprocess.Popen(cmd, stdout=subprocess.PIPE)
        last = None
        for _ in range(n):
            buf = pr.stdout.read(W * H * 3)
            if len(buf) == W * H * 3:
                last = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
            yield last if last is not None else np.zeros((H, W, 3), np.uint8)
        pr.stdout.close(); pr.kill()
    else:
        base = cover(cv2.imread(os.path.join(PUB, 'stills', c['src'] + '.png')))
        for i in range(n):
            s = 1.0 + 0.08 * i / max(1, n - 1)
            M = cv2.getRotationMatrix2D((W / 2, H / 2), 0, s)
            yield cv2.warpAffine(base, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

# ---------- 文字 ----------
_txt = {}
def text_img(s, size, color=(255, 255, 255), spacing=6, shadow=True):
    k = (s, size, color, spacing, shadow)
    if k in _txt: return _txt[k]
    f = ImageFont.truetype(FONT, size)
    ws = [f.getlength(ch) for ch in s]; tw = int(sum(ws) + spacing * (len(s) - 1)) + 80; th = int(size * 1.6) + 80
    im = Image.new('RGBA', (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    x = 40
    for ch, w in zip(s, ws):
        d.text((x, 40), ch, font=f, fill=color + (255,)); x += w + spacing
    if shadow:
        sh = Image.new('RGBA', im.size, (0, 0, 0, 0)); sh.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(12)))
        sh2 = Image.new('RGBA', im.size, (0, 0, 0, 0)); sh2.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(3)))
        out = Image.alpha_composite(Image.alpha_composite(Image.new('RGBA', im.size, (0, 0, 0, 0)), sh), sh2)
        im = Image.alpha_composite(out, im)
    a = np.array(im).astype(np.float32)
    rgb = a[..., :3][..., ::-1].copy(); al = a[..., 3:] / 255.0
    _txt[k] = (rgb, al); return _txt[k]

def blit(fr, img, cx, by, alpha, scale=1.0):
    rgb, al = img
    if scale != 1.0:
        rgb = cv2.resize(rgb, None, fx=scale, fy=scale); al = cv2.resize(al, None, fx=scale, fy=scale)[..., None]
    h, w = al.shape[:2]; x = int(cx - w / 2); y = int(by - h)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0: return
    a = al[y0 - y:y1 - y, x0 - x:x1 - x] * alpha
    reg = fr[y0:y1, x0:x1].astype(np.float32)
    fr[y0:y1, x0:x1] = (reg * (1 - a) + rgb[y0 - y:y1 - y, x0 - x:x1 - x] * a).astype(np.uint8)

# ---------- 「ドーン」演出 ----------
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
ang = np.arctan2(yy - H / 2, xx - W / 2); rad = np.hypot(xx - W / 2, yy - H / 2) / math.hypot(W / 2, H / 2)
VIGN = np.clip(rad * 1.25, 0, 1)[..., None] ** 2
def rays(rot):
    r = (0.5 + 0.5 * np.cos(ang * 14 + rot)) ** 6 * np.clip(1.2 - rad, 0, 1)
    return r[..., None]
GOLD = np.array([170, 225, 255], np.float32)  # BGR（あたたかい光）

rng = np.random.default_rng(7)
PARTS = {}
for h in HITS:
    n = 220
    a = rng.uniform(0, 2 * np.pi, n); sp = rng.uniform(500, 1700, n)
    col = rng.choice(np.array([[255, 180, 120], [140, 230, 255], [255, 140, 220], [120, 255, 170], [120, 200, 255], [255, 255, 255]], np.float32), n)
    PARTS[h] = (a, sp, col, rng.uniform(3, 9, n), rng.uniform(0.7, 1.4, n))

def particles(h, dt):
    a, sp, col, r, life = PARTS[h]
    ov = np.zeros((H, W, 3), np.float32)
    for i in range(len(a)):
        if dt > life[i]: continue
        d = sp[i] * dt * (1 - 0.45 * dt / life[i])
        x = W / 2 + math.cos(a[i]) * d; y = H / 2 + math.sin(a[i]) * d + 180 * dt * dt
        k = 1 - dt / life[i]
        cv2.circle(ov, (int(x), int(y)), max(1, int(r[i] * (0.6 + 0.4 * k))), (col[i] * k).tolist(), -1, cv2.LINE_AA)
    glow = cv2.GaussianBlur(ov, (0, 0), 6)
    return ov + glow * 1.5

def chroma(fr, k):
    k = int(round(k))
    if k < 1: return fr
    out = fr.copy()
    out[:, k:, 2] = fr[:, :-k, 2]; out[:, :-k, 0] = fr[:, k:, 0]
    return out

def saturate(fr, s):
    hsv = cv2.cvtColor(fr, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * s, 0, 255)
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)

def effects(fr, t):
    # サビ中は拍ごとに小さく脈打つ
    scale = 1.0; dx = dy = 0.0; bright = 0.0
    if in_chorus(t):
        ph = ((t - 59.52) % BEAT) / BEAT
        pulse = math.exp(-ph * BEAT / 0.07)
        scale += 0.014 * pulse; bright += 0.05 * pulse
    hit = None
    for h in HITS:
        if -0.6 <= t - h < 1.6: hit = h
    pre = post = None
    if hit is not None:
        dt = t - hit
        if dt < 0:   # 溜め：ぐっと寄って暗くなる
            p = ease_out((dt + 0.6) / 0.6)
            scale += 0.04 * p; pre = p
        else:
            post = dt
            scale += 0.16 * math.exp(-dt / 0.13)
            sh = 26 * math.exp(-dt / 0.16)
            dx = sh * math.sin(dt * 93); dy = sh * math.cos(dt * 71)
    if scale != 1.0 or dx or dy:
        M = cv2.getRotationMatrix2D((W / 2, H / 2), (0.6 * math.exp(-post / 0.15) * math.sin(post * 60)) if post is not None else 0, scale)
        M[0, 2] += dx; M[1, 2] += dy
        fr = cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    if post is not None:
        fr = chroma(fr, 22 * math.exp(-post / 0.2))
        fr = saturate(fr, 1 + 0.45 * math.exp(-post / 0.7))
    f = fr.astype(np.float32)
    if bright: f *= 1 + bright
    if pre is not None:
        f *= 1 - 0.35 * pre * VIGN
    if post is not None:
        fl = math.exp(-post / 0.16)
        f = f + (255 - f) * 0.9 * fl                        # 白い閃光
        ra = 0.75 * math.exp(-post / 0.45)
        if ra > 0.02: f += rays(post * 1.6) * GOLD * ra       # 放射状の光
        rg = 1 + post * 2.6                                   # 広がる光の輪
        ring = np.exp(-((rad - post * 0.9) ** 2) / 0.0025)[..., None] * math.exp(-post / 0.5)
        f += ring * GOLD * 0.9
        if post < 1.4: f += particles(hit, post)              # 色の粒が弾ける
    return np.clip(f, 0, 255).astype(np.uint8)

# ---------- 歌詞・タイトル ----------
def overlay_text(fr, t):
    for l in LYR:
        if l['t'] <= t < l['end']:
            ip = ease_out((t - l['t']) / 0.35); op = clamp((l['end'] - t) / 0.25)
            big = in_chorus(l['t'])
            sc = 1.0
            for h in HITS:  # ドーンの瞬間に歌詞もはねる
                if 0 <= t - h < 0.5: sc = 1 + 0.12 * math.exp(-(t - h) / 0.1)
            blit(fr, text_img(l['text'], 70 if big else 58), W / 2, H - 90 + 40 + (1 - ip) * 18, ip * op, sc)
            break
    o = 0.0
    a0, a1 = TITLE_OPEN
    if a0 <= t <= a1: o = min(clamp((t - a0) / 1.2), clamp((a1 - t) / 1.0))
    last = clamp((t - TITLE_END) / 1.6)
    paper = clamp((t - (TITLE_END + 3.5)) / (SONG - 0.5 - TITLE_END - 3.5))
    if paper > 0:
        fr[:] = (fr.astype(np.float32) * (1 - paper) + np.array([228, 239, 244], np.float32) * paper).astype(np.uint8)
    a = max(o, last)
    if a > 0:
        dark = paper > 0.5
        img = text_img('世界はまだ途中', 120, (58, 58, 58) if dark else (255, 255, 255), 24, not dark)
        blit(fr, img, W / 2, H / 2 + 100 + (1 - a) * 12, a)
    return fr

# ---------- 書き出し ----------
def main():
    t0 = float(sys.argv[1]) if len(sys.argv) > 1 else 0.0
    t1 = float(sys.argv[2]) if len(sys.argv) > 2 else SONG
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(ROOT, 'mv', '世界はまだ途中', 'SekaiMadaTochu_MV.mp4')
    f0, f1 = round(t0 * FPS), round(t1 * FPS)
    audio = os.path.join(PUB, '世界はまだ途中_完成.wav')
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                            '-ss', str(t0), '-t', str(t1 - t0), '-i', audio, '-map', '0:v', '-map', '1:a',
                            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p',
                            '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    fno = 0; last = np.zeros((H, W, 3), np.uint8)
    segs = []
    for c in CUTS:
        a = round(c['start'] * FPS); b = round(c['end'] * FPS)
        segs.append((a, b, c))
    total = round(SONG * FPS)
    for a, b, c in segs:
        if b <= f0 or a >= f1: continue
        aa, bb = max(a, f0), min(b, f1)
        cc = dict(c); cc['clipFrom'] = c['clipFrom'] + (aa - a) / FPS
        gen_ = cut_frames(cc, bb - aa) if c['status'] != 'still' else None
        if c['status'] == 'still':
            full = cut_frames(c, b - a)
            for _ in range(aa - a): next(full)
            gen_ = (next(full) for _ in range(bb - aa))
        for i, fr in enumerate(gen_):
            n = aa + i; t = n / FPS
            fr = effects(fr.copy(), t); last = fr.copy(); fr = overlay_text(fr, t)
            enc.stdin.write(fr.tobytes())
            if n % 150 == 0: print(f'{t:.1f}s', flush=True)
        fno = bb
    # 最後のカットのあと：最後の絵を少し暗くして保持
    lastbase = None
    for n in range(max(fno, f0), f1):
        t = n / FPS
        if lastbase is None:
            lastbase = last
        k = clamp((t - fno / FPS) / 2.0)
        fr = (lastbase.astype(np.float32) * (1 - 0.35 * k)).astype(np.uint8)
        fr = overlay_text(fr, t)
        enc.stdin.write(fr.tobytes())
    enc.stdin.close(); enc.wait(); print('done', out)

if __name__ == '__main__':
    main()
