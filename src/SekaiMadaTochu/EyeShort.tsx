import React from 'react';
import {
    AbsoluteFill,
    Audio,
    Easing,
    Img,
    continueRender,
    delayRender,
    interpolate,
    staticFile,
    useCurrentFrame,
} from 'remotion';
import { LYRICS } from './data';

// 世界はまだ途中 — 瞳ショート（縦 1080x1920）
// ジャケ（music/jacket/世界はまだ途中_jacket.png）と同じ瞳の絵で、虹彩の中の景色が変わっていく。
// Bメロは鉛筆の線画の世界 →「こんなにも嬉しいんだ！」で色が広がる → サビのドーンで世界の絶景が次々に映る → 最後はジャケの瞳に戻る。
// 素材: python scripts/sekai_eye_short_assets.py（public/sekai-mada-tochu/eye/）

const FPS = 30;
const W = 1080;
const H = 1920;
const AUDIO = staticFile('sekai-mada-tochu/世界はまだ途中_完成.wav');
const E = (f: string) => staticFile(`sekai-mada-tochu/eye/${f}`);
const FONT = "'Sekai Noto Serif', 'Noto Serif JP', serif";
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const easeOut = Easing.bezier(0.16, 1, 0.3, 1);

// 虹彩（元画像 3840x2160 の座標）。scripts/sekai_eye_short_assets.py と同じ値
const IMG_W = 3840;
const IMG_H = 2160;
const IRIS = { cx: 1918, cy: 1082, r: 824 };
const PAD = 10;
const PUPIL_R = 150;
// 画面上の虹彩の中心
const SCREEN_CX = W / 2;
const SCREEN_CY = 830;

const fontHandle = typeof window !== 'undefined' ? delayRender('SekaiEyeShort font') : null;
if (typeof window !== 'undefined') {
    new FontFace('Sekai Noto Serif', `url(${staticFile('fonts/NotoSerifJP-VF.ttf')})`)
        .load()
        .then((f) => document.fonts.add(f))
        .catch((e) => console.error(e))
        .finally(() => fontHandle !== null && continueRender(fontHandle));
}

export type SekaiEyeShortProps = { from: number; to: number; silent?: boolean };

// 0:46.0（Bメロの頭の少し前）〜 1:23.2。前の Suno 用ショート（0m46s-1m24s、37.2秒）と同じ区間
export const SEKAI_EYE_SHORT: SekaiEyeShortProps = { from: 46.0, to: 83.2 };
export const sekaiEyeShortFrames = (p: SekaiEyeShortProps) => Math.round((p.to - p.from) * FPS);

// 景色の切り替え（曲の秒）。サビは歌詞の行の頭と、行の真ん中で切り替える
type Scene = { t: number; src: string | null; color?: string }; // src=null は元の瞳（ジャケの景色）
const SCENES: Scene[] = [
    { t: 0, src: 'l1_new_world' },
    { t: 49.58, src: 'l2_rooftop' },
    { t: 52.28, src: 'l3_boundary' },
    { t: 55.3, src: 'l4_aerial', color: 'c4_aerial' }, // 「こんなにも嬉しいんだ！」で線画に色が広がる
    { t: 59.52, src: 'mj_08_mediterranean_sunny_payoff' },
    { t: 60.98, src: 'mj_01_europe_alps_village' },
    { t: 62.44, src: 'mj_02_taiwan_jiufen_lanterns' },
    { t: 64.03, src: 'mj_03b_japan_sakura_blossoms' },
    { t: 65.62, src: 'mj_04_usa_grand_canyon_dawn' },
    { t: 67.03, src: 'mj_05_machu_picchu_mist' },
    { t: 68.44, src: 'mj_06_japan_fuji_sea_of_clouds' },
    { t: 70.18, src: 'mj_07_europe_venice_sunny' },
    { t: 71.92, src: 'mj_09_uyuni_blue_sky_mirror' },
    { t: 73.06, src: 'mj_12_taiwan_night_market' },
    { t: 74.2, src: 'mj_03_japan_kyoto_twilight' },
    { t: 75.66, src: 'mj_13_japan_takayama_oldtown' },
    { t: 77.12, src: 'mj_11_harbor_aerial_real' },
    { t: 78.57, src: 'mj_14_japan_yokohama_twilight' },
    { t: 80.02, src: 'mj_10_travel_market_warmth' },
    { t: 81.3, src: null }, // ジャケの瞳に戻る
];
const COLOR_FILL = { from: 55.8, to: 59.1 };
const HITS = [59.52, 71.92];
const DROP = 59.52;
const END_CARD = 81.3;
const REVEAL = 0.32; // 景色が瞳孔から外へ広がる秒数

// カメラ（瞳の絵の倍率）
const scaleAt = (t: number) => {
    const build = interpolate(t, [46, DROP], [0.5, 0.57], clamp);
    const punch = t >= DROP ? interpolate(t - DROP, [0, 0.12, 1.2], [0, 0.07, 0.04], { ...clamp, easing: easeOut }) : 0;
    const drift = interpolate(t, [DROP, END_CARD], [0, 0.04], clamp);
    const endBack = interpolate(t, [END_CARD - 0.2, END_CARD + 1.2], [0, -0.09], { ...clamp, easing: easeOut });
    return build + punch + drift + endBack;
};

