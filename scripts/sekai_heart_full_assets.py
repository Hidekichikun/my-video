"""
「世界はまだ途中」横型 16:9 フル MV（SekaiMadaTochuHeartFull）の素材生成スクリプト。
photo/世界はまだ途中/ の既存画像を public/sekai-heart-full/ に 1920x1080 で最適化出力する（元画像は変更しない）。
"""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "photo", "世界はまだ途中")
OUT = os.path.join(ROOT, "public", "sekai-heart-full")
os.makedirs(OUT, exist_ok=True)

W, H = 1920, 1080
DX0, DY0, DW = 0.09, 0.075, 0.82
DH = DW


def load(rel: str, size=None) -> np.ndarray:
    im = Image.open(os.path.join(SRC, rel)).convert("RGB")
    if size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255.0


def save(arr: np.ndarray, name: str, q: int | None = 90) -> None:
    im = Image.fromarray(np.clip(arr * 255 + 0.5, 0, 255).astype(np.uint8))
    p = os.path.join(OUT, name)
    if q is not None and (name.endswith(".jpg") or name.endswith(".jpeg")):
        im.save(p, quality=q, subsampling=0)
    else:
        im.save(p)
    print(f"wrote {name} {im.size}")


def smooth_noise(h: int, w: int, cell: int, seed: int) -> np.ndarray:
    r = np.random.default_rng(seed).standard_normal((h // cell + 2, w // cell + 2)).astype(np.float32)
    im = Image.fromarray(r, mode="F").resize((w, h), Image.BICUBIC)
    a = np.asarray(im)
    return a / (np.abs(a).max() + 1e-6)


# ---- スケッチブックの白い紙（c00）。下のクレヨンは絵の上に戻す ----
paper = load("crayon_v1/c00_sketchbook_page.png", (W, H))
mx, mn = paper.max(-1), paper.min(-1)
sat = (mx - mn) / (mx + 1e-4)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
crayon_mask = ((sat > 0.28) & (yy > H * 0.8)).astype(np.float32)
crayon_mask = (
    np.asarray(Image.fromarray((crayon_mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    / 255.0
)
save(paper, "page_blank.jpg", q=92)

x0, y0 = int(DX0 * W), int(DY0 * H)
dw, dh = int(DW * W), int(DH * H)

# 四辺を紙に馴染ませるソフトエッジ
m = 26
ramp = np.clip(
    np.minimum.reduce(
        [
            np.arange(dw)[None, :].repeat(dh, 0),
            (dw - 1 - np.arange(dw))[None, :].repeat(dh, 0),
            np.arange(dh)[:, None].repeat(dw, 1),
            (dh - 1 - np.arange(dh))[:, None].repeat(dw, 1),
        ]
    )
    / m,
    0,
    1,
)
edge = np.clip(ramp**1.5 * (1 + 0.15 * smooth_noise(dh, dw, 40, 3)), 0, 1)[..., None]


def on_paper(rel: str, multiply: bool = True) -> np.ndarray:
    art = load(rel, (dw, dh))
    out = paper.copy()
    region = out[y0 : y0 + dh, x0 : x0 + dw]
    put = region * art if multiply else art
    out[y0 : y0 + dh, x0 : x0 + dw] = region * (1 - edge) + put * edge
    c = crayon_mask[..., None]
    return out * (1 - c) + paper * c


# ---- スケッチブック用の全ページ（線画・クレヨン色・アニメ版） ----
PAGE_SPECS = [
    # (page_id, line_rel, color_rel, alive_rel)
    ("wakeup", "crayon_v1/c07b_wakeup_lineart.png", "crayon_v1/c07a_wakeup_color.png", "anime_v1/02a_room_night_color.png"),
    ("room", "crayon_v1/c01b_room_lineart.png", "crayon_v1/c01a_room_color.png", "anime_v1/02a_room_night_color.png"),
    ("rooftop", "crayon_v1/c02b_rooftop_lineart.png", "crayon_v1/c02a_rooftop_color.png", "anime_v1/01a_rooftop_bg_color.png"),
    ("globe", "crayon_v1/c08b_globe_lineart.png", "crayon_v1/c08a_globe_color.png", "anime_v1/17_globe_anime.png"),
    ("girl", "crayon_v1/c03b_girl_lineart.png", "crayon_v1/c03a_girl_color.png", "anime_v1/04_face_wonder.png"),
    ("boundary", "crayon_v1/c04b2_boundary_lineart.png", "crayon_v1/c04a2_boundary_color.png", "anime_v1/16_boundary_anime.png"),
    ("boundary2", "crayon_v1/c04b_boundary_lineart.png", "crayon_v1/c04a_boundary_color.png", "anime_v1/16_boundary_anime.png"),
    ("earth", "crayon_v1/c06b_earth_lineart.png", "crayon_v1/c06a_earth_color.png", "anime_v1/09a_earth_color.png"),
    ("stars", "crayon_v1/c05b2_stars_lineart.png", "crayon_v1/c05a2_stars_color.png", "anime_v1/18_stars_hill_anime.png"),
]

for pid, line_rel, color_rel, alive_rel in PAGE_SPECS:
    save(on_paper(line_rel, multiply=True), f"p_{pid}_line.jpg", q=90)
    save(on_paper(color_rel, multiply=True), f"p_{pid}_color.jpg", q=90)
    save(on_paper(alive_rel, multiply=False), f"p_{pid}_alive.jpg", q=90)


# ---- にじみフィールド（2種類：中央起点 & 指先起点） ----
def make_field(cx: float, cy: float, cx2: float | None, cy2: float | None, seed: int, name: str) -> None:
    u = (xx / W - DX0) / DW
    v = (yy / H - DY0) / DH
    d = np.hypot((u - cx) * 1.5, v - cy)
    if cx2 is not None and cy2 is not None:
        d = np.minimum(d, np.hypot((u - cx2) * 1.5, v - cy2) + 0.12)
    d = d / d[(u >= 0) & (u <= 1) & (v >= 0) & (v <= 1)].max()
    field = d + 0.12 * smooth_noise(H, W, 60, seed) + 0.05 * smooth_noise(H, W, 12, seed + 1)
    field = np.clip(field, 0, 1)
    Image.fromarray((field * 255).astype(np.uint8), mode="L").save(os.path.join(OUT, name))
    print(f"wrote {name}")


make_field(0.45, 0.34, 0.22, 0.44, 7, "field_stars.png")
make_field(0.50, 0.48, None, None, 17, "field_center.png")


# ---- 机（横型 16:9 用にワイド生成） ----
DW_, DH_ = 1600, 1024
dy, dx = np.mgrid[0:DH_, 0:DW_].astype(np.float32)
warp = smooth_noise(DH_, DW_, 90, 11) * 18 + smooth_noise(DH_, DW_, 25, 12) * 4
grain = 0.5 + 0.5 * np.sin((dy + warp) / 2.4) * (0.5 + 0.5 * smooth_noise(DH_, DW_, 30, 13))
plank = (np.floor((dy + 30) / 240) % 2) * 0.015
fine = smooth_noise(DH_, DW_, 2, 14) * 0.02
base = np.array([0.78, 0.66, 0.52], np.float32)
light = 0.78 + 0.32 * np.clip(1 - np.hypot(dx / DW_ - 0.15, dy / DH_ - 0.12) / 1.15, 0, 1) ** 1.4
desk = base[None, None] * ((0.94 + 0.06 * grain - plank + fine) * light)[..., None]
save(desk, "desk.jpg", q=90)


# ---- 3D ワールド用カット（anime_v1 + real_v1、すべて 1920x1080 に最適化） ----
WORLD_COPIES = [
    ("anime_v1/06a_new_world_color.png", "w_new_world.jpg"),
    ("anime_v1/11a_new_world_aerial_color.png", "w_new_world_aerial.jpg"),
    ("anime_v1/07_flying_green.png", "w_flying.jpg"),
    ("anime_v1/08_bridge_stars.png", "w_bridge_stars.jpg"),
    ("anime_v1/05_eye_macro.png", "w_eye.jpg"),
    ("anime_v1/14a_girl_bustup.png", "w_bustup.jpg"),
    ("anime_v1/14b_girl_face.png", "w_girl_face.jpg"),
    ("anime_v1/15_girl_fullbody_4k.png", "w_girl_full.jpg"),
    ("anime_v1/10_ending_smile.png", "w_ending_smile.jpg"),
    ("real_v1/s1_aerial_town_0.png", "w_town0.jpg"),
    ("real_v1/s1_aerial_town_1.png", "w_town1.jpg"),
    ("real_v1/s1_low_sea_1.png", "w_sea1.jpg"),
    ("real_v1/s1_low_sea_2.png", "w_sea2.jpg"),
    ("real_v1/s1_terrace_view_1.png", "w_terrace.jpg"),
    ("real_v1/s2_grassland_0.png", "w_grass.jpg"),
    ("real_v1/s2_night_city_0.png", "w_city0.jpg"),
    ("real_v1/s2_night_city_1.png", "w_city1.jpg"),
    ("real_v1/s2_night_city_2.png", "w_city2.jpg"),
    ("real_v1/s2_snow_mountains_0.png", "w_snow0.jpg"),
    ("real_v1/s2_snow_mountains_3.png", "w_snow3.jpg"),
    ("real_v1/s3_aurora_2.png", "w_aurora2.jpg"),
    ("real_v1/s3_aurora_3.png", "w_aurora3.jpg"),
    ("real_v1/s3_desert_0.png", "w_desert.jpg"),
    ("real_v1/s3_earth_real.png", "w_earth_real.jpg"),
    ("real_v1/s3_edge_of_space_1.png", "w_space1.jpg"),
    ("real_v1/s3_edge_of_space_2.png", "w_space2.jpg"),
    ("real_v1/s3_edge_of_space_3.png", "w_space3.jpg"),
    ("real_v1/s3_stars_hill_0.png", "w_real_stars.jpg"),
    ("real_v1/s3_waterfall_0.png", "w_waterfall.jpg"),
]

for rel, name in WORLD_COPIES:
    save(load(rel, (W, H)), name, q=91)

print("All assets generated successfully!")
