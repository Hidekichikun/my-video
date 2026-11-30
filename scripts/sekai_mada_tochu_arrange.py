# 世界はまだ途中なんだ: 2番・ファイナルのサビ頭（Chorus Climax「世界はまだ途中なんだ！」）に
# 「タメ → ドーン」を足す。元の music/世界はまだ途中.wav は触らない。
#
# 分析結果（scripts 作成時に測ったもの。165BPM、1小節≒1.46秒）
#   1番  打点 71.92s : 直前0.85秒ドラム・ベースが止まる → 低音が+5dB跳ねる（これが気に入っている「ドーン」）
#   2番  打点 137.57s: 止めなし、打点の低音も周りと同じ → 弱い
#   3番  打点 217.40s: 止めはあるが、打点の低音が周りに埋もれて +2dB 程度しか跳ねない
#
# やること
#   ・ビルド: 打点の手前から全体にハイパス（低音を少しずつ抜く）＋ 音量を少し下げる → 打点で全開に戻す
#   ・ライザー（ノイズが上昇していく音）＋ リバースシンバル
#   ・打点にインパクト（サブベースの落下音＋キック的な胴鳴り＋クラッシュ＋残響）
#   ・最後にピークリミッター
import os, subprocess, wave, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, stft, istft, fftconvolve

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SR = 48000
SRC = os.path.join(ROOT, 'music', '世界はまだ途中.wav')
SAVE_ROOT = os.path.join(ROOT, 'music', '世界はまだ途中_アレンジ')   # 版ごとに v1/, v2/ … 。元の切り出しは 元/
BAR = 4 * 60 / 164.42

# name, 打点, ビルドの長さ(秒), ハイパスの到達周波数, 音量の下げ幅(dB), ライザー長, インパクトの強さ
EVENTS = [
    dict(name='2番', hit=137.57, build=2 * BAR, hp_to=420, dip_db=-3.0, riser=2 * BAR, impact=0.6, sub_len=2.0),
    dict(name='3番', hit=217.40, build=4 * BAR, hp_to=320, dip_db=-4.0, riser=4 * BAR, impact=0.9, sub_len=3.0),
    # 1番はもともと直前に止めがある。強さは2番と同じ。v1 と同じ音にするため処理は最後（乱数の順番を変えない）
    dict(name='1番', hit=71.92, build=2 * BAR, hp_to=420, dip_db=-3.0, riser=2 * BAR, impact=0.6, sub_len=2.0,
         offset=0.0),   # 元のキックが強いので、-4ms だと打ち消し合って中低音が痩せる。0ms で重ねる
    # 2番サビの頭「もっと知りたい」(2:05.7)。直前に約1秒の止めがもうあるので、ビルド・ライザーなし。
    # 短い逆シンバルで吸い込んで、Climax より一段軽いドン
    dict(name='2番頭', hit=125.73, build=0, hp_to=0, dip_db=0, riser=0, impact=0.4, sub_len=1.2,
         rc_len=0.7, offset=-0.008),   # 元のキックと打ち消し合わない位置を測って決めた
    # v5 用: 1番・2番はサビ頭「もっと知りたい」だけでドーン（Climax「世界は」の前ではやらない）
    # Pre-Chorus の最後2小節で低音を抜いて溜め、もともとある短い止めを抜けてドーン。2番のほうを強く
    dict(name='1番もっと', hit=59.52, build=2 * BAR, hp_to=420, dip_db=-3.0, riser=2 * BAR, impact=0.6, sub_len=2.0,
         offset=-0.008),   # 両方とも元のキックと打ち消し合わない位置を測って決めた
    dict(name='2番もっと', hit=125.73, build=2 * BAR, hp_to=420, dip_db=-3.5, riser=2 * BAR, impact=0.8, sub_len=2.4,
         offset=-0.008),
]