const SceneImg: React.FC<{ src: string; t: number; t0: number; i: number }> = ({ src, t, t0, i }) => {
    // 虹彩の中でゆっくり寄りながら少し回す（行ごとに向きを変える）
    const k = t - t0;
    const z = 1.12 + 0.025 * k;
    const rot = (i % 2 ? -1 : 1) * 0.6 * k;
    return (
        <Img
            src={E(`scenes/${src}.jpg`)}
            style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${z}) rotate(${rot}deg)`,
            }}
        />
    );
};

const Iris: React.FC<{ t: number }> = ({ t }) => {
    const D = IRIS.r * 2;
    let cur = 0;
    for (let i = 0; i < SCENES.length; i++) if (t >= SCENES[i].t) cur = i;
    const layers: React.ReactNode[] = [];
    // ひとつ前の景色を下に、いまの景色を瞳孔から外へ円で広げる
    for (const i of [cur - 1, cur]) {
        if (i < 0) continue;
        const s = SCENES[i];
        const p = i === 0 ? 1 : interpolate(t - s.t, [0, REVEAL], [0, 1], { ...clamp, easing: easeOut });
        const rad = interpolate(p, [0, 1], [PUPIL_R / IRIS.r, 1.02]) * 100;
        const inner =
            s.src === null ? null : (
                <>
                    <SceneImg src={s.src} t={t} t0={s.t} i={i} />
                    {/* 虹彩の紫になじませる */}
                    <div style={{ position: 'absolute', inset: 0, background: 'rgba(150,110,235,0.22)', mixBlendMode: 'multiply' }} />
                    {s.color ? (
                        <div
                            style={{
                                position: 'absolute',
                                inset: 0,
                                clipPath: `circle(${interpolate(t, [COLOR_FILL.from, COLOR_FILL.to], [0, 75], { ...clamp, easing: Easing.inOut(Easing.quad) })}% at 50% 50%)`,
                            }}
                        >
                            <SceneImg src={s.color} t={t} t0={s.t} i={i} />
                        </div>
                    ) : null}
                </>
            );
        layers.push(
            <div key={i} style={{ position: 'absolute', inset: 0, clipPath: i === cur ? `circle(${rad / 2}% at 50% 50%)` : undefined }}>
                {inner}
            </div>,
        );
        // 広がる円のふちの光
        if (i === cur && p < 1 && i > 0) {
            layers.push(
                <div
                    key={`ring${i}`}
                    style={{
                        position: 'absolute',
                        left: D / 2 - (rad / 100) * IRIS.r,
                        top: D / 2 - (rad / 100) * IRIS.r,
                        width: (rad / 100) * D,
                        height: (rad / 100) * D,
                        borderRadius: '50%',
                        boxShadow: `0 0 60px 18px rgba(230,210,255,${0.9 * (1 - p)}), inset 0 0 40px 10px rgba(255,255,255,${0.7 * (1 - p)})`,
                    }}
                />,
            );
        }
    }
    const isOriginal = SCENES[cur].src === null && t - SCENES[cur].t > REVEAL;
    // 景色の上にのせる虹彩のすじと紫（元の瞳に戻ったら消す）
    const overlay = SCENES[cur].src === null ? interpolate(t - SCENES[cur].t, [0, REVEAL], [1, 0], clamp) : 1;
    // 瞳孔：切り替えのたびに少し縮んで戻る。サビは拍に合わせて少しだけ脈打つ
    const sinceCut = t - SCENES[cur].t;
    const pupil = PUPIL_R * (1 - 0.14 * Math.exp(-sinceCut * 6) * (cur > 0 ? 1 : 0));
    // 色が広がるときは瞳孔のまわりがきらっと光る
    const fillGlow = interpolate(t, [COLOR_FILL.from, COLOR_FILL.from + 0.4, COLOR_FILL.to], [0, 0.6, 0], clamp);
    return (
        <div
            style={{
                position: 'absolute',
                left: IRIS.cx - IRIS.r,
                top: IRIS.cy - IRIS.r,
                width: D,
                height: D,
                borderRadius: '50%',
                overflow: 'hidden',
                opacity: isOriginal ? 0 : 1,
            }}
        >
            <div style={{ position: 'absolute', inset: 0, background: '#2a1450' }} />
            {layers}
            <Img
                src={E('streaks.png')}
                style={{ position: 'absolute', left: -PAD, top: -PAD, width: D + PAD * 2, height: D + PAD * 2, opacity: overlay }}
            />
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    background: `radial-gradient(circle at 50% 50%, rgba(255,240,255,${fillGlow}) 0%, rgba(200,160,255,${fillGlow * 0.5}) 30%, transparent 60%)`,
                }}
            />
            <div
                style={{
                    position: 'absolute',
                    left: IRIS.r - pupil * 1.25,
                    top: IRIS.r - pupil * 1.25,
                    width: pupil * 2.5,
                    height: pupil * 2.5,
                    borderRadius: '50%',
                    opacity: overlay,
                    background: 'radial-gradient(circle, #1b1030 0%, #1b1030 38%, rgba(40,20,70,0.85) 40%, rgba(60,30,110,0) 50%)',
                }}
            />
        </div>
    );
};

const Eye: React.FC<{ t: number }> = ({ t }) => {
    const s = scaleAt(t);
    const tx = SCREEN_CX - IRIS.cx * s;
    const ty = SCREEN_CY - IRIS.cy * s;
    const side = (IRIS.r + PAD) * 2;
    const over = { position: 'absolute', left: IRIS.cx - IRIS.r - PAD, top: IRIS.cy - IRIS.r - PAD, width: side, height: side } as const;
    return (
        <div style={{ position: 'absolute', left: 0, top: 0, width: IMG_W, height: IMG_H, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
            <Img src={E('base.jpg')} style={{ position: 'absolute', inset: 0, width: IMG_W, height: IMG_H }} />
            <Iris t={t} />
            <Img src={E('occ.png')} style={over} />
            <Img src={E('hl.png')} style={{ ...over, opacity: 0.92 }} />
        </div>
    );
};

const Lyrics: React.FC<{ t: number; from: number; to: number }> = ({ t, from, to }) => {
    const lines = LYRICS.filter((l) => l.t < to && l.end > from);
    const cur = lines.find((l) => t >= l.t && t < l.end);
    if (!cur || t >= END_CARD) return null;
    const k = t - cur.t;
    const tail = cur.end - t;
    const op = Math.min(interpolate(k, [0, 0.25], [0, 1], clamp), interpolate(tail, [0, 0.2], [0, 1], clamp));
    const y = interpolate(k, [0, 0.4], [18, 0], { ...clamp, easing: easeOut });
    const big = t >= DROP;
    return (
        <div
            style={{
                position: 'absolute',
                left: 60,
                right: 60,
                top: 1500,
                textAlign: 'center',
                fontFamily: FONT,
                fontWeight: big ? 500 : 400,
                fontSize: big ? 66 : 56,
                letterSpacing: '0.08em',
                color: '#FFF4E4',
                textShadow: '0 0 18px rgba(40,10,80,0.9), 0 3px 10px rgba(0,0,0,0.6)',
                opacity: op,
                transform: `translateY(${y}px)`,
                lineHeight: 1.5,
            }}
        >
            {cur.text.split('　').map((s, i) => (
                <div key={i}>{s}</div>
            ))}
        </div>
    );
};

const EndCard: React.FC<{ t: number }> = ({ t }) => {
    const op = interpolate(t, [END_CARD + 0.3, END_CARD + 1.0], [0, 1], clamp);
    if (op <= 0) return null;
    const ls = interpolate(t, [END_CARD + 0.3, END_CARD + 1.9], [0.32, 0.2], { ...clamp, easing: easeOut });
    return (
        <div style={{ position: 'absolute', left: 0, right: 0, top: 1450, textAlign: 'center', fontFamily: FONT, opacity: op }}>
            <div style={{ fontWeight: 300, fontSize: 96, letterSpacing: `${ls}em`, color: '#FFECD2', textShadow: '0 0 24px rgba(20,8,40,0.8)' }}>世界はまだ途中</div>
            <div style={{ fontWeight: 500, fontSize: 46, letterSpacing: '0.6em', color: '#F0E8DE', marginTop: 34, textShadow: '0 0 18px rgba(20,8,40,0.8)' }}>六ツ扉</div>
        </div>
    );
};

export const SekaiEyeShort: React.FC<SekaiEyeShortProps> = ({ from, to, silent }) => {
    const frame = useCurrentFrame();
    const t = from + frame / FPS;
    const flash = Math.max(0, ...HITS.map((h) => (t >= h ? interpolate(t - h, [0, 0.05, 0.5], [0, 0.85, 0], clamp) : 0)));
    const fadeIn = interpolate(frame, [0, 8], [0, 1], clamp);
    return (
        <AbsoluteFill style={{ background: '#140a22', overflow: 'hidden' }}>
            {!silent ? <Audio src={AUDIO} startFrom={Math.round(from * FPS)} endAt={Math.round(to * FPS)} /> : null}
            {/* 上下の余白：同じ瞳の絵をぼかしたもの（CSS の blur は書き出しが重いので、素材スクリプトで先にぼかしてある） */}
            <Img src={E('bg.jpg')} style={{ position: 'absolute', inset: 0, width: W, height: H }} />
            <Eye t={t} />
            {/* 瞳の絵の上下のふちを、同じぼかし背景で隠す */}
            <Img src={E('fade.png')} style={{ position: 'absolute', inset: 0, width: W, height: H }} />
            <Lyrics t={t} from={from} to={to} />
            <EndCard t={t} />
            <AbsoluteFill style={{ background: '#fff', opacity: flash, mixBlendMode: 'screen' }} />
            <AbsoluteFill style={{ background: '#000', opacity: 1 - fadeIn }} />
        </AbsoluteFill>
    );
};
