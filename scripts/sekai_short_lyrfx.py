# 歌詞のアニメーション（1文字ずつポンと出る＋キーワードはピンク＋クレヨンの下線）
import cv2, numpy as np, json, os
POP = 0.22; OUT = 0.22
def _eob(p):  # ease out back
    c1 = 1.9; c3 = c1 + 1; return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2
def _eo(p): return 1 - (1 - p) ** 3
class Lyrics:
    def __init__(self, d):
        self.meta = json.load(open(os.path.join(d, 'lyrics2.json'), encoding='utf-8'))
        self.img = {}
        for ln in self.meta:
            for c in ln['chars'] + ln['lines']:
                self.img[c['f']] = cv2.imread(os.path.join(d, c['f']), cv2.IMREAD_UNCHANGED)
    @staticmethod
    def blend(dst, spr, x, y, op):
        if op <= 0.003: return
        h, w = spr.shape[:2]; H, W = dst.shape[:2]
        x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w), min(H, y + h)
        if x1 <= x0 or y1 <= y0: return
        s = spr[y0 - y:y1 - y, x0 - x:x1 - x].astype(np.float32)
        a = s[..., 3:4] / 255 * op
        roi = dst[y0:y1, x0:x1].astype(np.float32)
        dst[y0:y1, x0:x1] = (roi * (1 - a) + s[..., :3] * a).astype(np.uint8)
    def draw(self, img, t):
        for ln in self.meta:
            a, b = ln['a'], ln['b']
            if t < a - 0.01 and all(t < c['t'] for c in ln['chars']): continue
            if t > b: continue
            q = min(1.0, max(0.0, (t - (b - OUT)) / OUT)); eo = 1 - q; up = -26 * _eo(q)
            for u in ln['lines']:
                fr = min(1.0, max(0.0, (t - u['t0']) / max(0.05, u['t1'] - u['t0'])))
                if fr <= 0: continue
                spr = self.img[u['f']]; w = int(spr.shape[1] * fr)
                if w > 2: self.blend(img, spr[:, :w], u['x'], int(u['y'] + up), 0.95 * eo)
            for c in ln['chars']:
                p = (t - c['t']) / POP
                if p < 0: continue
                p = min(1.0, p)
                sc = 1.75 + (1.0 - 1.75) * _eob(p)
                op = min(1.0, p / 0.35) * eo
                dy = -24 * (1 - _eo(p)) + up
                spr = self.img[c['f']]
                if abs(sc - 1) > 0.01:
                    spr = cv2.resize(spr, None, fx=sc, fy=sc, interpolation=cv2.INTER_LINEAR)
                    h, w = spr.shape[:2]; oh, ow = self.img[c['f']].shape[:2]
                    # 文字のまん中を中心に拡大
                    ax = c['cx'] - c['x']; ay = c['cy'] - c['y']
                    x = int(round(c['cx'] - ax * sc)); y = int(round(c['cy'] - ay * sc + dy))
                else:
                    x, y = c['x'], int(round(c['y'] + dy))
                self.blend(img, spr, x, y, op)
        return img
