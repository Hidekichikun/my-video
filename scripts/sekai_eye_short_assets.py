# 世界はまだ途中 — 瞳ショート（ジャケの瞳の中の景色が変わっていく）用の素材を作る
#   python scripts/sekai_eye_short_assets.py
# 出力: public/sekai-mada-tochu/eye/
#   base.jpg     元の瞳の絵（ジャケと同じ 05_eye_macro.png）
#   occ.png      虹彩にかぶる上まぶた・まつげ・髪（虹彩の外接正方形で切り出し、アルファ付き）
#   hl.png       虹彩の白いハイライト（同じ切り出し）
#   streaks.png  虹彩の放射状のすじ＋ふちの紫（景色の上にのせる）
#   scenes/*.jpg 虹彩に入れる景色
import os, shutil
import numpy as np, cv2
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
SRC = P('photo', '世界はまだ途中', 'anime_v1', '05_eye_macro.png')
OUT = P('public', 'sekai-mada-tochu', 'eye')
os.makedirs(os.path.join(OUT, 'scenes'), exist_ok=True)

# 虹彩（元画像 3840x2160 の座標）。src/SekaiMadaTochu/EyeShort.tsx の IRIS と同じ値にする
CX, CY, R = 1918, 1082, 824
PAD = 10
X0, Y0 = CX - R - PAD, CY - R - PAD
SIDE = 2 * (R + PAD)

im = np.array(Image.open(SRC).convert('RGB')).astype(np.float32)
Image.fromarray(im.astype(np.uint8)).save(os.path.join(OUT, 'base.jpg'), quality=94)
H, W = im.shape[:2]
yy, xx = np.mgrid[0:H, 0:W]
rr = np.hypot(xx - CX, yy - CY)
r, g, b = im[..., 0], im[..., 1], im[..., 2]
lum = im.mean(2); sat = im.max(2) - im.min(2)
circ = rr < R

