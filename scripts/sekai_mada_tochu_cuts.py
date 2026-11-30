# 世界はまだ途中 MV: カット表 src/SekaiMadaTochu/cuts.json から、次の3つを作り直す
#   mv/世界はまだ途中/02_Codex依頼_静止画.md … Codex にそのまま渡す（ref-michi.png を見本にして、カットごとの静止画）
#   mv/世界はまだ途中/02_Midjourney依頼_静止画.md … Midjourney に1カットずつ貼る（niji で、ミチの設定画を Character Reference にして、カットごとの静止画）
#   mv/世界はまだ途中/03_Gemini依頼_動画化.md  … Gemini（Veo）に1カットずつ貼る（静止画 → 8秒の動画）
#   src/SekaiMadaTochu/generated.ts            … Remotion が読むカット表と歌詞（素材がもうあるカットは自動で静止画／動画に切り替わる）
# 素材を置いたら、もう一度これを実行すれば Remotion 側に反映される
#   python scripts/sekai_mada_tochu_cuts.py
import json, os, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CUTS = os.path.join(ROOT, 'src', 'SekaiMadaTochu', 'cuts.json')
PUB = os.path.join(ROOT, 'public', 'sekai-mada-tochu')
MV = os.path.join(ROOT, 'mv', '世界はまだ途中')
SONG_END = 267.96
VEO_LEN = 8.0
LRC = os.path.join(ROOT, 'lyrics', '世界はまだ途中.lrc')
LYRIC_MAX = 6.0   # 歌詞1行を出しておく最長の秒数（間奏で出しっぱなしにしない）

# ミチ: 旅人ではなく、部屋で絵を描いていた普段着のまま外へ出た子。旅の道具（カバン・コンパス）は持たない
# 見た目（2026-11-28 に案2＝photo/世界はまだ途中/ミチ_案2_全身.webp で決めた）: 薄いシャンパンブロンドのロングストレート（軽く透ける前髪）、薄い紫の大きな瞳、
#   黒い星のピアスと小さな銀のイヤーカフ、ファスナー付きのクリーム色のオーバーサイズのパーカー、ゆるいグレーのスウェット、白いスニーカー
# 小物の黄色い鉛筆は、場面で必要なカットだけ（cuts.json 側に書く）
# 曲はメロコア／アニソンOP寄り（Suno のプロンプトは「Youthful curiosity, freedom and relentless forward momentum」）。
# ミチはクールな子ではなく、好奇心でいっぱいの明るい子。すぐ笑う、表情がよく動く、ちょっとドジ
# 絵柄（2026-11-28 に決めた）: シャープなアニメ。くっきりした線、セルの陰影、キラキラの瞳、すらっとした等身
#   - 3DCG にすると丸いマスコットっぽくなった、V7 だと「いかにも Midjourney」なつるっとした絵になった → niji で、--style raw と低い --s
#   - 案2の絵（photo/世界はまだ途中/ミチ_案2_全身.webp）を Character Reference に入れて、いろんな方向・表情・場面を作る
#   - 案2は無表情に近かったので、笑顔・キラキラの表情はプロンプトで足す（ミチは明るい子）
MICHI = ("Michi: a 17-year-old Japanese girl, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, "
         "large lavender eyes with soft glittering highlights and long lashes, a black star drop earring and small silver ear cuffs, "
         "a bright, cheerful, endlessly curious girl who is always moving forward, quick to laugh, big open smiles, expressive and a little clumsy, never cool or aloof, "
         "oversized cream-white zip-up hoodie with the hood down and sleeves a little too long, white T-shirt, loose grey sweatpants, "
         "white canvas sneakers (the everyday clothes she had on at home, no bag)")
BIRD = "the paper bird: an origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges"
WORLD = ("The world is unfinished: places not yet discovered are graphite pencil sketch lines on cream paper (monochrome), "
         "discovered places are rich watercolor-and-gouache color; where they meet, the lines are being filled with color")

STILL_STYLE = ("Sharp modern anime key visual: crisp clean lineart, cel shading with soft gradient highlights, "
               "slender teen proportions and a sharp, refined face (not chibi, not a mascot, not 3D), large detailed glittering eyes, "
               "soft pastel colors, golden backlight with dappled sunlight and light leaks, floating light particles, warm hazy glow, bittersweet and hopeful mood, "
               "vivid luminous color bursting out of the pencil sketch where the world is discovered, youthful and emotional, cinematic composition.")
