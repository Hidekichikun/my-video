import os
import shutil
import numpy as np
from PIL import Image

dl_dir = r"C:\Users\hiden\Downloads"
src_dir = r"C:\Users\hiden\my-video\photo\I'm not that strong"
ang_dir = r"public\im-not-that-strong\angles"
os.makedirs(ang_dir, exist_ok=True)

# Copy newly downloaded shield images into photo folder if present
shield_files = [
    "u2944115231_Full-body_straight-on_front_view_centered_symmetr_26df8197-3dc4-4db5-afbb-c086c69973af_1.png",
    "u2944115231_Full-body_straight-on_front_view_centered_symmetr_26df8197-3dc4-4db5-afbb-c086c69973af_2.png",
    "u2944115231_Full-body_straight-on_front_view_centered_symmetr_1352b3fd-025d-43d4-bace-86b7d5b318aa_0.png",
]
for fn in shield_files:
    p_dl = os.path.join(dl_dir, fn)
    p_dst = os.path.join(src_dir, fn)
    if os.path.exists(p_dl) and not os.path.exists(p_dst):
        shutil.copy2(p_dl, p_dst)

mapping = {
    "angle_left.jpg": "u2944115231_Full-body_exact_90-degree_side_profile_facing_lef_bf4321d5-4518-41a8-b20f-576ac46338ac_0.png",
    "angle_right.jpg": "u2944115231_Full-body_exact_90-degree_side_profile_facing_the_4f105a25-1363-4301-b756-e83f637887a3_0.png",
    "angle_rear.jpg": "u2944115231_Full-body_straight-on_rear_view_camera_directly_b_7d7f1894-6330-4d9b-8055-971e92964a53_3.png",
    "shield_1.jpg": shield_files[0],
    "shield_2.jpg": shield_files[1],
    "shield_3.jpg": shield_files[2],
}

for out_name, src_name in mapping.items():
    im = Image.open(os.path.join(src_dir, src_name)).convert("RGB")
    arr = np.array(im)
    h, w, _ = arr.shape
    # Patch tiny top-right vertical text with clean dark bg from top-left corner
    bg_sample = arr[int(h * 0.01) : int(h * 0.22), int(w * 0.01) : int(w * 0.08)]
    patch_w = w - int(w * 0.93)
    arr[0 : int(h * 0.22), int(w * 0.93) : w] = np.array(
        Image.fromarray(bg_sample).resize((patch_w, int(h * 0.22)))
    )
    im2 = Image.fromarray(arr)
    im2.thumbnail((1280, 1280), Image.LANCZOS)
    im2.save(os.path.join(ang_dir, out_name), "JPEG", quality=92, optimize=True)
    print("Saved angle:", out_name, im2.size)

lay_dir = r"public\im-not-that-strong\layers"
w_dir = r"public\im-not-that-strong\layers_white"
os.makedirs(w_dir, exist_ok=True)

wing_and_dress = [
    "03_wing_L_base.png",
    "04_wing_L_upper.png",
    "05_wing_L_middle.png",
    "06_wing_L_primary.png",
    "07_wing_L_detail.png",
    "08_wing_R_base.png",
    "09_wing_R_upper.png",
    "10_wing_R_middle.png",
    "11_wing_R_primary.png",
    "12_wing_R_detail.png",
    "16_dress_lower.png",
    "17_dress_fabric_L.png",
    "18_dress_fabric_R.png",
]


def to_white_pearl(arr_rgba: np.ndarray, preserve_skin: bool = False) -> np.ndarray:
    rgb = arr_rgba[:, :, :3].astype(np.float32) / 255.0
    a = arr_rgba[:, :, 3]
    lum = 0.299 * rgb[:, :, 0] + 0.587 * rgb[:, :, 1] + 0.114 * rgb[:, :, 2]
    inv = 1.0 - lum
    # Map deep black -> luminous pearl white (0.97), grey highlights -> soft silver shading (0.58)
    w_lum = np.clip(0.55 + 0.43 * (inv**1.2), 0.0, 1.0)
    out_r = np.clip(w_lum * 1.00, 0, 1)
    out_g = np.clip(w_lum * 0.99, 0, 1)
    out_b = np.clip(w_lum * 1.02, 0, 1)
    out_rgb = np.stack([out_r, out_g, out_b], axis=-1)

    if preserve_skin:
        warm = rgb[:, :, 0] - rgb[:, :, 2]
        skin_mask = np.clip((lum - 0.26) / 0.16, 0, 1) * np.clip(
            (warm + 0.01) / 0.05, 0, 1
        )
        skin_mask = skin_mask[:, :, None]
        out_rgb = out_rgb * (1.0 - skin_mask) + rgb * skin_mask

    res = np.zeros_like(arr_rgba)
    res[:, :, :3] = (out_rgb * 255.0).astype(np.uint8)
    res[:, :, 3] = a
    return res


for fn in wing_and_dress:
    im = Image.open(os.path.join(lay_dir, fn)).convert("RGBA")
    out = Image.fromarray(to_white_pearl(np.array(im), preserve_skin=False))
    out.save(os.path.join(w_dir, fn), "PNG", optimize=True)

im_b = Image.open(os.path.join(lay_dir, "13_body.png")).convert("RGBA")
out_b = Image.fromarray(to_white_pearl(np.array(im_b), preserve_skin=True))
out_b.save(os.path.join(w_dir, "13_body.png"), "PNG", optimize=True)
print("Generated 14 white wing/dress layers")

im_e = Image.open(os.path.join(lay_dir, "21_eyes_closed.png")).convert("RGBA")
ae = np.array(im_e)[:, :, 3]
h, w = ae.shape
mid = w // 2
ys_l, xs_l = np.where(ae[:, :mid] > 40)
ys_r, xs_r = np.where(ae[:, mid:] > 40)
print(f"Left eye pct:  cx={xs_l.mean()/w*100:.2f}%, cy={ys_l.mean()/h*100:.2f}%")
print(f"Right eye pct: cx={(xs_r.mean()+mid)/w*100:.2f}%, cy={ys_r.mean()/h*100:.2f}%")
