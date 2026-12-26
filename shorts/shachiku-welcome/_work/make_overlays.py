import os
import random
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
BASE = os.path.dirname(os.path.abspath(__file__))
FONT_PATH = os.path.normpath(os.path.join(BASE, '..', '..', '..', 'public', 'fonts', 'DotGothic16.ttf'))
Y0, MH = 700, 608  # 16:9 MV band (1080x608), full width so retro UI stays intact


def make_overlay(badge: str, line1: str, size1: int, line2: str, size2: int, out_name: str, seed: int = 7):
    im = Image.new('RGB', (W, H), (13, 11, 36))
    d = ImageDraw.Draw(im)
    random.seed(seed)
    for _ in range(260):
        x, y = random.randrange(0, W, 4), random.randrange(0, H, 4)
        if Y0 - 12 <= y <= Y0 + MH + 12:
            continue
        s = random.choice([4, 4, 4, 8])
        c = random.choice([(255, 250, 240), (180, 190, 255), (255, 210, 63)])
        d.rectangle([x, y, x + s - 1, y + s - 1], fill=c)

    def txt(t: str, y: int, size: int, fill, stroke: int = 8):
        f = ImageFont.truetype(FONT_PATH, size)
        d.text((W / 2, y), t, font=f, fill=fill, anchor='mm', stroke_width=stroke, stroke_fill=(10, 8, 20))

    txt(badge, 330, 56, (255, 111, 181), 6)
    txt(line1, 450, size1, (255, 210, 63))
    txt(line2, 570, size2, (255, 210, 63))

    # Gold horizontal frame borders around MV band
    d.rectangle([0, Y0 - 10, W - 1, Y0 - 1], fill=(255, 210, 63))
    d.rectangle([0, Y0 + MH, W - 1, Y0 + MH + 9], fill=(255, 210, 63))

    # Bottom CTA
    txt('フルMVは関連動画から >>', Y0 + MH + 100, 52, (95, 227, 255), 6)

    out_path = os.path.join(BASE, out_name)
    im.save(out_path)
    print(f'Saved {out_path}')


if __name__ == '__main__':
    make_overlay(
        '＼ 社畜あるある ／',
        '「来月、有給を…」', 92,
        '課長「うち、ないよ」', 96,
        'overlay_yukyu.png',
        seed=7,
    )
    make_overlay(
        '＼ 社畜あるある ／',
        '寝て起きたら', 104,
        'また仕事！', 112,
        'overlay_zangyo.png',
        seed=11,
    )