VEO_STYLE = ("Sharp 2D anime style, keep the crisp lineart and cel shading, natural expressive motion, her long hair flowing, "
             "hair strands and the loose hoodie moving in the wind, dappled sparkling light, dynamic cinematic camera, smooth motion, no cuts.")

STILL_SUFFIX = (f"Keep the characters exactly the same as the reference images ({MICHI}; {BIRD}). {WORLD}. {STILL_STYLE} "
                "Horizontal 16:9, keep the bottom fifth uncluttered for lyrics. No text, no letters, no numbers, no logo, no watermark.")
# Midjourney（静止画）用。Midjourney は長い文章が効きにくいので、短い言葉で
MJ_MICHI = ("the girl: bright curious 17-year-old with a lively grin, slender, long straight pale champagne-blonde hair with a faint pink tint and light see-through bangs, "
            "large lavender eyes, black star drop earring, small silver ear cuffs, "
            "oversized cream-white zip-up hoodie with the hood down, white T-shirt, loose grey sweatpants, white sneakers")
MJ_BIRD = "origami bird folded from an old hand-drawn map, cream paper with faint ink lines, softly glowing edges"
MJ_STYLE = ("sharp modern anime key visual, crisp clean lineart, soft pastel colors, golden backlight, rim light, dappled sunlight, floating light particles, warm hazy glow, bittersweet and hopeful mood, "
            "unfinished world where monochrome graphite pencil sketch on cream paper turns into vivid watercolor and gouache, "
            "uncluttered lower fifth of the frame")
MJ_VER = '--niji 6'  # niji の新しい版があればそれに
MJ_S = 200       # --s（Midjourney らしさ）。--style raw と 50 の組み合わせはエモさが消えたので使わない。100〜250 の間で調整
MJ_NO = 'text, letters, watermark, logo, 3d render, chibi, mascot, plastic skin'
# Discord で使うときだけ、Midjourney に上げた画像のURLをここに書く（Web 版なら空のままで、画像を枠に入れる）
MJ_CREF = ''  # 案2の絵（ミチ_案2_全身.webp）のURL
MJ_CW = 100    # Character Reference の強さ。服やポーズを場面ごとに変えたいときは下げる（0 だと顔だけ）

VEO_SUFFIX = ("Animate the input image. Keep the art style, the girl's face, hair and outfit exactly as in the image for the whole clip. "
              f"{VEO_STYLE} No text, no subtitles, no dialogue, no music.")
# ミチが映らないカット用（「女の子」と書くと Veo が人を足してしまうので）
NO_GIRL = ('c01', 'c02')
VEO_SUFFIX_NOGIRL = ("Animate the input image. Keep the art style and composition exactly as in the image for the whole clip. "
                     "No people or characters appear. Keep the graphite pencil drawing look on paper, smooth motion, no cuts. "
                     "No text, no subtitles, no dialogue, no music.")
# サビのカットだけ足す（頭打ちのスネアではじける所）
CHORUS = ('1番サビ', '2番サビ', 'ラスサビ')
CHORUS_VEO = ("Chorus energy: fast dynamic camera move, bursts of light and color, hair and oversized hoodie whipping in the wind, "
              "punchy, exhilarating motion.")


def fmt(s):
    return f'{int(s // 60)}:{s % 60:05.2f}'


def check(cuts):
    errs = []
    ids = {c['id'] for c in cuts}
    for a, b in zip(cuts, cuts[1:]):
        if abs(a['end'] - b['start']) > 1e-6:
            errs.append(f"{a['id']}→{b['id']}: すき間か重なり ({a['end']} / {b['start']})")
    for c in cuts:
        used = c['end'] - c['start'] + c.get('clipFrom', 0)
        if used > VEO_LEN + 1e-6:
            errs.append(f"{c['id']}: 動画の {used:.2f} 秒目まで使う（Veo は {VEO_LEN} 秒）")
        if 'reuse' in c and c['reuse'] not in ids:
            errs.append(f"{c['id']}: reuse 先 {c['reuse']} が無い")
    if cuts[0]['start'] != 0:
        errs.append('最初のカットが 0 秒から始まっていない')
    return errs


def mj_prompt(c):
    """1カット分の Midjourney プロンプト（ミチが出るカットだけ Character Reference を使う）"""
    still = c['still']
    girl = any(w in still.lower() for w in ('michi', 'girl', 'her '))
    bird = 'bird' in still.lower()
    parts = [still.replace('the girl Michi', 'the girl').replace('Michi', 'the girl')]
    if girl:
        parts.append(MJ_MICHI)
    else:
        parts.append('no people')
    if bird:
        parts.append(MJ_BIRD)
    parts.append(MJ_STYLE)
    params = f'--ar 16:9 {MJ_VER} --s {MJ_S}'
    if girl:
        params += (f' --cref {MJ_CREF}' if MJ_CREF else '') + f' --cw {MJ_CW}'
    params += f' --no {MJ_NO}'
    return ', '.join(x.rstrip('.') for x in parts) + ' ' + params, girl


