"""言の葉葬なめらか版の素材づくり：伏せた二つの面の背景から古い般若を消し、継ぎ目の無い1枚にする。
   python scripts/kotonoha_flow_assets.py → public/kotonoha/stills/20_fallen_plate.jpg"""
import cv2
import numpy as np

S = "public/kotonoha/stills/"
src = cv2.resize(cv2.imread(S + "15_fallen_masks_ember.png"), (1920, 1080), interpolation=cv2.INTER_AREA).astype(np.float32)
# 残す範囲（小面と床）。もとの版のマスクと同じ形
keep = np.zeros((1080, 1920), np.float32)
q = lambda a, b, c, n=24: [((1 - u) ** 2 * np.array(a) + 2 * u * (1 - u) * np.array(b) + u * u * np.array(c)) for u in np.linspace(0, 1, n)]
poly = [(-40, -40), (795, -40), (795, 277), *q((795, 277), (976, 359), (948, 614)), (876, 683), (714, 692), (762, 802), (1980, 802), (1980, 1140), (-40, 1140)]
cv2.fillPoly(keep, [np.array(poly, np.int32)], 1)
# 上の壁はもとの絵をそのまま使える（般若の角は y≈115 から）
top = 1 - np.clip((np.arange(1080) - 60) / 45, 0, 1)
keep = np.maximum(cv2.GaussianBlur(keep, (0, 0), 16), top[:, None].astype(np.float32))[..., None]
# 壁の色を行ごとに、面と面のすき間（左）と右端から拾って横につなぐ
row = lambda a, b: cv2.GaussianBlur(np.median(src[:, a:b], axis=1)[:, None], (1, 121), 30)[:, 0]
left, right = row(800, 860), row(1850, 1915)
hold = lambda c, y: np.where(np.arange(1080)[:, None] < y, c, c[y])
left, right = hold(left, 330), hold(right, 540)
u = np.clip((np.arange(1920) - 830) / 1050, 0, 1)[None, :, None]
fill = left[:, None] * (1 - u) + right[:, None] * u
grain = cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (1080, 1920)).astype(np.float32), (0, 0), 1.1)
fill += (grain * 4)[..., None]
cv2.imwrite(S + "20_fallen_plate.jpg", np.clip(src * keep + fill * (1 - keep), 0, 255), [1, 95])

M = "public/kotonoha/masks/"
# 般若：左の角の外側と耳の下に残った黒い切り抜きゴミを消し、欠けた顎を埋める
han = cv2.imread(M + "hannya_temple_cutout.png", cv2.IMREAD_UNCHANGED)
al = han[..., 3].copy()
wipe = np.zeros_like(al)
cv2.fillPoly(wipe, [np.array([(0, 45), (24, 45), (20, 90), (26, 130), (40, 166), (63, 201), (93, 233), (108, 245), (70, 249), (0, 249)], np.int32)], 255)
cv2.fillPoly(wipe, [np.array([(82, 138), (112, 146), (114, 186), (99, 174)], np.int32)], 255)
cv2.rectangle(wipe, (60, 445), (92, 490), 255, -1)
edge = cv2.GaussianBlur(wipe, (0, 0), 0.8)
al = (al * (1 - edge / 255.0)).astype(np.uint8)
chin = al.copy()
chin[:600] = 0
closed = cv2.morphologyEx(cv2.copyMakeBorder((chin > 128).astype(np.uint8) * 255, 80, 80, 80, 80, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (121, 121)))[80:-80, 80:-80]
hole = (closed > 0) & (al < 200)
hole[:640] = False
bgr = cv2.inpaint(han[..., :3], cv2.dilate(hole.astype(np.uint8), np.ones((5, 5))), 5, cv2.INPAINT_TELEA)
al = np.maximum(al, cv2.GaussianBlur(np.where(hole, 255, 0).astype(np.uint8), (0, 0), 1))
cv2.imwrite(M + "hannya_clean.png", np.dstack([bgr, al]))

# 小面（姫がかぶる方）：眉は前髪で半分隠れて黒い欠けに見えるので、かぶる面だけ眉を消す
koo = cv2.imread(M + "koomote_wood.png", cv2.IMREAD_UNCHANGED)
brow = np.zeros(koo.shape[:2], np.uint8)
for x0, x1 in ((58, 186), (384, 532)):
    zone = koo[170:270, x0:x1, :3].max(axis=2)
    brow[170:270, x0:x1] = (zone < cv2.GaussianBlur(zone, (0, 0), 40) - 14).astype(np.uint8) * 255
brow = cv2.dilate(brow, np.ones((13, 13)))
cv2.imwrite(M + "koomote_worn.png", np.dstack([cv2.inpaint(koo[..., :3], brow, 9, cv2.INPAINT_TELEA), koo[..., 3]]))

# 黒背景の「姫の後ろ姿」と「小面の裏」を切り抜く。裏面の目と口は向こうが見えるように抜く
def cutout(name, out, holes=()):
    im = cv2.imread(S + name)
    lum = im.max(axis=2)
    solid = cv2.morphologyEx((cv2.GaussianBlur(lum, (0, 0), 1.2) > 9).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid)
    big = (lab == 1 + st[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8)
    cs, _ = cv2.findContours(big, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    m = np.zeros_like(big)
    cv2.drawContours(m, cs, -1, 255, -1)
    m = cv2.GaussianBlur(cv2.erode(m, np.ones((3, 3))), (0, 0), 1.1)
    for x0, y0, x1, y1 in holes:
        # 穴はほぼ真っ黒。箱の中で一番大きい黒の塊を、なめらかな輪郭にして抜く
        k = (cv2.GaussianBlur(lum[y0:y1, x0:x1], (0, 0), 0.8) < 6).astype(np.uint8)
        k = cv2.morphologyEx(k, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        _, lb, sc, _ = cv2.connectedComponentsWithStats(k)
        k = (lb == 1 + sc[1:, cv2.CC_STAT_AREA].argmax()).astype(np.uint8) * 255
        c = max(cv2.findContours(k, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
        z = np.zeros_like(k)
        cv2.fillPoly(z, [cv2.convexHull(c)], 255)
        z = cv2.GaussianBlur(z, (0, 0), 1.6)
        m[y0:y1, x0:x1] = np.minimum(m[y0:y1, x0:x1], 255 - z)
    cv2.imwrite(M + out, np.dstack([im, m]))


cutout("19_hime_back.jpg", "hime_back.png")
cutout("18_koomote_back.jpg", "koomote_back.png", [(315, 470, 440, 530), (570, 470, 710, 530), (410, 705, 610, 765)])
