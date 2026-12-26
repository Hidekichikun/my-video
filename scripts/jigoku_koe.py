"""「地獄の一日」の語り（冥鳴ひまり）と、鬼・閻魔のセリフ（青山龍星＋低く太くする加工）を VOICEVOX で作る。VOICEVOX を起動してから使う

  python scripts/jigoku_koe.py K001 K002   → voice/地獄の一日/K001.wav …（番号を省くと全部）

読みを直すときは YOMI に「行番号: 読ませる文」を足す（画面の文字は LINES のまま）
"""
import io
import json
import sys
import urllib.parse as P
import urllib.request as U
import wave
from pathlib import Path

import numpy as np

URL = "http://127.0.0.1:50021/"
DIR = Path(__file__).resolve().parent.parent / "voice/地獄の一日"
SPEAKER, SR = 14, 44100
LOOK = dict(speedScale=0.80, pitchScale=-0.03, intonationScale=0.3, pauseLengthScale=1.5, prePhonemeLength=0.1, postPhonemeLength=0.25,
            outputSamplingRate=SR, outputStereo=False)

LINES = {
    "K001": "これは、寺の蔵に、しまわれていた巻物です。",
    "K002": "悪い子にだけ、見せるものです。",
    "K101": "太吉という子が、いました。よく、うそをつく子でした。",
    "K102": "ある朝、目をさますと、知らない川のほとりにいました。",
    "K103": "老婆が、死んだ人の着物を、はいでいます。",
    "K104": "着物の重さで、罪の重さを、はかるのです。",
    "K105": "鬼が、言いました。「一日だけ、見せてやる」",
    "K201": "「うそは、ついておらぬか」",
    "K202": "男は、首を、横にふりました。",
    "K203": "鏡が、ひかりました。",
    "K204": "男のしたことが、すべて、うつっていました。",
    "K301": "人を、だました人たちです。",
    "K302": "燃えつきると、もとの体に、もどります。",
    "K303": "そして、また、燃えます。",
    "K304": "太吉は、いつ終わるのか、と、ききました。",
    "K305": "鬼は、答えませんでした。",
    "K401": "鬼には、目が、三つありました。",
    "K402": "三つとも、太吉を、見ていました。",
    "K403": "「ひとつ、席が、あいておる」",
    "K501": "夕方になると、つめたい風が、ふきます。",
    "K502": "「活きよ、活きよ」",
    "K503": "たおれていた人が、起きあがります。",
    "K504": "そして、朝から、くりかえします。",
    "K505": "地獄の一日は、人の世の、九百万年です。",
    "K601": "白い袖が、のびてきました。",
    "K602": "太吉は、それに、つかまりました。",
    "K603": "目をさますと、いつもの、ふとんの中でした。",
    "K604": "手首に、大きな手のあとが、残っていました。",
    "K701": "あなたは今日、うそをつきましたね。",
}
YOMI = {"K001": "これは、寺のくらに、しまわれていた巻物です。"}

# 鬼・閻魔のセリフ。(前につく語り, セリフ, 全体の長さ)。長さは、描き終えた映像の字とカメラに合わせて固定してある（44100 = 1秒）
ONI = {
    "K105": ("鬼が、言いました。", "一日だけ、見せてやる", 254957),
    "K201": ("", "うそは、ついておらぬか", 124656),
    "K403": ("", "ひとつ、席が、あいておる", 174518),
    "K502": ("", "活きよ、活きよ", 102547),
}
ONI_SPEAKER, BIG = 13, 0.84  # BIG：再生を遅くして、体の大きなものの声に聞かせる倍率


def post(path, data=b""):
    return U.urlopen(U.Request(URL + path, data=data, headers={"Content-Type": "application/json"}), timeout=90).read()


def speak(text, speaker=SPEAKER, **look):
    q = json.loads(post("audio_query?" + P.urlencode({"text": text, "speaker": speaker})))
    kana = q.get("kana")
    q.update({**LOOK, **look})
    with wave.open(io.BytesIO(post(f"synthesis?speaker={speaker}", json.dumps(q).encode()))) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    return a, kana


def even(a):
    return a * 0.11 / np.sqrt((a[abs(a) > 0.01] ** 2).mean())  # 行ごとの大きさをそろえる


def oni(k):
    before, text, length = ONI[k]
    head, kana0 = speak(before) if before else (np.zeros(0), "")
    head = even(head) if before else head
    speed = LOOK["speedScale"] / BIG  # 加工で遅くなる分だけ、先に速く読ませる
    while True:
        a, kana = speak(text, ONI_SPEAKER, pitchScale=-0.06, speedScale=speed)
        a = np.interp(np.arange(0, len(a) - 1, BIG), np.arange(len(a)), a)
        if len(head) + len(a) <= length:
            break
        speed *= 1.02
    print(k, f"読む速さ {speed * BIG:.2f}（語りは {LOOK['speedScale']:.2f}）、余り {(length - len(head) - len(a)) / SR:.2f}秒")
    return np.pad(np.concatenate([head, even(np.tanh(a * 5))]), (0, length - len(head) - len(a))), kana0 + " / " + kana


def make(k):
    if k in ONI:
        a, kana = oni(k)
    else:
        a, kana = speak(YOMI.get(k, LINES[k]))
        a = even(a)
    if abs(a).max() > 0.95:
        a *= 0.95 / abs(a).max()
    DIR.mkdir(parents=True, exist_ok=True)
    with wave.open(str(DIR / f"{k}.wav"), "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(SR)
        w.writeframes((a * 32767).astype(np.int16).tobytes())
    print(k, f"{len(a) / SR:.2f}秒", f"peak {abs(a).max():.2f}", kana, flush=True)


if __name__ == "__main__":
    for k in sys.argv[1:] or LINES:
        make(k)