def write_stills(cuts):
    out = ["# 世界はまだ途中 MV用イラスト 生成依頼（Midjourney）",
           "", "<!-- scripts/sekai_mada_tochu_cuts.py が src/SekaiMadaTochu/cuts.json から作ったもの。直すときは cuts.json を直して作り直す -->", "",
           "曲「世界はまだ途中」のMVで使う静止画を、Midjourney で1カットずつ作る。",
           "元のミチの絵を Midjourney で作ったので、同じ Midjourney で続きを作るのが顔と絵柄が一番そろう（Gemini は顔が別人になった）。",
           "この静止画は、あとで Gemini（Veo）で8秒の動画にするための**最初のフレーム**になる。", "",
           "## 最初に一度だけ", "",
           "Midjourney の Web 版で、**niji** を選び、プロンプト欄の画像ボタンから **Character Reference** にミチの画像を入れておく（入れたままにしておけば、毎回入れ直さなくてよい）",
           "",
           "- 入れる画像: `photo/世界はまだ途中/ミチ_案2_全身.webp`（正面・斜め・顔のアップが並んだ絵）",
           "- 絵柄はシャープなアニメ（くっきりした線、すっきりした色、すらっとした等身）。3DCG やマスコットっぽくしない",
           "- `--s 200` は、光と空気感（エモさ）を残すため。つるっとしすぎたら 100 に、エモさが足りなければ 250 に",
           "- ミチが出ないカット（`no people` と書いたもの）は、**Character Reference の画像を外して**から作る（入れたままだとミチが出てくる）",
           "- Character Reference の強さ（`--cw`）は 100（顔・髪・服をそろえる）。ポーズや構図まで案2に引っぱられるときは 60 くらいに下げる",
           f"- 画像のURLを `scripts/sekai_mada_tochu_cuts.py` の `MJ_CREF` に書いて実行し直すと、下のプロンプト全部に `--cref` が入る（Discord で使うとき）",
           "",
           "## 作ったあと", "",
           "1. 4枚の中から選んで、アップスケールして保存",
           "2. `public/sekai-mada-tochu/stills/<カット>.png` の名前で保存（例: `c01.png`）",
           "3. `03_Gemini依頼_動画化.md` の同じカットで動画にする",
           "4. `python scripts/sekai_mada_tochu_cuts.py` を実行すると、Remotion のプレビューに反映される", "",
           "- 動画にしたとき動かしやすいよう、**動きの始まりの瞬間**を描く（爆発や変化は「起こる直前〜起こり始め」）",
           "- 画面の下から5分の1は歌詞をのせるので、ごちゃごちゃしていないものを選ぶ", "",
           "---", "", "## カット一覧", ""]
    n = 0
    for c in cuts:
        if 'reuse' in c:
            continue
        n += 1
        lyr = f"「{c['lyric']}」" if c['lyric'] else '（歌なし）'
        prompt, girl = mj_prompt(c)
        ref = 'Character Reference あり（ミチ）' if girl else '**Character Reference を外す**（ミチは出ない）'
        out += [f"### {c['id']}. `{c['id']}.png`（{fmt(c['start'])} {lyr}／{c['section']}／優先度 {c['prio']}）", "",
                c['memo'], "", ref, "", "```", prompt, "```", ""]
    out[out.index('## カット一覧') + 1:out.index('## カット一覧') + 1] = ["", f"全 {n} 枚。", ""]
    return '\n'.join(out)


