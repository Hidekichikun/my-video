"""I'm not that strong「なめらか版」用の素材づくり → public/im-not-that-strong/flow/
- 横顔・後ろ姿・盾のJPGから灰色の背景を抜く（四角い枠が見えないように）
- 白い翼：つぶれて灰色になった所に、黒い翼の絵に残っている羽の細かい模様を戻す
"""
import numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd

B = Path(__file__).resolve().parent.parent / "public" / "im-not-that-strong"
OUT = B / "flow"
OUT.mkdir(exist_ok=True)


def blur_in(v, m, s):
    w = np.maximum(nd.gaussian_filter(m.astype(np.float32), s), 1e-4)
    return np.dstack([nd.gaussian_filter(v[..., c] * m, s) / w for c in range(3)])


def big(mask, least):
    lab, n = nd.label(mask)
    size = nd.sum(mask, lab, range(1, n + 1))
    return np.isin(lab, 1 + np.flatnonzero(size > least))


def cut(name):
    """背景の色を推定し、そこからの差で透明度を決める。境目の細い髪や羽もそのまま残る"""
    rgb = np.asarray(Image.open(B / "angles" / f"{name}.jpg").convert("RGB")).astype(np.float32)
    lum = rgb @ [0.299, 0.587, 0.114]
    rough = nd.gaussian_gradient_magnitude(lum, 1.5)
    bg = big((lum > 46) & (lum < 95) & (rgb.max(2) - rgb.min(2) < 32) & (rough < 3.5), 1500)
    for s in (60, 40):
        model = blur_in(rgb, bg, s)
        diff = np.abs(nd.gaussian_filter(rgb, (1, 1, 0)) - model).max(2)
        bg = big((diff < 9) & (rough < 4.5), 1200)
    core = nd.binary_erosion(big(~nd.binary_dilation(bg, iterations=2), 400), iterations=1)
    core = nd.gaussian_filter(core.astype(np.float32), 1.2)
    return rgb, model, core


def unmix(rgb, model, core):
    dark = (model - rgb) / np.maximum(model, 1)
    light = (rgb - model) / (255 - model)
    a = np.maximum(dark, light).max(2)
    a = np.clip((a - 0.09) / 0.91, 0, 1)
    a = np.maximum(a, core)
    fg = np.where(a[..., None] > 0.02, (rgb - model * (1 - a[..., None])) / np.maximum(a[..., None], 0.02), 0)
    return np.dstack([np.clip(fg, 0, 255), a * 255]).astype(np.uint8)


for n in ["angle_left", "angle_right", "angle_rear", "shield_1", "shield_2"]:
    rgb, model, core = cut(n)
    Image.fromarray(unmix(rgb, model, core)).save(OUT / f"{n}.png")
    if n == "angle_rear":
        w = np.asarray(Image.open(B / "angles" / "angle_rear_white.jpg").convert("RGB")).astype(np.float32)
        Image.fromarray(unmix(w, model, core)).save(OUT / "angle_rear_white.png")


def load(d, n):
    return np.asarray(Image.open(B / d / f"{n}.png").convert("RGBA")).astype(np.float32)


def sprites(d):
    """ばらの羽の絵（07）を1枚ずつ切り出し、軸を縦・羽先を下にそろえる"""
    k = load(d, "07_wing_L_detail")
    lab, n = nd.label(load("layers", "07_wing_L_detail")[..., 3] > 90)
    out = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if len(ys) < 1500:
            continue
        ang = np.degrees(0.5 * np.arctan2(2 * np.cov(xs, ys)[0, 1], xs.var() - ys.var()))
        c = k.copy()
        c[..., 3] *= nd.binary_dilation(lab == i, iterations=1)
        im = Image.fromarray(c.astype(np.uint8)).crop((xs.min() - 3, ys.min() - 3, xs.max() + 4, ys.max() + 4))
        im = im.rotate(ang - 90, expand=True, resample=Image.BICUBIC)
        out.append(im.crop(im.getchannel("A").point(lambda v: 255 * (v > 40)).getbbox()))
    # 反った羽は敷き詰めに向かないので、細くまっすぐなものを使う
    return sorted(out, key=lambda m: m.width / m.height)


feathers = sprites("layers_white")
print("羽の枚数", len(feathers), [m.size for m in feathers])
max(sprites("layers"), key=lambda m: m.height).save(OUT / "feather.png")

# つぶれた所に敷く羽：羽先側から付け根へ順に重ねる
rng = np.random.default_rng(7)
sheet = Image.new("RGBA", (1280, 1280))
axis = np.radians(118)  # 羽先の向き（左下）
u, v = np.array([np.cos(axis), np.sin(axis)]), np.array([-np.sin(axis), np.cos(axis)])
root = np.array([590.0, 420.0])
for row in np.arange(620, -260, -40):
    for j, col in enumerate(np.arange(-420, 421, 27)):
        c = root + u * (row + rng.uniform(-9, 9)) + v * (col + (13 if int(row / 40) % 2 else 0) + rng.uniform(-4, 4))
        if not (-80 < c[0] < 1300 and -80 < c[1] < 1300):
            continue
        f = feathers[rng.integers(0, min(4, len(feathers)))]
        h = int(rng.uniform(112, 138))
        f = f.resize((int(rng.uniform(40, 48)), h), Image.LANCZOS)
        lean = -(np.degrees(axis) - 90) + col * 0.05 + rng.uniform(-5, 5)
        f = f.rotate(lean, expand=True, resample=Image.BICUBIC)
        x, y = int(c[0] - f.width / 2), int(c[1] - f.height / 2)
        sh = Image.new("RGBA", f.size, (120, 126, 142, 0))
        sh.putalpha(f.getchannel("A").point(lambda q: int(q * 0.55)))
        sheet.paste(sh, (x - 3, y + 5), sh)
        sheet.paste(f, (x, y), f)
fill = np.asarray(sheet).astype(np.float32)[..., :3] @ [0.299, 0.587, 0.114]

for n in ["03_wing_L_base", "04_wing_L_upper", "05_wing_L_middle", "06_wing_L_primary"]:
    k, w = load("layers", n), load("layers_white", n)
    a = k[..., 3] / 255
    norm = lambda q, s: nd.gaussian_filter(q * a, s) / np.maximum(nd.gaussian_filter(a, s), 1e-3)
    wl = w[..., :3] @ [0.299, 0.587, 0.114]
    lum = k[..., :3] @ [0.299, 0.587, 0.114]
    # 黒い絵で暗くつぶれている所ほど 1
    flat = np.clip((17 - norm(lum, 5)) / 7, 0, 1)
    flat = nd.gaussian_filter(flat, 2.5)
    art = 224 + (wl - norm(wl, 40)) * 0.9
    tile = 225 + (fill - 214) * 0.85
    v_ = art * (1 - flat) + tile * flat
    v_ = np.maximum(v_, 176 + (v_ - 176) * 0.25)  # 端に残る黒い筋を消す
    im = np.dstack([np.clip(v_[..., None] * np.array([0.975, 0.985, 1.0]), 0, 255), w[..., 3]]).astype(np.uint8)
    Image.fromarray(im).save(OUT / f"{n}_white.png")