# 版ごとの違い（python scripts/sekai_mada_tochu_arrange.py v2 のように指定）
#   sub_w/thump_w: ドーンの低音（サブベース／胴鳴り）の量。クラッシュ・残響の量はどの版も同じ
#   sub_end: サブベースが落ち着く周波数。イヤホンでも聞こえるよう v2 は少し高め
#   drive: サブベースの歪ませ具合（倍音が増えて小さいスピーカーでも聞こえる）
#   shelf_db: 打点から1小節、曲そのもののキック・ベース（150Hz以下）を持ち上げる量
VERSIONS = {
    'v1': dict(sub_w=0.62, thump_w=0.45, sub_end=36, drive=2.2, shelf_db=0.0, events=['2番', '3番']),
    'v2': dict(sub_w=1.10, thump_w=0.65, sub_end=44, drive=3.0, shelf_db=4.0, events=['2番', '3番']),
    # v3 = v1 に 1番のドーンも足したもの（2番・3番は v1 と同じ音）
    'v3': dict(sub_w=0.62, thump_w=0.45, sub_end=36, drive=2.2, shelf_db=0.0, events=['2番', '3番', '1番']),
    # v4 = v3 に 2番サビ頭「もっと知りたい」の軽いドンを足したもの
    'v4': dict(sub_w=0.62, thump_w=0.45, sub_end=36, drive=2.2, shelf_db=0.0, events=['2番', '3番', '1番', '2番頭']),
    # v5 = 1番・2番は「もっと知りたい」の頭だけ（2番を強め）、3番は v1 と同じ Climax 前
    'v5': dict(sub_w=0.62, thump_w=0.45, sub_end=36, drive=2.2, shelf_db=0.0, events=['3番', '1番もっと', '2番もっと']),
    # v6 = v5 に、2番の「世界は」の前のドーン（v4 と同じ作り）を足したもの。ほかは v5 と同じ音
    'v6': dict(sub_w=0.62, thump_w=0.45, sub_end=36, drive=2.2, shelf_db=0.0,
               events=['3番', '1番もっと', '2番もっと', '2番']),
}
VER = sys.argv[1] if len(sys.argv) > 1 else 'v6'   # 2026-11-27 に v6 で決定 → music/世界はまだ途中_完成.wav
P = VERSIONS[VER]

rng = np.random.default_rng(20261127)


def load(path):
    w = wave.open(path)
    assert w.getframerate() == SR and w.getsampwidth() == 2
    return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, w.getnchannels()).astype(np.float32) / 32768


def save(path, x):
    y = np.clip(x, -1, 1)
    w = wave.open(path, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()


def ffmpeg_mp3(src, dst, ss=None, to=None):
    cmd = ['ffmpeg', '-y', '-v', 'error']
    if ss is not None:
        cmd += ['-ss', f'{ss:.3f}', '-to', f'{to:.3f}']
    cmd += ['-i', src, '-b:a', '256k', dst]
    subprocess.run(cmd, check=True)


def bp(lo, hi, x, order=4):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)


def lp(f, x, order=4):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x, axis=0)


def hpf(f, x, order=4):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x, axis=0)


# ---------------- 曲側の加工: ハイパスのビルド＋音量ディップ ----------------
def filter_build(song, hit, build, hp_to, dip_db):
    s0 = hit - build
    a, b = int((s0 - 0.5) * SR), int((hit + 0.5) * SR)
    seg = song[a:b]
    nper, hop = 2048, 256
    f, t, Z = stft(seg.T, SR, nperseg=nper, noverlap=nper - hop)  # Z: (ch, freq, frames)
    tt = t + (s0 - 0.5)
    prog = np.clip((tt - s0) / build, 0, 1)
    fc = 20 * (hp_to / 20) ** (prog ** 2.2)          # 前半はゆっくり、後半で一気に低音が抜ける
    fc[tt >= hit - 0.012] = 1.0                       # 打点で全開
    ff = np.maximum(f, 1)[:, None]
    mask = 1 / np.sqrt(1 + (fc[None, :] / ff) ** 8)
    mask[:, tt < s0] = 1
    gain_db = dip_db * prog ** 1.5
    gain_db[tt >= hit - 0.012] = 0
    mask = mask * 10 ** (gain_db / 20)[None, :]
    _, y = istft(Z * mask[None], SR, nperseg=nper, noverlap=nper - hop)
    y = y.T[:len(seg)]
    # 端は元の音とクロスフェード（加工の入らない区間なので実質同じ）
    fade = int(0.3 * SR)
    w = np.ones(len(seg)); w[:fade] = np.linspace(0, 1, fade); w[-fade:] = np.linspace(1, 0, fade)
    song[a:b] = seg * (1 - w[:, None]) + y * w[:, None]


