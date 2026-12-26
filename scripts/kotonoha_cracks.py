"""言の葉葬：二番サビの入りで小面に走るひび（src/Kotonoha/Awakening.tsx が使う）

眉間を打たれた割れ方を、太い順に割っていって作る。
  放射状の割れ目 → それをつなぐ割れ目（ここまでが破片になる）→ 途中で止まる枝 → 髪の毛ほどのひび
出力
  public/kotonoha/masks/koomote_cracked.png  割れきった面（縁の欠け・下地・陰影つき）
  public/kotonoha/masks/crack_map.png        R=ひびが届く時刻 G=割れ目の芯 B=にじむ光
  src/Kotonoha/crackShards.ts                破片の輪郭と、こぼれる粉の出どころ
"""
import json
import cv2
import numpy as np

M = 'public/kotonoha/masks/'
S = 2
rng = np.random.default_rng(11)
src = cv2.imread(M + 'koomote_wood.png', -1)
h0, w0 = src.shape[:2]
img = np.clip(cv2.resize(src, (w0 * S, h0 * S), interpolation=cv2.INTER_CUBIC), 0, 255).astype(np.float32)
H, W = img.shape[:2]
face = img[..., 3] > 40
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
IX, IY = W * 0.53, H * 0.30
far = np.hypot((xx - IX) / W, (yy - IY) / H) / 0.72

depth = np.zeros((H, W), np.float32)   # 割れ目の深さ（太い割れ目と枝）
hair = np.zeros((H, W), np.float32)    # 細いひび
arrive = np.full((H, W), 9.0, np.float32)
main_d = np.full((H, W), 999.0, np.float32)  # 太い割れ目までの距離


def smooth(x, a, b):
    f = np.clip((x - a) / (b - a), 0, 1)
    return f * f * (3 - 2 * f)


def fbm(scale, octaves=4):
    out, amp = np.zeros((H, W), np.float32), 1.0
    for o in range(octaves):
        s = scale / 2 ** o
        g = rng.random((int(H / s) + 3, int(W / s) + 3)).astype(np.float32)
        out += amp * cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)
        amp *= 0.5
    lo, hi = np.percentile(out, [1, 99])
    return np.clip((out - lo) / (hi - lo), 0, 1)


def path(length, rough):
    """角ばって折れる線のずれ。大きなうねりに細かい折れを重ねる"""
    x = np.arange(int(length) + 2, dtype=np.float32)
    y = np.zeros_like(x)
    for step, amp in ((150, 17), (62, 8), (24, 3.6), (9, 1.5)):
        # 折れ目の間隔もばらつかせる
        k = np.cumsum(rng.uniform(0.45, 1.6, int(length / step * 1.8) + 4) * step) - step
        y += np.interp(x, k, rng.normal(0, amp * rough, len(k)))
    return y


def swell(length):
    k = np.arange(0, length + 60, 22)
    return np.interp(np.arange(int(length) + 2), k, rng.uniform(0.45, 1.5, len(k))).astype(np.float32)


def stamp(box, region, dist, width, t, alpha=1.0, fine=False, main=False):
    y0, y1, x0, x1 = box
    line = np.clip(width / 2 + 0.6 - dist, 0, 1) * np.clip(width, 0, 1) * alpha * region
    target = hair if fine else depth
    view = target[y0:y1, x0:x1]
    np.maximum(view, line, out=view)
    on = (line > 0.04)
    a = arrive[y0:y1, x0:x1]
    a[on] = np.minimum(a[on], t[on] if isinstance(t, np.ndarray) else t)
    if main:
        m = main_d[y0:y1, x0:x1]
        np.minimum(m, np.where(region & (width > 0.8), dist, 999), out=m)


