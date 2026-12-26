# 「地獄の一日 鶏地獄」のサムネイル（1280x720）。燃える鶏の顔に、血の字で「鶏地獄」
# python scripts/jigoku_tori_thumbnail.py → out/jigoku_tori/thumb.jpg
import cv2
import numpy as np

import jigoku_tori as T
import jigoku_ugokue as J

s = T.Tori()
T.camera = lambda *a: (2065, 262, 850)
im = np.clip(s.paint(T.Tori.A["N406"] + 0.8) * 1.45, 0, 1)
im *= (1 - 0.70 * np.clip((J.ox - 1120) / 420, 0, 1))[..., None]
horror = J.horror
J.horror = lambda lines, size, fat, drip: horror(lines, size, 1, drip)  # 画数が多いので、線を太らせない
im = J.Words([(0, 99, ["鶏地獄"], 272, "r", 0, True)]).draw(im.astype(np.float32), 7.0)
cv2.imencode(".jpg", cv2.resize((np.clip(im, 0, 1) * 255).astype(np.uint8), (1280, 720), interpolation=cv2.INTER_AREA), [1, 94])[1].tofile(str(J.OUT / "thumb.jpg"))