# ---------------- 効果音 ----------------
def noise(n, stereo=True):
    return rng.standard_normal((n, 2 if stereo else 1)).astype(np.float32)


def riser(length):
    n = int(length * SR)
    x = noise(n)
    f, t, Z = stft(x.T, SR, nperseg=2048, noverlap=2048 - 256)
    prog = np.clip(t / length, 0, 1)
    fcen = 250 * (9000 / 250) ** (prog ** 1.6)        # 帯域が 250Hz → 9kHz へ上がっていく
    lf = np.log2(np.maximum(f, 20))[:, None]
    mask = np.exp(-0.5 * ((lf - np.log2(fcen)[None, :]) / 1.1) ** 2)
    _, y = istft(Z * mask[None], SR, nperseg=2048, noverlap=2048 - 256)
    y = y.T[:n]
    env = np.linspace(0, 1, n) ** 2.6
    env[-int(0.025 * SR):] *= np.linspace(1, 0, int(0.025 * SR))
    y = y * env[:, None]
    return y / np.abs(y).max()


def crash(length=3.0, decay=1.1):
    n = int(length * SR)
    x = bp(2500, 15000, noise(n), 2) + 0.4 * bp(500, 2500, noise(n), 2)
    t = np.arange(n) / SR
    env = np.exp(-t / decay) * np.minimum(1, t / 0.002)
    y = x * env[:, None]
    return y / np.abs(y).max()


def reverse_crash(length):
    c = crash(length + 0.4, decay=0.9)[::-1]
    c = c[-int(length * SR):]
    c[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))[:, None]
    return c / np.abs(c).max()


def impact(sub_len):
    n = int(max(sub_len, 3.2) * SR)
    t = np.arange(n) / SR
    # サブベースの落下音（ドーン）
    fr = P['sub_end'] + (120 - P['sub_end']) * np.exp(-t / 0.07)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    sub = np.sin(ph) * np.exp(-t / (sub_len * 0.38)) * np.minimum(1, t / 0.003)
    sub = np.tanh(P['drive'] * sub) / np.tanh(P['drive'])                 # 倍音を足してスマホでも聞こえるように
    sub = lp(900, sub)
    # 胴鳴り（キックのアタック）
    thump = lp(260, noise(n, False)[:, 0]) * np.exp(-t / 0.035)
    thump /= np.abs(thump).max()
    cr = crash(n / SR, decay=1.3)
    # 残響（花火が空に広がる感じ）
    ir_n = int(2.6 * SR)
    ti = np.arange(ir_n) / SR
    ir = lp(7000, noise(ir_n)) * np.exp(-ti / 0.75)[:, None]
    ir /= np.sqrt((ir ** 2).sum(0))

    def mix(sw, tw):
        mono = sw * sub + tw * thump
        dry = np.stack([mono, mono], 1) + 0.38 * cr
        wet = np.stack([fftconvolve(dry[:, c] * 0.7, ir[:, c])[:n] for c in range(2)], 1)
        return dry + 0.55 * hpf(150, wet)
    norm = np.abs(mix(0.62, 0.45)).max()          # v1 の配分で音量の基準を決める → 低音だけが増える
    return mix(P['sub_w'], P['thump_w']) / norm


def low_bump(song, hit, db):
    """打点から1小節、曲の150Hz以下（キック・ベース）を持ち上げる"""
    if db <= 0:
        return
    a, b = int((hit - 0.5) * SR), int((hit + BAR + 0.5) * SR)
    low = sosfiltfilt(butter(4, 150, 'low', fs=SR, output='sos'), song[a:b], axis=0)
    t = np.arange(b - a) / SR - 0.5
    env = np.clip((t + 0.01) / 0.01, 0, 1) * np.clip(1 - (t - BAR / 4) / (BAR * 0.75), 0, 1)
    song[a:b] += low * ((10 ** (db / 20) - 1) * env)[:, None]