# 1. 眉間からの放射状の割れ目
r = np.hypot(xx - IX, yy - IY)
phi = np.arctan2(yy - IY, xx - IX)
angles = np.sort((np.arange(9) + rng.uniform(-0.32, 0.32, 9)) / 9 * 2 * np.pi) - np.pi
label = np.zeros((H, W), np.int32)
R = int(np.hypot(H, W))
ri = r.astype(int)
for i, a in enumerate(angles):
    off = path(R, 1.0) * np.minimum(1, np.arange(R + 2) / 90)
    bent = a + off[ri] / np.maximum(r, 1)
    # 角度の継ぎ目が割れ目の途中に来ないよう、最初の割れ目を0度として数える
    if i == 0:
        first = bent
        turned = np.mod(phi - first, 2 * np.pi)
    else:
        label += turned > np.mod(bent - first, 2 * np.pi)
    delta = np.angle(np.exp(1j * (phi - bent)))
    dist = np.where(np.cos(delta) > 0, np.abs(delta) * r, 999)
    width = (6.4 - 3.6 * np.clip(r / (H * 0.7), 0, 1)) * swell(R)[ri]
    stamp((0, H, 0, W), face, dist, width, 0.02 + 0.62 * r / (H * 0.72) * rng.uniform(0.85, 1.2), main=True)


def split(region, box, level):
    """領域を、長いほうの軸を横切る一本の割れ目で二つに分ける"""
    ys, xs = np.nonzero(region)
    if len(ys) < 40:
        return []
    cy, cx = ys.mean(), xs.mean()
    cov = np.cov(np.vstack([xs, ys]))
    vec = np.linalg.eigh(cov)[1][:, 1]
    turn = rng.normal(0, 0.33)
    n = np.array([vec[0] * np.cos(turn) - vec[1] * np.sin(turn), vec[0] * np.sin(turn) + vec[1] * np.cos(turn)])
    shift = rng.normal(0, 0.13) * np.sqrt(len(ys))
    gy, gx = np.mgrid[0:region.shape[0], 0:region.shape[1]].astype(np.float32)
    across = (gx - cx) * n[0] + (gy - cy) * n[1] - shift
    along = -(gx - cx) * n[1] + (gy - cy) * n[0]
    lo, hi = along[region].min(), along[region].max()
    span = hi - lo
    ai = np.clip(along - lo, 0, span).astype(int)
    d = across - (path(span, min(1, span / 260) ** 0.75))[ai]
    # 眉間に近い端から走り出す
    y0, _, x0, _ = box
    end = lambda s: np.hypot(cx - n[1] * s + x0 - IX, cy + n[0] * s + y0 - IY)
    f = (along - lo) / max(span, 1)
    if end(lo) > end(hi):
        f = 1 - f
    near = min(end(lo), end(hi)) / (H * 0.72)
    return [d, f, ai, span, near]


def crop(region, box):
    ys, xs = np.nonzero(region)
    if len(ys) == 0:
        return None
    a, b, c, e = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return region[a:b, c:e], (box[0] + a, box[0] + b, box[2] + c, box[2] + e)


total = face.sum()
shards, queue = [], []
for i in range(label.max() + 1):
    c = crop((label == i) & face, (0, H, 0, W))
    if c:
        queue.append((*c, 0))
# 2. 破片に分かれる割れ目
while queue:
    region, box, level = queue.pop()
    area = region.sum() / total
    cy, cx = (box[0] + box[1]) // 2, (box[2] + box[3]) // 2
    limit = 0.007 + 0.034 * min(1, far[cy, cx]) * rng.uniform(0.6, 1.5)
    cut = split(region, box, level) if area > limit else None
    if not cut:
        if area > 0.0004:
            shards.append((region, box))
        continue
    d, f, ai, span, near = cut
    t = 0.14 + 0.52 * near + 0.05 * level + rng.uniform(0, 0.1) + 0.12 * f
    stamp(box, region, np.abs(d), 3.7 * swell(span)[ai] * rng.uniform(0.7, 1.15), t, main=True)
    for part in (region & (d <= 0), region & (d > 0)):
        c = crop(part, box)
        if c:
            queue.append((*c, level + 1))

