"""鬼・閻魔のセリフの男声の聞き比べ（VOICEVOXを起動してから使う）→ out/jigoku/oni_koe/oni_koe.mp4"""
import io, json, subprocess, sys, wave
import urllib.parse as P, urllib.request as U
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, str(Path(__file__).parent))
from jigoku_koe import LOOK, URL, post
from jigoku_ugokue import FFMPEG, ROOT

SR, OUT = 44100, ROOT / "out/jigoku/oni_koe"
OUT.mkdir(parents=True, exist_ok=True)
SERIFU = ["うそは、ついておらぬか", "一日だけ、見せてやる", "ひとつ、席が、あいておる", "活きよ、活きよ"]
# (番号, 名前, 話者, 高さ, 再生を遅くして体を大きく聞かせる倍率)
C = [("１", "青山龍星", 13, -0.06, 1.0), ("２", "青山龍星＋鬼の加工", 13, -0.06, 0.84), ("３", "麒ヶ島宗麟", 53, -0.05, 1.0),
     ("４", "麒ヶ島宗麟＋鬼の加工", 53, -0.05, 0.84), ("５", "玄野武宏", 11, -0.08, 1.0)]


def say(text, sp, pitch, big, narr=False):
    q = json.loads(post("audio_query?" + P.urlencode({"text": text, "speaker": sp})))
    kana = q["kana"]
    q.update(LOOK)
    if not narr:
        q.update(pitchScale=pitch, speedScale=0.80 / big)  # 遅くなる分だけ、先に速く読ませる
    with wave.open(io.BytesIO(post(f"synthesis?speaker={sp}", json.dumps(q).encode()))) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    if big != 1:
        a = np.interp(np.arange(0, len(a) - 1, big), np.arange(len(a)), a)
        a = np.tanh(a * 5) / 5 * 1.1
    a = a * 0.11 / np.sqrt((a[abs(a) > 0.01] ** 2).mean())
    print(sp, big, f"{len(a) / SR:.2f}秒 peak {abs(a).max():.2f}", kana)
    return a


gap = lambda s: np.zeros(int(s * SR))
narr = say("鬼が、言いました。", 14, 0, 1.0, True)
font = lambda z: ImageFont.truetype(str(ROOT / "public/fonts/ShipporiMincho-SemiBold.ttf"), z)
cap = cv2.VideoCapture(str(ROOT / "out/jigoku/oni.mp4"))
cap.set(1, 150)
bg = Image.fromarray(cv2.resize(cap.read()[1], (1280, 720))[..., ::-1]).point(lambda v: v * 0.4)
aud, cards = [], []
for no, name, sp, pitch, big in C:
    seg = [gap(0.8), narr, gap(0.1)]
    for s in SERIFU:
        seg += [say(s, sp, pitch, big), gap(0.6)]
    x = np.concatenate(seg)
    f = -(-len(x) * 30 // SR)
    aud.append(np.pad(x, (0, f * SR // 30 - len(x))))
    im = bg.copy()
    d = ImageDraw.Draw(im)
    for y, t, z, co in ((170, no, 110, (225, 30, 20)), (300, name, 58, (243, 226, 190)), *((420 + i * 62, "「" + s + "」", 36, (225, 210, 180)) for i, s in enumerate(SERIFU))):
        d.text((640, y), t, font=font(z), fill=co, anchor="mm", stroke_width=5, stroke_fill=(10, 5, 3))
    cards.append((cv2.imencode(".jpg", np.asarray(im)[..., ::-1])[1].tobytes(), f))
x = np.concatenate(aud)
r = np.random.default_rng(1).standard_normal(SR)
r = np.convolve(r, np.ones(9) / 9, "same") * np.exp(-np.arange(SR) / SR * 5.5)
n = 1 << (len(x) + SR).bit_length()
x = x + 0.22 * np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(r / np.sqrt((r ** 2).sum()), n), n)[:len(x)]  # 本編と同じくらいの残響
x = np.tanh(x * 1.8) * 0.8
with wave.open(str(OUT / "a.wav"), "wb") as w:
    w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
    w.writeframes((x * 32767).astype(np.int16).tobytes())
p = subprocess.Popen([str(FFMPEG), "-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "30", "-i", "-", "-i", str(OUT / "a.wav"),
                      "-c:v", "libx264", "-crf", "24", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(OUT / "oni_koe.mp4")], stdin=subprocess.PIPE)
t = 0
for j, f in cards:
    print("開始", round(t / 30, 1))
    t += f
    for _ in range(f):
        p.stdin.write(j)
p.stdin.close()
print("ffmpeg", p.wait(), round(len(x) / SR, 1), "秒")
(OUT / "a.wav").unlink()
for s in json.loads(U.urlopen(URL + "speakers").read()):
    if s["name"] in ("青山龍星", "麒ヶ島宗麟", "玄野武宏"):
        print("##", s["name"], json.loads(U.urlopen(URL + "speaker_info?speaker_uuid=" + s["speaker_uuid"]).read())["policy"][:500])