def add(dst, src, at, gain):
    a = int(round(at * SR))
    b = min(len(dst), a + len(src))
    dst[a:b] += src[:b - a] * gain


# ---------------- リミッター ----------------
def limit(x, ceiling=0.97, look_ms=5, rel_ms=120):
    blk = 48
    nb = int(np.ceil(len(x) / blk))
    pad = np.zeros((nb * blk, 2), np.float32); pad[:len(x)] = x
    pk = np.abs(pad).reshape(nb, blk, 2).max(axis=(1, 2))
    need = np.minimum(1, ceiling / np.maximum(pk, 1e-9))
    k = look_ms
    padn = np.pad(need, (k, k), constant_values=1)
    need = np.min(np.stack([padn[i:i + nb] for i in range(2 * k + 1)]), 0)
    g = np.empty(nb); cur = 1.0; r = np.exp(-1 / rel_ms)
    for i in range(nb):
        cur = need[i] if need[i] < cur else 1 - (1 - cur) * r
        g[i] = cur
    gs = np.interp(np.arange(nb * blk), np.arange(nb) * blk + blk / 2, g)[:len(x)]
    return x * gs[:, None], g.min()


def main():
    song = load(SRC)
    orig = song.copy()
    peak0 = np.abs(song).max()
    byname = {ev['name']: ev for ev in EVENTS}
    events = [byname[n] for n in P['events']]   # 書いた順に処理（乱数の順番が決まるので、前の版と同じ音を保てる）
    for ev in events:
        hit = ev['hit']
        if ev['build']:
            filter_build(song, hit, ev['build'], ev['hp_to'], ev['dip_db'])
        if ev['riser']:
            r = riser(ev['riser'])
            add(song, r, hit - ev['riser'], 0.16 * ev['impact'])
        rc_len = ev.get('rc_len', 1.4)
        rc = reverse_crash(rc_len)
        add(song, rc, hit - rc_len, 0.22 * ev['impact'])
        im = impact(ev['sub_len'])
        add(song, im, hit + ev.get('offset', -0.004), 0.50 * ev['impact'])
        low_bump(song, hit, P['shelf_db'])
    out, gmin = limit(song)
    print(f'{VER}: 元のピーク {peak0:.3f} / リミッター最大 {20 * np.log10(gmin):.1f} dB')

    outdir = os.path.join(SAVE_ROOT, VER)
    os.makedirs(outdir, exist_ok=True)
    full = os.path.join(outdir, f'世界はまだ途中_サビ前アレンジ_{VER}.wav')
    save(full, out)
    ffmpeg_mp3(full, full[:-4] + '.mp3')
    for ev in events:
        s, e = ev['hit'] - max(ev['build'], 2 * BAR) - 4, ev['hit'] + 6
        ffmpeg_mp3(full, os.path.join(outdir, f"{ev['name']}サビ_{VER}.mp3"), s, e)
    # 元の切り出し（聴き比べ用。まだ無ければ作る）
    odir = os.path.join(SAVE_ROOT, '元')
    if not os.path.isdir(odir):
        os.makedirs(odir)
        src_tmp = os.path.join(odir, '_orig.wav'); save(src_tmp, orig)
        for ev in EVENTS:
            s, e = ev['hit'] - ev['build'] - 4, ev['hit'] + 6
            ffmpeg_mp3(src_tmp, os.path.join(odir, f"{ev['name']}サビ_元.mp3"), s, e)
        ffmpeg_mp3(src_tmp, os.path.join(odir, '1番サビ_元（参考）.mp3'), 71.92 - 2 * BAR - 4, 71.92 + 6)
        os.remove(src_tmp)
    print('書き出し:', outdir)


if __name__ == '__main__':
    main()