# 3. 途中で止まる枝  4. 髪の毛ほどのひび
patch = fbm(210, 3)
near_main = np.exp(-main_d / 46)
for region, box in shards:
    todo = [(region, box, 0)]
    while todo:
        reg, bx, level = todo.pop()
        area = reg.sum()
        cy, cx = min(H - 1, (bx[0] + bx[1]) // 2), min(W - 1, (bx[2] + bx[3]) // 2)
        busy = 0.55 * patch[cy, cx] + 0.6 * np.exp(-2.6 * far[cy, cx])
        cell = 620 + 5200 * (1 - min(1, busy)) ** 1.6
        if area < cell * rng.uniform(0.6, 1.6) or level > 9:
            continue
        cut = split(reg, bx, level)
        if not cut:
            continue
        d, f, ai, span, near = cut
        t = 0.3 + 0.5 * near + 0.04 * min(level, 4) + rng.uniform(0, 0.16) + 0.1 * f
        if level < 2 and rng.random() < 0.8:
            reach = rng.uniform(0.35, 0.95)  # 途中で細って消える
            width = 2.7 * (1 - smooth(f, reach * 0.35, reach)) * swell(span)[ai]
            stamp(bx, reg, np.abs(d), width, t)
        else:
            a = np.clip(rng.uniform(0.25, 0.95) * (0.42 + 0.75 * near_main[bx[0]:bx[1], bx[2]:bx[3]]), 0, 1)
            reach = rng.uniform(0.5, 1.6)
            width = 1.25 * swell(span)[ai] * (1 - smooth(f, reach * 0.6, reach))
            stamp(bx, reg, np.abs(d), width, t + 0.06, alpha=a, fine=True)
        for part in (reg & (d <= 0), reg & (d > 0)):
            c = crop(part, bx)
            if c:
                todo.append((*c, level + 1))

# 5. 割れ目の縁で塗り（胡粉）が欠けて下地の木が出る
chipn = 0.62 * fbm(64, 4) + 0.38 * fbm(20, 3)
where = smooth(fbm(170, 2), 0.42, 0.8)
size = 25 * where * np.exp(-0.7 * far) + 3.2
flake = smooth(size * smooth(chipn, 0.36, 0.86) - main_d, -0.6, 0.9) * face
flake2 = smooth(size * 0.6 * smooth(chipn, 0.42, 0.9) - main_d, -0.6, 0.9) * face  # さらに深い層

# ひびの近くにも「届く時刻」を広げる（縁の欠けや光がひびと一緒に現れるように）
seen = (arrive < 8).astype(np.uint8)
_, idx = cv2.distanceTransformWithLabels(1 - seen, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
lut = np.zeros(idx.max() + 1, np.float32)
lut[idx[seen > 0]] = arrive[seen > 0]
arrival = lut[idx]
arrival = np.clip(arrival, 0, None)
arrival /= np.percentile(arrival[face], 99.7)
arrival = np.clip(arrival + 0.05 * (flake > 0.3), 0, 1)

# 6. 陰影。光は左上から
relief = -(3.2 * cv2.GaussianBlur(depth, (0, 0), 1.0) + 0.9 * cv2.GaussianBlur(hair, (0, 0), 0.7)
           + 1.7 * cv2.GaussianBlur(flake, (0, 0), 0.9) + 1.5 * cv2.GaussianBlur(flake2, (0, 0), 0.9))
# 破片ごとに、わずかに傾いて浮く
tilt = np.zeros((H, W), np.float32)
for region, box in shards:
    v = tilt[box[0]:box[1], box[2]:box[3]]
    gy, gx = np.mgrid[0:region.shape[0], 0:region.shape[1]].astype(np.float32)
    a, b = rng.normal(0, 1, 2) * 0.05
    lift = rng.normal(0, 0.035) + (a * (gx / region.shape[1] - 0.5) + b * (gy / region.shape[0] - 0.5))
    v[region] = lift[region]
relief = relief.astype(np.float32)
gx = cv2.Sobel(relief, cv2.CV_32F, 1, 0, ksize=3) / 8
gy = cv2.Sobel(relief, cv2.CV_32F, 0, 1, ksize=3) / 8
light = np.clip(-(gx * 0.62 + gy * 0.78), -1, 1)

bgr = img[..., :3] / 255
lum = bgr.mean(2, keepdims=True)
grain = (0.7 + 0.6 * fbm(7, 2))[..., None]
fibre = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), sigmaX=0.7, sigmaY=9)
fibre = ((fibre - fibre.mean()) / fibre.std() * 0.13 + 1)[..., None]
under = np.array([0.30, 0.43, 0.56], np.float32) * (0.22 + 0.72 * lum) * grain  # 下塗り
wood = np.array([0.10, 0.19, 0.31], np.float32) * (0.22 + 0.85 * lum) * fibre * grain
out = bgr * (1 + tilt[..., None])
# ひびに沿って煤と汚れがしみる
soot = np.clip(0.36 * np.exp(-main_d / 9) + 0.5 * cv2.GaussianBlur(hair, (0, 0), 2.6), 0, 0.55)[..., None]
out = out * (1 - soot * np.array([1.0, 0.9, 0.78], np.float32))
out = out * (1 - flake[..., None]) + under * flake[..., None]
out = out * (1 - flake2[..., None]) + wood * flake2[..., None]
out = out * (1 + 0.8 * np.maximum(light, 0)[..., None]) * (1 + 1.0 * np.minimum(light, 0)[..., None])
out = out * (1 - 0.74 * hair[..., None])
core = np.clip(depth, 0, 1)
out = out * (1 - 0.95 * core[..., None]) + np.array([0.012, 0.016, 0.03]) * 0.95 * core[..., None]
alpha = img[..., 3] * (1 - 0.0 * core)
cv2.imwrite(M + 'koomote_cracked.png', np.dstack([np.clip(out, 0, 1) * 255, alpha]).astype(np.uint8))

