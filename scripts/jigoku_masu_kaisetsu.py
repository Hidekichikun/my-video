"""「地獄の一日 函量所」の最後につく、大人向けの解説画面（声なし）。加工していない模本の絵と、短い説明を3枚見せる。しくみは鶏地獄と同じ

  python scripts/jigoku_masu_kaisetsu.py still 5,14,24          → out/jigoku_masu/kaisetsu_<秒>.jpg
  python scripts/jigoku_masu_kaisetsu.py join <解説なしの本編> <書き出し先>  → 本編は圧縮し直さず、後ろに解説をつなぐ
"""
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import jigoku_tori_kaisetsu as K
from jigoku_ugokue import F32, H, ROOT, W

K.OUT = ROOT / "out/jigoku_masu"
# (絵 [(画像, x0, y0, x1, y1)…], 見出し, 見出しの横の小さな字, 説明, いちばん下の小さな字, 秒)
K.PAGES = [
    ([(41, 0, 14, 2066, 1052)], "地獄草紙", "国宝　十二世紀　奈良国立博物館蔵", ["お経に説かれた、小さな地獄を、", "文章と絵で、つたえる絵巻です。"], "上の絵は、明治時代の写し（模本）。一番目の場面、屎糞所（しふんじょ）", 9.0),
    ([(42, 0, 14, 2162, 1052)], "函量所", "かんりょうしょ　二番目の場面", ["ますの量をごまかし、人々を苦しめた者が、落ちる地獄。", "燃える鉄の炭を、いつまでも、はかりつづけます。"], "上の絵は、明治時代の写し（模本）。左の文章のはじめに、「函量所」と書かれている", 10.0),
    ([(42, 1194, 14, 2162, 1052), (42, 1770, 200, 2010, 440)], "三つの目", "明治十八年の写し　東京国立博物館蔵", ["この鬼の目は、ほんとうに、三つ描かれています。", "ふえていく目と、からのますと、六太の話は、創作です。"],
     "絵：「地獄草紙（模本）」高取熊稚模　東京国立博物館蔵（ColBase）を加工　　声：VOICEVOX:冥鳴ひまり　VOICEVOX:青山龍星", 11.0),
]
K.DUR = K.LEAD + sum(p[-1] for p in K.PAGES) + 0.6


def page(crops, head, side, body, foot, _):
    h, gap = 610, 40
    pics = []
    for n, x0, y0, x1, y1 in crops:
        src = cv2.imdecode(np.fromfile(str(K.SRC / f"A-1546_E01058{n}.jpg"), np.uint8), 1)[y0:y1, x0:x1]
        w = round(src.shape[1] * h / src.shape[0])
        pics.append(cv2.resize(src, (w, h), interpolation=cv2.INTER_AREA if h < src.shape[0] else cv2.INTER_CUBIC))
    im = np.zeros((H, W, 3), F32)
    im[:] = (6, 7, 9)
    x = (W - sum(p.shape[1] for p in pics) - gap * (len(pics) - 1)) // 2
    for p in pics:
        im[70:70 + h, x:x + p.shape[1]] = p.astype(F32) * [0.66, 0.74, 0.78]
        x += p.shape[1] + gap
    g = Image.fromarray(im.astype(np.uint8)[..., ::-1].copy())
    d = ImageDraw.Draw(g)
    f = lambda s: ImageFont.truetype(K.FONT, s)
    d.text((110, 790), head, font=f(66), fill=(205, 40, 28), anchor="ls")
    d.text((110 + d.textlength(head, font=f(66)) + 36, 788), side, font=f(34), fill=(170, 160, 145), anchor="ls")
    for i, s in enumerate(body):
        d.text((110, 872 + i * 68), s, font=f(46), fill=(232, 224, 208), anchor="ls")
    d.text((110, 1030), foot, font=f(27), fill=(140, 132, 120), anchor="ls")
    return np.asarray(g)[..., ::-1]


K.page = page

if __name__ == "__main__":
    K.OUT.mkdir(parents=True, exist_ok=True)
    if sys.argv[1] == "still":
        for t in sys.argv[2].split(","):
            cv2.imencode(".jpg", K.frame(K.frames(), float(t)), [1, 92])[1].tofile(str(K.OUT / f"kaisetsu_{float(t):04.1f}.jpg"))
    else:
        K.join(sys.argv[2], sys.argv[3])
