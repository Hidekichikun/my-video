# Aircon の確認用静止画を 3 列のコンタクトシートにまとめる（out/aircon-check/contact_N.png）
# 使い方: python scripts/aircon_contact.py out/aircon-check [1枚あたりの枚数=9] [接頭辞=contact]
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

folder = Path(sys.argv[1] if len(sys.argv) > 1 else "out/aircon-check")
per = int(sys.argv[2]) if len(sys.argv) > 2 else 9
prefix = sys.argv[3] if len(sys.argv) > 3 else "contact"
files = sorted(p for p in folder.glob("still-*.png"))
W, H = 640, 360
COLS = 3
try:
    font = ImageFont.truetype("C:/Windows/Fonts/meiryo.ttc", 22)
except OSError:
    font = ImageFont.load_default()

for old in folder.glob(f"{prefix}_*.png"):
    old.unlink()
for n, start in enumerate(range(0, len(files), per), 1):
    chunk = files[start : start + per]
    rows = (len(chunk) + COLS - 1) // COLS
    sheet = Image.new("RGB", (COLS * W + (COLS + 1) * 8, rows * (H + 34) + 8), (40, 40, 48))
    draw = ImageDraw.Draw(sheet)
    for i, f in enumerate(chunk):
        im = Image.open(f).convert("RGB").resize((W, H), Image.LANCZOS)
        x = 8 + (i % COLS) * (W + 8)
        y = 8 + (i // COLS) * (H + 34)
        sheet.paste(im, (x, y + 26))
        # 字幕の安全線（y=860 相当）
        ly = y + 26 + int(860 * H / 1080)
        draw.line([(x, ly), (x + W, ly)], fill=(255, 80, 140), width=1)
        draw.text((x + 4, y), f.stem.replace("still-", ""), fill=(255, 255, 255), font=font)
    out = folder / f"{prefix}_{n}.png"
    sheet.save(out)
    print(out)
