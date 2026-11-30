import React, { useEffect, useState } from 'react';
import {
    AbsoluteFill,
    Audio,
    Easing,
    Img,
    OffthreadVideo,
    Sequence,
    continueRender,
    delayRender,
    interpolate,
    staticFile,
    useCurrentFrame,
    useVideoConfig,
} from 'remotion';
import { CUTS, Cut, HITS, LYRICS, SONG_SECONDS, TITLE_END, TITLE_OPEN, isChorus } from './data';

// 世界はまだ途中 — MV
// 絵の流れ: Midjourney（キャラ設定画）→ Codex（カットごとの静止画）→ Gemini/Veo（静止画を8秒の動画に）
// カット表は src/SekaiMadaTochu/cuts.json。素材を置いたら python scripts/sekai_mada_tochu_cuts.py で反映
// カットごとに素材の段階（status）で見せ方が変わる
//   video: public/sekai-mada-tochu/clips/<id>.mp4 を流す（頭から。再利用カットは clipFrom 秒目から）
//   still: public/sekai-mada-tochu/stills/<id>.png をゆっくりズーム（Veo 待ちの仮置き）
//   none : 番号と内容を書いた仮カード（絵コンテ代わりに尺を確かめる用）

export const FPS = 30;
export const SEKAI_DURATION = Math.round(SONG_SECONDS * FPS);
const AUDIO = staticFile('sekai-mada-tochu/世界はまだ途中_完成.wav');
const FONT = "'Sekai Shippori', 'Noto Serif CJK JP', serif";
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

const CutView: React.FC<{ cut: Cut; frames: number }> = ({ cut, frames }) => {
    const frame = useCurrentFrame();
    if (cut.status === 'video') {
        return (
            <OffthreadVideo
                src={staticFile(`sekai-mada-tochu/clips/${cut.src}.mp4`)}
                startFrom={Math.round(cut.clipFrom * FPS)}
                muted
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
        );
    }
    if (cut.status === 'still') {
        const p = (frame + cut.clipFrom * FPS) / Math.max(1, frames - 1 + cut.clipFrom * FPS);
        return (
            <AbsoluteFill style={{ overflow: 'hidden' }}>
                <Img
                    src={staticFile(`sekai-mada-tochu/stills/${cut.src}.png`)}
                    style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        transform: `scale(${interpolate(p, [0, 1], [1.0, 1.08])})`,
                    }}
                />
            </AbsoluteFill>
        );
    }
    return (
        <AbsoluteFill
            style={{
                background: isChorus(cut.start) ? '#2a1d3f' : '#14202e',
                color: '#e9eef5',
                fontFamily: FONT,
                justifyContent: 'flex-start',
                padding: '90px 160px 0',
            }}
        >
            <div style={{ fontSize: 38, opacity: 0.6, letterSpacing: 4 }}>
                {cut.id}
                {cut.src !== cut.id ? `（${cut.src} を再利用）` : ''}　{fmt(cut.start)}–{fmt(cut.end)}　{cut.section}
            </div>
            <div style={{ fontSize: 56, marginTop: 24, lineHeight: 1.5 }}>{cut.memo}</div>
        </AbsoluteFill>
    );
};

// 歌詞: 画面下にふわっと出る。サビは少し大きく
const Lyrics: React.FC = () => {
    const t = useCurrentFrame() / FPS;
    const l = LYRICS.find((x) => t >= x.t && t < x.end);
    if (!l) return null;
    const inP = interpolate(t, [l.t, l.t + 0.35], [0, 1], { ...clamp, easing: ease });
    const outP = interpolate(t, [l.end - 0.25, l.end], [1, 0], clamp);
    const big = isChorus(l.t);
    return (
        <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 90 }}>
            <div
                style={{
                    fontFamily: FONT,
                    fontSize: big ? 70 : 58,
                    color: '#fff',
                    letterSpacing: 6,
                    opacity: inP * outP,
                    transform: `translateY(${(1 - inP) * 18}px)`,
                    textShadow: '0 0 18px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.6)',
                    whiteSpace: 'pre',
                }}
            >
                {l.text}
            </div>
        </AbsoluteFill>
    );
};

// 「ドーン」の打点で一瞬白く光る
const HitFlash: React.FC = () => {
    const t = useCurrentFrame() / FPS;
    const a = Math.max(0, ...HITS.map((h) => interpolate(t, [h - 0.03, h, h + 0.45], [0, 0.85, 0], clamp)));
    return <AbsoluteFill style={{ backgroundColor: '#fffaf0', opacity: a, mixBlendMode: 'screen' }} />;
};

const Title: React.FC = () => {
    const { durationInFrames } = useVideoConfig();
    const t = useCurrentFrame() / FPS;
    const end = durationInFrames / FPS;
    const open = interpolate(t, [TITLE_OPEN[0], TITLE_OPEN[0] + 1.2, TITLE_OPEN[1] - 1, TITLE_OPEN[1]], [0, 1, 1, 0], clamp);
    const last = interpolate(t, [TITLE_END, TITLE_END + 1.6], [0, 1], clamp);
    // 最後は紙の色に溶けていく
    const paper = interpolate(t, [TITLE_END + 3.5, end - 0.5], [0, 1], clamp);
    const a = Math.max(open, last);
    if (a <= 0 && paper <= 0) return null;
    const dark = paper > 0.5;
    return (
        <>
            <AbsoluteFill style={{ backgroundColor: '#f4efe4', opacity: paper }} />
            <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', opacity: a }}>
                <div
                    style={{
                        fontFamily: FONT,
                        fontSize: 120,
                        letterSpacing: 24,
                        color: dark ? '#3a3a3a' : '#fff',
                        textShadow: dark ? 'none' : '0 0 30px rgba(0,0,0,0.6)',
                        transform: `translateY(${(1 - a) * 12}px)`,
                    }}
                >
                    世界はまだ途中
                </div>
            </AbsoluteFill>
        </>
    );
};

const loadFont = async () => {
    const f = new FontFace('Sekai Shippori', `url(${staticFile('fonts/ShipporiMincho-SemiBold.ttf')}) format('truetype')`);
    document.fonts.add(await f.load());
};

export const SekaiMadaTochu: React.FC<{ showLyrics?: boolean }> = ({ showLyrics = true }) => {
    const [handle] = useState(() => delayRender('font'));
    useEffect(() => {
        loadFont()
            .catch((e) => console.error(e))
            .finally(() => continueRender(handle));
    }, [handle]);

    return (
        <AbsoluteFill style={{ backgroundColor: '#000' }}>
            {CUTS.map((c) => {
                const from = Math.round(c.start * FPS);
                const frames = Math.max(1, Math.round(c.end * FPS) - from);
                return (
                    <Sequence key={c.id} from={from} durationInFrames={frames}>
                        <CutView cut={c} frames={frames} />
                    </Sequence>
                );
            })}
            <HitFlash />
            {showLyrics && <Lyrics />}
            <Title />
            <Audio src={AUDIO} />
        </AbsoluteFill>
    );
};
