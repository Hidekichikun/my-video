"""二重面相 の波形を測る。
  python scripts/niju_menso_audio.py            … 曲全体の打点・低域抜け・無音・音量の動きを src/NijuMenso/envelope.ts に書き出す
  python scripts/niju_menso_audio.py hits 45 79 … その区間の打点・低域抜け・無音を表示する
"""
import json, sys, warnings
from pathlib import Path
import numpy as np
import scipy.io.wavfile as wf
import scipy.signal as ss

warnings.simplefilter("ignore")
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[1]
sr, x = wf.read(ROOT / "music/二重面相.wav")
x = x.astype(np.float64).mean(1) / 32768
low = ss.sosfiltfilt(ss.butter(4, 110, "low", fs=sr, output="sos"), x)
high = ss.sosfiltfilt(ss.butter(4, 5000, "high", fs=sr, output="sos"), x)


def rms(y, t, w):
    c = np.concatenate([[0], np.cumsum(y**2)])
    a = np.clip((t * sr).astype(int), 0, len(y) - 1)
    b = np.clip(((t + w) * sr).astype(int), 1, len(y))
    return np.sqrt((c[b] - c[a]) / np.maximum(1, b - a))


def runs(q, t, least, tail):
    e = np.flatnonzero(np.diff(np.concatenate([[0], q.astype(int), [0]])))
    return [(round(float(t[i]), 2), round(float(t[min(j, len(t) - 1)] + tail), 2)) for i, j in zip(e[::2], e[1::2]) if j - i > least]


def measure(a, b):
    t = np.arange(a, b, 0.01)
    db = 20 * np.log10(rms(low, t, 0.02) + 1e-4)
    d = np.maximum(0, db[4:] - db[:-4])
    p, _ = ss.find_peaks(d, height=8, distance=12)
    hits = [round(float(t[i] + 0.03), 2) for i in p if db[min(i + 5, len(db) - 1)] > -23]
    drops = runs(20 * np.log10(rms(low, t, 0.12) + 1e-6) < -42, t, 12, 0.1)
    silent = runs(20 * np.log10(rms(x, t, 0.02) + 1e-7) < -48, t, 3, 0.02)  # 全帯域の無音（40ms以上）
    return hits, drops, silent


END = len(x) / sr
if len(sys.argv) > 1 and sys.argv[1] == "hits":
    hits, drops, silent = measure(float(sys.argv[2]), float(sys.argv[3]))
    print("低音の打点:", hits)
    print("低域抜け:", drops)
    print("無音:", silent)
else:
    n = int(END * 30)
    t = np.arange(n) / 30
    q = lambda y: np.round(np.clip(rms(y, t, 1 / 30) / np.percentile(rms(y, t, 1 / 30), 99), 0, 1) * 99).astype(int).tolist()
    body = "".join(f"  {k}: {json.dumps(q(y), separators=(',', ':'))},\n" for k, y in (("low", low), ("high", high), ("all", x)))
    hits, drops, silent = measure(0, END - 0.05)
    (ROOT / "src/NijuMenso/envelope.ts").write_text(
        "// scripts/niju_menso_audio.py が書き出す。手で直さない。時刻は曲の秒（曲全体の実測）\n"
        f"/** 低音（110Hz以下）の打点 */\nexport const LOW_HITS: number[] = {json.dumps(hits)};\n"
        f"/** 低域抜け（ベースとキックが消える区間） */\nexport const LOW_DROPS: [number, number][] = {json.dumps(drops)};\n"
        f"/** 完全な無音（40ms以上） */\nexport const SILENCES: [number, number][] = {json.dumps(silent)};\n"
        "/** 音量の動き。30fps・0〜99 */\n"
        "export const ENVELOPE: Record<'low' | 'high' | 'all', number[]> = {\n" + body + "};\n", encoding="utf-8")
    print(n, "frames /", len(hits), "hits")
    print("低域抜け:", drops)
    print("無音:", silent)