# 上まぶた・まつげ・髪：虹彩の上の帯で、赤みが青み以上のところ（虹彩の上側は紫で青が強い）
occ = (circ & (yy < CY - 380) & (r >= b + 4)).astype(np.uint8)
occ = cv2.morphologyEx(occ, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
occ = cv2.dilate(occ, np.ones((5, 5), np.uint8))
# 下まぶた：列ごとに虹彩の下のふちから上へたどり、紫（青が強い）が続くところを虹彩のふちとする
lid = np.full(W, H, np.float32)
for x in range(CX - R, CX + R):
    yb = int(CY + np.sqrt(max(R * R - (x - CX) ** 2, 0)))
    y, run = min(yb, H - 1), 0
    while y > CY + 200:
        p = im[y, x]
        run = run + 1 if (p[2] > p[0] + 15 and p.mean() < 200) else 0
        if run >= 4:
            break
        y -= 1
    lid[x] = y + 4
seg = lid[CX - R:CX + R]
k = 61  # 飛び値（花や水面で早く止まった列）をならす
pad = np.pad(seg, k // 2, mode='edge')
seg = np.array([np.max(np.sort(pad[i:i + k])[k // 2 - 5:k // 2 + 6]) for i in range(len(seg))])
lid[CX - R:CX + R] = cv2.GaussianBlur(seg.reshape(1, -1), (0, 0), 6).ravel()
low = (circ & (yy > lid[xx])).astype(np.uint8)
occ = np.maximum(occ, low)
occ = cv2.GaussianBlur(occ.astype(np.float32), (0, 0), 1.5)

# ハイライト：明るくて色の薄いところ。右側の雲（元の景色の一部）は除く
hl = circ & (lum > 222) & (sat < 45) & (yy < CY - 120) & ~((xx > CX + 200) & (yy > CY - 450))
hl = cv2.GaussianBlur(hl.astype(np.float32), (0, 0), 2.0)

def save(alpha, name):
    rgba = np.dstack([im, alpha[..., None] * 255]).clip(0, 255).astype(np.uint8)[Y0:Y0 + SIDE, X0:X0 + SIDE]
    Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, name))

save(occ, 'occ.png')
save(hl, 'hl.png')

# 放射状のすじ＋ふちの紫のリング（SIDE 四方、中心が虹彩の中心）
S = SIDE
y, x = np.mgrid[0:S, 0:S] - S / 2
rad = np.hypot(x, y) / R
ang = np.arctan2(y, x)
rng = np.random.default_rng(7)
streak = np.zeros_like(ang)
for k, amp in ((90, 0.5), (210, 0.35), (420, 0.25)):
    ph = rng.uniform(0, 2 * np.pi, 3)
    streak += amp * (0.5 + 0.5 * np.sin(k * ang + ph[0] + 0.6 * np.sin(3 * ang + ph[1])))
streak /= streak.max()
inner = np.clip((rad - 0.16) / 0.2, 0, 1) * np.clip((1.0 - rad) / 0.05, 0, 1)
a_streak = (streak ** 3) * inner * 0.32
ring = np.clip((rad - 0.72) / 0.28, 0, 1) ** 1.8 * 0.85          # ふちを紫で暗く
glow = np.clip(1 - rad / 0.4, 0, 1) ** 2 * 0.25                  # 瞳孔のまわりを紫で少し光らせる
col_streak = np.array([235, 215, 255]); col_ring = np.array([46, 18, 92]); col_glow = np.array([170, 120, 255])
a = np.clip(a_streak + ring + glow, 0, 1)
rgb = (col_streak * a_streak[..., None] + col_ring * ring[..., None] + col_glow * glow[..., None]) / np.maximum(a, 1e-4)[..., None]
a = a * (rad < 1.0)
Image.fromarray(np.dstack([rgb, a[..., None] * 255]).clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'streaks.png'))

# 縦画面の上下の余白（ぼかした瞳）と、瞳の絵の上下のふちを隠すフェード（EyeShort の SCREEN_CY=830 前提）
SW, SH = 1080, 1920
base = Image.fromarray(im.astype(np.uint8))
sc = SH * 1.15 / H
bg = base.resize((int(W * sc), int(H * sc)), Image.LANCZOS)
l = (bg.width - SW) // 2; t = (bg.height - SH) // 2
bg = bg.crop((l, t, l + SW, t + SH))
from PIL import ImageFilter, ImageEnhance
bg = bg.resize((SW // 4, SH // 4), Image.LANCZOS).filter(ImageFilter.GaussianBlur(28)).resize((SW, SH), Image.LANCZOS)
bg = ImageEnhance.Brightness(bg).enhance(0.55)
bga = np.array(bg).astype(np.float32)
tint = np.array([20, 10, 34], np.float32)
yv = np.arange(SH)[:, None]
dark = np.interp(yv, [0, 300, 1500, 1920], [0.55, 0.1, 0.45, 0.85])
bga = bga * (1 - dark[..., None]) + tint * dark[..., None]
Image.fromarray(bga.clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, 'bg.jpg'), quality=92)
alpha = np.interp(yv, [0, 290, 500, 1120, 1370, 1920], [1, 1, 0, 0, 1, 1]) ** 0.8
Image.fromarray(np.dstack([bga, np.repeat(alpha, SW, 1)[..., None] * 255]).clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'fade.png'))

# 景色
SC = [
    ('anime_v1/06b_new_world_lineart.png', 'l1_new_world'),
    ('crayon_v1/c02b_rooftop_lineart.png', 'l2_rooftop'),
    ('crayon_v1/c04b_boundary_lineart.png', 'l3_boundary'),
    ('anime_v1/11b_new_world_aerial_lineart.png', 'l4_aerial'),
    ('anime_v1/11a_new_world_aerial_color.png', 'c4_aerial'),
]
for f in sorted(os.listdir(P('photo', '世界はまだ途中', 'mj_chorus'))):
    if f.endswith('.png'):
        SC.append(('mj_chorus/' + f, f[:-4]))
for rel, name in SC:
    s = Image.open(P('photo', '世界はまだ途中', *rel.split('/'))).convert('RGB')
    s.thumbnail((2000, 2000), Image.LANCZOS)
    s.save(os.path.join(OUT, 'scenes', name + '.jpg'), quality=92)
print('ok', OUT, len(SC), 'scenes')