def write_codex(cuts):
    out = ["# 世界はまだ途中 MV用イラスト 生成依頼（Codex）",
           "", "<!-- scripts/sekai_mada_tochu_cuts.py が src/SekaiMadaTochu/cuts.json から作ったもの。直すときは cuts.json を直して作り直す -->", "",
           "ヒデキさんの曲「世界はまだ途中」のMVで使う静止画を、1カットずつ作ってください。",
           "この静止画は、あとで Gemini（Veo）で8秒の動画にするための**最初のフレーム**になります。",
           "物語: 鉛筆画のままのモノクロの小さな町に住む女の子「ミチ」が、地図で折った紙の鳥に誘われて外へ。",
           "彼女が行った場所から世界に色がついていく。世界はまだ描きかけで、ミチ自身もまだ描きかけ。", "",
           "## 共通ルール", "",
           "- サイズ: **横 16:9（1920×1080）**",
           "- 保存先: `public/sekai-mada-tochu/stills/`（ファイル名は各カットの見出しのとおり。`c01.png` など）",
           "- **参考画像 `public/sekai-mada-tochu/ref-michi.png`**（ミチの正面・斜め・顔のアップ）に、顔・髪・服・絵柄をそろえる",
           "  - この参考画像のミチは**無表情に近い**。表情までは真似しない。表情は各カットの指示に従い、基本は**明るく笑う・目を輝かせる**（クールにしない）",
           "  - ミチが出ないカットでは、ミチを描かない",
           "  - 紙の鳥の参考画像 `public/sekai-mada-tochu/ref-bird.png`、世界の絵柄の参考画像 `public/sekai-mada-tochu/ref-world.png` は、**ファイルがあるときだけ**使う（無ければ文章の指示で描く）",
           "- 絵柄: シャープなアニメ（くっきりした線、すっきりした色、すらっとした等身）に、逆光・木漏れ日・光の粒のエモい光。3DCG やちびキャラ・マスコットにしない",
           "- 動画にしたとき動かしやすいよう、**動きの始まりの瞬間**を描く（爆発や変化は「起こる直前〜起こり始め」）",
           "- 画面の下から5分の1はごちゃごちゃさせない（歌詞をのせる）",
           "- 文字・数字・ロゴ・透かしは入れない", "",
           "### 毎回プロンプトの最後に付ける共通文（各カットのプロンプトに入れてある）", "", "```", STILL_SUFFIX, "```", "", "---", "", "## カット一覧", ""]
    n = 0
    for c in cuts:
        if 'reuse' in c:
            continue
        n += 1
        lyr = f"「{c['lyric']}」" if c['lyric'] else '（歌なし）'
        girl = any(w in c['still'].lower() for w in ('michi', 'girl', 'her '))
        pre = '' if girl else 'Michi does not appear in this shot. '
        out += [f"### {c['id']}. `{c['id']}.png`（{fmt(c['start'])} {lyr}／{c['section']}／優先度 {c['prio']}）", "",
                c['memo'], "", "```", pre + c['still'] + ' ' + STILL_SUFFIX, "```", ""]
    out[out.index('## カット一覧') + 1:out.index('## カット一覧') + 1] = ["", f"全 {n} 枚。優先度 A のカットから先に作ってください（B は余裕があれば）。", ""]
    return '\n'.join(out)


def write_veo(cuts):
    out = ["# 世界はまだ途中 MV 動画化依頼（Gemini / Veo）",
           "", "<!-- scripts/sekai_mada_tochu_cuts.py が src/SekaiMadaTochu/cuts.json から作ったもの。直すときは cuts.json を直して作り直す -->", "",
           "`02_Midjourney依頼_静止画.md` で作った静止画を1枚ずつ Gemini（Veo）に入れて、8秒の動画にする。",
           "静止画が最初のフレームになるので、顔は静止画のまま保たれやすい。動かしている途中で顔が変わるカットは、Midjourney の動画（Animate）で作ってもよい（5秒＋延長で8秒以上にできる）", "",
           "## やり方", "",
           "1. Gemini アプリ（または Google Flow）で「動画」を選び、静止画 `public/sekai-mada-tochu/stills/<カット>.png` を添付",
           "2. 下の各カットのプロンプト（共通文つき）を貼って生成。横長 16:9、8秒",
           "3. できた mp4 を `public/sekai-mada-tochu/clips/<カット>.mp4` の名前で保存（例: `c01.mp4`）",
           "4. `python scripts/sekai_mada_tochu_cuts.py` を実行すると、Remotion のプレビューに反映される", "",
           "- 音（効果音・声）が付いてきても、MVでは消して曲だけ流すので気にしなくてよい",
           "- 「使う秒数」より後ろはMVに入らない（カットの頭から使う）。動きの見せ場はその秒数の中に収まるように",
           "- 生成回数が足りないときは **優先度A** から。B は静止画のまま（ゆっくりズーム）でも成り立つ",
           "- `r1`〜`r5` は新しく作らない（ラスサビで、ほかのカットの動画の後ろ半分を使う）", "",
           "### 毎回プロンプトの最後に付ける共通文", "", "```", VEO_SUFFIX, "```", "",
           "サビのカットには、その前に次の一文も入れてある（下のプロンプトには入れ済み）", "", "```", CHORUS_VEO, "```", "", "---", "",
           "## カット一覧", "", "| カット | 時間 | 使う秒数 | 優先度 | 内容 |", "|---|---|---|---|---|"]
    for c in cuts:
        if 'reuse' in c:
            out.append(f"| {c['id']} | {fmt(c['start'])} | − | 再利用 | {c['reuse']} の {c['clipFrom']:.1f} 秒目から {c['end'] - c['start']:.1f} 秒 |")
        else:
            out.append(f"| {c['id']} | {fmt(c['start'])} | {c['end'] - c['start']:.1f} 秒 | {c['prio']} | {c['memo']} |")
    out += [""]
    for c in cuts:
        if 'reuse' in c:
            continue
        lyr = f"「{c['lyric']}」" if c['lyric'] else '（歌なし）'
        out += [f"### {c['id']}（{fmt(c['start'])} {lyr}／使う秒数 {c['end'] - c['start']:.1f} 秒／優先度 {c['prio']}）", "",
                f"入力画像: `stills/{c['id']}.png` → 保存: `clips/{c['id']}.mp4`", "",
                "```", c['veo'] + (' ' + CHORUS_VEO if c['section'] in CHORUS else '') + ' ' + (VEO_SUFFIX_NOGIRL if c['id'] in NO_GIRL else VEO_SUFFIX), "```", ""]
    return '\n'.join(out)


