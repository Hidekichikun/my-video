# 「地獄の一日 函量所」のサムネイル（1280x720）。四つ目の鬼が、こちらを見る。血の字で題をのせる
# python scripts/jigoku_masu_thumbnail.py → out/jigoku_masu/thumb_目がふえる.jpg（「函量所」は血の字だとつぶれて読めなかった）
import sys

import cv2
import numpy as np

import jigoku_masu as M
import jigoku_ugokue as J

title = sys.argv[1] if len(sys.argv) > 1 else "目がふえる"
lines = ["目が", "ふえる"] if title == "目がふえる" else [title]
J.DRIPS[lines[0]] = ("目る火の", 6)  # 「目」が別の字に見えないように、しずくをたらさない
s = M.Hi()
M.camera = lambda *a: (1772, 318, 470)
im = np.clip(s.paint(56.0) * 1.35, 0, 1)
im *= (1 - 0.82 * np.clip((900 - J.ox) / 420, 0, 1))[..., None]
horror = J.horror
J.horror = lambda lines, size, fat, drip: horror(lines, size, 1, drip)  # 画数が多いので、線を太らせない
size, side = (256, -410) if len(lines) > 1 else (272 if len(title) < 4 else 220, "l")
im = J.Words([(0, 99, lines, size, side, 20 if len(lines) > 1 else 0, True)]).draw(im.astype(np.float32), 7.0)
cv2.imencode(".jpg", cv2.resize((np.clip(im, 0, 1) * 255).astype(np.uint8), (1280, 720), interpolation=cv2.INTER_AREA), [1, 94])[1].tofile(str(J.OUT / f"thumb_{title}.jpg"))
