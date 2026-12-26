"""December Lights: Codex 透過素材の後処理

- クロマキーで抜けてしまったマフラーの編み目・髪のハイライトの「穴」（外周につながらない透過領域）を周囲の色で埋める
- 完全透過ピクセルの RGB を最寄りの不透明色で塗り、テクスチャ補間時の緑のにじみ（フリンジ）を防ぐ

入力: public/december-lights/cutout/*.png（変更しない）
出力: public/december-lights/cutout_fixed/*.png
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "december-lights" / "cutout"
DST = ROOT / "public" / "december-lights" / "cutout_fixed"
# 髪のハイライトが抜けた所など、暗い穴でも埋める範囲（x0, y0, x1, y1、元画像のピクセル）
EXTRA_FILL = {"char_lookup": [(190, 200, 470, 620)]}
NAMES = ["char_front", "char_side", "char_back34", "char_back", "char_run_01", "char_lookup"]


def fill_color(rgb: np.ndarray, known: np.ndarray, target: np.ndarray) -> np.ndarray:
    """target 画素の色を、known 画素からの正規化ガウス補間で求める（小→大の sigma で順に埋める）"""
    out = rgb.copy()
    remaining = target.copy()
    w = known.astype(np.float64)
    for sigma in (1.5, 3.0, 6.0, 12.0, 24.0):
        if not remaining.any():
            break
        num = np.stack([nd.gaussian_filter(rgb[..., c] * w, sigma) for c in range(3)], -1)
        den = nd.gaussian_filter(w, sigma)[..., None]
        ok = remaining & (den[..., 0] > 0.05)
        out[ok] = num[ok] / den[ok]
        remaining &= ~ok
    if remaining.any():
        _, idx = nd.distance_transform_edt(~known, return_indices=True)
        out[remaining] = rgb[idx[0], idx[1]][remaining]
    return out


def process(name: str) -> None:
    im = np.array(Image.open(SRC / f"{name}.png").convert("RGBA")).astype(np.float64)
    rgb, a = im[..., :3], im[..., 3]

    # 外周につながらない半透明〜透過領域 = キーイングの穴
    lab, _ = nd.label(a < 250)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    candidates = (lab > 0) & ~np.isin(lab, border)

    # 周りが明るい穴（マフラー・肌）は全部埋める。
    # 周りが暗い穴（髪）は小さいものだけ埋める（髪の束の間から見える本物の背景は残す）
    opaque = a >= 250
    lum_img = rgb.mean(-1)
    small_limit = 0.0004 * a.size
    holes = np.zeros_like(candidates)
    ids = np.unique(lab[candidates])
    objs = nd.find_objects(lab)
    for i in ids:
        sl = objs[i - 1]
        sl = (slice(max(sl[0].start - 3, 0), sl[0].stop + 3), slice(max(sl[1].start - 3, 0), sl[1].stop + 3))
        region = lab[sl] == i
        ring = nd.binary_dilation(region, iterations=3) & ~region & opaque[sl]
        ring_lum = lum_img[sl][ring].mean() if ring.any() else 0.0
        cy = (sl[0].start + sl[0].stop) / 2
        cx = (sl[1].start + sl[1].stop) / 2
        in_extra = any(x0 <= cx <= x1 and y0 <= cy <= y1 for x0, y0, x1, y1 in EXTRA_FILL.get(name, []))
        if ring_lum > 150 or region.sum() < small_limit or in_extra:
            holes[sl] |= region

    filled = fill_color(rgb, opaque, holes)
    # 編み目の影として少しだけ沈める（明るい所だけ）
    lum = filled[..., :3].mean(-1, keepdims=True)
    filled = np.where(holes[..., None] & (lum > 165), filled * 0.93, filled)
    rgb = np.where(holes[..., None], filled, rgb)
    a = np.where(holes, 255.0, a)

    # 透過画素の RGB を最寄りの不透明色で塗る（バイリニア補間で緑が混ざらないように）
    solid = a >= 128
    _, idx = nd.distance_transform_edt(~solid, return_indices=True)
    bleed = rgb[idx[0], idx[1]]
    rgb = np.where((a < 128)[..., None], bleed, rgb)

    out = np.concatenate([np.clip(rgb, 0, 255), a[..., None]], -1).astype(np.uint8)
    DST.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out, "RGBA").save(DST / f"{name}.png")
    print(f"{name}: filled {int(holes.sum())} px")


if __name__ == "__main__":
    for n in NAMES:
        process(n)