inner = np.clip(cv2.GaussianBlur(depth, (0, 0), 0.6) * 1.15, 0, 1) * (0.45 + 0.75 * fbm(120, 3))
wide = 0.5 * cv2.GaussianBlur(depth, (0, 0), 7) * 4 + 0.5 * cv2.GaussianBlur(depth, (0, 0), 22) * 6
wide = np.clip(wide * (0.4 + 0.8 * patch) * np.exp(-0.5 * far), 0, 1)
data = np.dstack([wide, np.clip(inner, 0, 1), arrival])  # OpenCV は BGR の順
cv2.imwrite(M + 'crack_map.png', (data * 255).astype(np.uint8))

polys = []
for region, box in shards:
    pad = cv2.copyMakeBorder(region.astype(np.uint8), 1, 1, 1, 1, cv2.BORDER_CONSTANT)
    cs, _ = cv2.findContours(pad, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    c = max(cs, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, 1.3, True)[:, 0].astype(float) - 1 + [box[2], box[0]]
    polys.append(dict(area=float(region.sum() / total), points=[[round(x / W, 4), round(y / H, 4)] for x, y in c]))
polys = [p for p in polys if len(p['points']) > 2]
ys, xs = np.nonzero((flake > 0.5) | (depth > 0.8))
pick = rng.choice(len(ys), 150, replace=False)
crumbs = [[round(xs[i] / W, 4), round(ys[i] / H, 4), round(float(arrival[ys[i], xs[i]]), 3)] for i in pick]
with open('src/Kotonoha/crackShards.ts', 'w', encoding='utf-8', newline='\n') as f:
    f.write('// scripts/kotonoha_cracks.py が書き出す。手で直さない\n')
    f.write('export const crackData: { shards: { area: number; points: number[][] }[]; crumbs: number[][] } = ')
    f.write(json.dumps(dict(shards=polys, crumbs=crumbs), separators=(',', ':')) + ';\n')
print('破片', len(polys), '点', sum(len(p['points']) for p in polys))