def read_lrc():
    import re
    rows = []
    for line in open(LRC, encoding='utf-8'):
        m = re.match(r'\[(\d+):(\d+\.\d+)\](.*)', line.strip())
        if m:
            rows.append((int(m.group(1)) * 60 + float(m.group(2)), m.group(3).strip()))
    out = []
    for (t, text), nxt in zip(rows, rows[1:] + [(SONG_END, '')]):
        if text:
            out.append(dict(t=round(t, 2), end=round(min(nxt[0] - 0.05, t + LYRIC_MAX), 2), text=text))
    return out


def write_generated(cuts):
    have = lambda sub, ext, i: os.path.exists(os.path.join(PUB, sub, f'{i}.{ext}'))
    rows = []
    for c in cuts:
        src = c.get('reuse', c['id'])
        status = 'video' if have('clips', 'mp4', src) else 'still' if have('stills', 'png', src) else 'none'
        r = dict(id=c['id'], src=src, start=c['start'], end=c['end'], section=c['section'],
                 memo=c['memo'], status=status, clipFrom=c.get('clipFrom', 0))
        rows.append(r)
    lines = ["// 自動生成（scripts/sekai_mada_tochu_cuts.py）。手で直さない。直すのは cuts.json と lyrics/世界はまだ途中.lrc",
             "// status: public/sekai-mada-tochu/ に置いてある素材から決まる（video > still > none）",
             "import type { Cut, LyricLine } from './data';", "",
             "export const CUTS: Cut[] = " + json.dumps(rows, ensure_ascii=False, indent=1) + ";", "",
             "export const LYRICS: LyricLine[] = " + json.dumps(read_lrc(), ensure_ascii=False, indent=1) + ";", ""]
    n_new = [r for r, c in zip(rows, cuts) if 'reuse' not in c]
    return '\n'.join(lines), sum(r['status'] != 'none' for r in n_new), sum(r['status'] == 'video' for r in n_new)


def main():
    cuts = json.load(open(CUTS, encoding='utf-8'))['cuts']
    errs = check(cuts)
    if errs:
        print('カット表に問題があるのだ:\n  ' + '\n  '.join(errs))
        sys.exit(1)
    os.makedirs(MV, exist_ok=True)
    open(os.path.join(MV, '02_Midjourney依頼_静止画.md'), 'w', encoding='utf-8').write(write_stills(cuts))
    open(os.path.join(MV, '02_Codex依頼_静止画.md'), 'w', encoding='utf-8').write(write_codex(cuts))
    open(os.path.join(MV, '03_Gemini依頼_動画化.md'), 'w', encoding='utf-8').write(write_veo(cuts))
    text, ns, nc = write_generated(cuts)
    open(os.path.join(ROOT, 'src', 'SekaiMadaTochu', 'generated.ts'), 'w', encoding='utf-8').write(text)
    new = [c for c in cuts if 'reuse' not in c]
    print(f'カット {len(cuts)}（新規 {len(new)}・再利用 {len(cuts) - len(new)}）／静止画 {ns}/{len(new)}・動画 {nc}/{len(new)}')
    print(f'最後のカットの終わり {cuts[-1]["end"]}s（曲の終わり {SONG_END}s。残りはタイトル）')


if __name__ == '__main__':
    main()
