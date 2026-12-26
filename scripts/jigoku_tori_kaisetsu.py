"""「地獄の一日 鶏地獄」の最後につく、大人向けの解説画面（声なし）。加工していない模本の絵と、短い説明を3枚見せる

  python scripts/jigoku_tori_kaisetsu.py still 5,14,24          → out/jigoku_tori/kaisetsu_<秒>.jpg
  python scripts/jigoku_tori_kaisetsu.py join <解説なしの本編> <書き出し先>  → 本編は圧縮し直さず、後ろに解説をつなぐ
"""
import subprocess
import sys
import wave

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import jigoku_ugokue as J
from jigoku_ugokue import F32, FFMPEG, FPS, H, W, ss

OUT = J.ROOT / "out/jigoku_tori"
FONT = str(J.ROOT / "public/fonts/ShipporiMincho-SemiBold.ttf")
SRC = J.ROOT / "photo/地獄の一日/colbase/tnm_A-1546"
SR = 44100
# (画像, 切りとる x0, x1, 見出し, 見出しの横の小さな字, 説明, いちばん下の小さな字, 秒)
PAGES = [
    (43, 0, 3000, "地獄草紙", "国宝　十二世紀　奈良国立博物館蔵", ["お経に説かれた、小さな地獄を、", "文章と絵で、つたえる絵巻です。"], "上の絵は、明治時代の写し（模本）", 9.0),
    (45, 0, 2830, "鶏地獄", "四番目の場面", ["争いを好み、生き物を悩ませた者が、落ちる地獄。", "炎をまとった鶏に、くりかえし、ふまれます。"], "上の絵は、明治時代の写し（模本）。左の文章に、地獄のことが書かれている", 10.0),
    (45, 962, 2830, "色のない鶏", "明治十八年の写し　東京国立博物館蔵", ["この写しの鶏は、ほんとうに、線だけで描かれています。", "動画の色と炎、弥助の話は、創作です。"],
     "絵：「地獄草紙（模本）」高取熊稚模　東京国立博物館蔵（ColBase）を加工　　声：VOICEVOX:冥鳴ひまり　VOICEVOX:青山龍星", 11.0),
]
LEAD = 0.8  # 本編の無音のあと、最初の1枚が出るまで
DUR = LEAD + sum(p[-1] for p in PAGES) + 0.6


def page(n, x0, x1, head, side, body, foot, _):
    src = cv2.imdecode(np.fromfile(str(SRC / f"A-1546_E01058{n}.jpg"), np.uint8), 1)[14:1052, x0:x1]
    h = 610
    pic = cv2.resize(src, (round(src.shape[1] * h / src.shape[0]), h), interpolation=cv2.INTER_AREA)
    im = np.zeros((H, W, 3), F32)
    im[:] = (6, 7, 9)
    x = (W - pic.shape[1]) // 2
    im[70:70 + h, x:x + pic.shape[1]] = pic.astype(F32) * [0.66, 0.74, 0.78]
    g = Image.fromarray(im.astype(np.uint8)[..., ::-1].copy())
    d = ImageDraw.Draw(g)
    f = lambda s: ImageFont.truetype(FONT, s)
    d.text((110, 790), head, font=f(66), fill=(205, 40, 28), anchor="ls")
    d.text((110 + d.textlength(head, font=f(66)) + 36, 788), side, font=f(34), fill=(170, 160, 145), anchor="ls")
    for i, s in enumerate(body):
        d.text((110, 872 + i * 68), s, font=f(46), fill=(232, 224, 208), anchor="ls")
    d.text((110, 1030), foot, font=f(27), fill=(140, 132, 120), anchor="ls")
    return np.asarray(g)[..., ::-1]


def frames():
    ims, at = [], LEAD
    for p in PAGES:
        ims.append((at, at + p[-1], page(*p).astype(F32)))
        at += p[-1]
    return ims


def frame(ims, t):
    for a, b, im in ims:
        if a <= t < b:
            return (im * float(ss(a, a + 1.0, t) * (1 - ss(b - 0.8, b, t)))).astype(np.uint8)
    return np.zeros((H, W, 3), np.uint8)


def wind(path):
    """遠くの風だけ。本編の無音から、ゆっくり入って消える"""
    n = round(DUR * SR)
    t, r = np.arange(n) / SR, np.random.default_rng(3)
    F = np.fft.rfft(r.standard_normal(n))
    F *= np.exp(-((np.log(np.maximum(np.fft.rfftfreq(n, 1 / SR), 1) / 190)) ** 2) / 0.8)
    a = np.fft.irfft(F, n)
    a = a / np.abs(a).max() * 0.10 * (1 + 0.5 * np.sin(t * 0.7)) * np.clip((t - 0.5) / 4, 0, 1) * np.clip((DUR - 0.3 - t) / 3, 0, 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((a * 32767).astype(np.int16).tobytes())


def ff(*a, **k):
    return subprocess.run([str(FFMPEG), "-y", "-loglevel", "error", *map(str, a)], check=True, **k)


def join(main, dst):
    ims, wav, seg, lst = frames(), OUT / "_k.wav", OUT / "_k.mp4", OUT / "_k.txt"
    wind(wav)
    p = subprocess.Popen([str(FFMPEG), "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-", "-i", str(wav),
                          # 本編（jigoku_ugokue.join）と同じ設定にして、圧縮し直さずにつなげるようにする
                          "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                          "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-c:a", "aac", "-b:a", "256k", str(seg)], stdin=subprocess.PIPE)
    for i in range(round(DUR * FPS)):
        p.stdin.write(cv2.imencode(".jpg", frame(ims, i / FPS), [cv2.IMWRITE_JPEG_QUALITY, 97])[1].tobytes())
    p.stdin.close()
    if p.wait():
        raise SystemExit("ffmpeg で失敗")
    lst.write_text(f"file '{J.Path(main).resolve().as_posix()}'\nfile '{seg.resolve().as_posix()}'\n", encoding="utf8")
    ff("-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", "-movflags", "+faststart", dst)
    for f in (wav, seg, lst):
        f.unlink()


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    if sys.argv[1] == "still":
        for t in sys.argv[2].split(","):
            cv2.imencode(".jpg", frame(frames(), float(t)), [1, 92])[1].tofile(str(OUT / f"kaisetsu_{float(t):04.1f}.jpg"))
    else:
        join(sys.argv[2], sys.argv[3])
