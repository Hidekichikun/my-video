# 世界はまだ途中 ショート（瞳 → サビ終わり）を MV v6 から縦型で書き出す
#   python3 scripts/sekai_short_render.py            -> YouTube用（歌詞あり）と Suno用（文字なし）を両方
# 素材: mv/世界はまだ途中/short/ （girl_cutout.png・lyrics/）
import os, sys, json, subprocess, numpy as np, cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MV = os.path.join(ROOT, 'photo/世界はまだ途中/世界はまだ途中_MV_v6.mp4')
SD = os.path.join(ROOT, 'mv/世界はまだ途中/short')
OUT_YT = os.path.join(SD, '世界はまだ途中_short_youtube.mp4')
OUT_SUNO = os.path.join(SD, '世界はまだ途中_short_suno.mp4')
FPS = 30
START_F, END_F = 1694, 2652          # 56.47s（「嬉しいんだ！」の頭）〜 88.40s（We're still on our way! の余韻）
N = END_F - START_F
T0 = START_F / FPS
ONLY = os.environ.get('ONLY')         # 'yt' / 'suno' / None
LIMIT = int(os.environ.get('LIMIT', N))

# ---- サビ終わりの重ね絵（81.5s〜86.2s）：ミチを少し濃くする ----
OV_F0, OV_N = 2445, 141               # MV の 81.50s から 141 フレーム
G = cv2.imread(os.path.join(SD, 'girl_cutout.png'), cv2.IMREAD_UNCHANGED)
M141 = np.array([[1.0971890429829698, -6.35967283546536e-05, -1206.6826425210118],
                 [6.35967283546536e-05, 1.0971890429829698, -30.391639966560202], [0, 0, 1]])
TXA = np.array([[0, -2], [10, -2], [20, -1], [40, -1], [60, -1], [80, -1], [100, -4], [120, -6], [140, -9.2]], float)

# 顔の出し方：76.75s（辿り着いた〜）からうっすら出はじめて、84s で今の濃さになる
FACE_T0, FACE_T1, AMAX = 76.75, 84.0, 0.64
def a_orig(i):   # MV にもともと入ってるミチの濃さ（おおよそ）
    r = min(1.0, max(0.0, (i + 6) / 56.0)); return 0.4 * r * r * (3 - 2 * r)
def a_target(t):
    f = min(1.0, max(0.0, (t - FACE_T0) / (FACE_T1 - FACE_T0))); return AMAX * f ** 1.6
def boost(frame, i):
    s = 1.003 + 0.000117 * i; ty = 4.2 - 0.13 * i; tx = float(np.interp(i, TXA[:, 0], TXA[:, 1]))
    W = (np.array([[s, 0, tx], [0, s, ty], [0, 0, 1]]) @ M141)[:2]
    g = cv2.warpAffine(G, W, (1920, 1080), flags=cv2.INTER_AREA, borderValue=(0, 0, 0, 0))
    a = g[..., 3:4].astype(np.float32) / 255
    t = (OV_F0 + i) / FPS; a0 = a_orig(i)
    k = max(0.0, (a_target(t) - a0) / (1 - a0)) * a
    f = frame.astype(np.float32)
    return np.clip(f + k * (g[..., :3].astype(np.float32) - f), 0, 255).astype(np.uint8)

# ---- 縦切り出しの位置（横 1920 のうち 608 幅）。止まってる景色はゆっくり横に流す ----
CX = [(56.0, 960), (59.3, 960), (63.7, 1200), (70.2, 720), (76.2, 1000), (81.3, 960), (89.0, 960)]
def cx_at(t):
    xs = [p[0] for p in CX]; ys = [p[1] for p in CX]
    return float(np.interp(t, xs, ys))

def crop_vertical(frame, t):
    cw = 608; c = cx_at(t)
    x0 = int(round(min(max(c - cw / 2, 0), 1920 - cw)))
    v = cv2.resize(frame[:, x0:x0 + cw], (1080, 1920), interpolation=cv2.INTER_LANCZOS4)
    bl = cv2.GaussianBlur(v, (0, 0), 1.2)
    return cv2.addWeighted(v, 1.35, bl, -0.35, 0)

# ---- 歌詞（YouTube用だけ） ----
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sekai_short_lyrfx import Lyrics
LD = os.path.join(SD, 'lyrics')
LYR2 = Lyrics(os.path.join(SD, 'lyrics2'))
TITLE = cv2.imread(os.path.join(LD, 'title.png'), cv2.IMREAD_UNCHANGED)
FADE = 0.15
def over(img, rgba, op):
    if op <= 0: return img
    a = rgba[..., 3:4].astype(np.float32) / 255 * op
    return (img.astype(np.float32) * (1 - a) + rgba[..., :3].astype(np.float32) * a).astype(np.uint8)
def add_text(img, t):
    rel = t - T0
    img = over(img, TITLE, min(1.0, max(0.0, (rel - 0.2) / 0.4)))
    return LYR2.draw(img.copy(), t)

def writer(path, dur):
    af = f'afade=t=in:d=0.06,afade=t=out:st={dur - 0.7:.2f}:d=0.7'
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', str(FPS), '-i', '-',
           '-ss', f'{T0:.4f}', '-t', f'{dur:.4f}', '-i', MV, '-map', '0:v', '-map', '1:a', '-af', af,
           '-c:v', 'libx264', '-preset', 'fast', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k',
           '-movflags', '+faststart', '-shortest', path]
    return subprocess.Popen(cmd, stdin=subprocess.PIPE)

n = min(N, LIMIT); dur = n / FPS
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{T0 - 0.01:.4f}', '-i', MV, '-frames:v', str(n),
                       '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-'], stdout=subprocess.PIPE)
outs = {}
if ONLY in (None, 'yt'): outs['yt'] = writer(OUT_YT if LIMIT == N else OUT_YT.replace('.mp4', '_test.mp4'), dur)
if ONLY in (None, 'suno'): outs['suno'] = writer(OUT_SUNO if LIMIT == N else OUT_SUNO.replace('.mp4', '_test.mp4'), dur)
for k in range(n):
    buf = rd.stdout.read(1920 * 1080 * 3)
    if len(buf) < 1920 * 1080 * 3: break
    fr = np.frombuffer(buf, np.uint8).reshape(1080, 1920, 3)
    mf = START_F + k; t = mf / FPS
    if round(FACE_T0 * FPS) <= mf < OV_F0 + OV_N:
        fr = boost(fr, mf - OV_F0)
    v = crop_vertical(fr, t)
    if 'suno' in outs: outs['suno'].stdin.write(v.tobytes())
    if 'yt' in outs: outs['yt'].stdin.write(add_text(v, t).tobytes())
    if k % 60 == 0: print(f'{k}/{n}', flush=True)
for p in outs.values():
    p.stdin.close(); p.wait()
print('done', flush=True)
