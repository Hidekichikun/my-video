import React from 'react';
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame } from 'remotion';

// DUETA（音源分離サービス）の操作画面を見せる縦ショート 1080x1920
// 録画 public/dueta/screen.mp4（1856x892）の実音をそのまま使い、操作した行へ寄る。
// 時刻はすべて「録画の秒」。ミュートの瞬間は M ボタンの点灯を 0.1 秒刻みで検出した値。

const FPS = 30;
const SRC_W = 1856;
const SRC_H = 892;
const PANEL_Y = 500;
const PANEL_H = 740;
const GAIN = 4; // 録画の音が小さい（ピーク約 -13dB）ので持ち上げる
const FONT = "'Noto Sans JP', 'BIZ UDGothic', sans-serif";
const MONO = "'Consolas', monospace";

const C = { drums: '#93AFE0', bass: '#9A86E0', synth: '#8FE8BF', ens: '#BBA9DD', vocal: '#E3B5BE', fx: '#8CCBE0', ink: '#070B14', text: '#F4F6FB' };

const STEMS: [string, string][] = [
  ['KICK', C.drums], ['SNARE', C.drums], ['HI-HAT', C.drums], ['RIDE', C.drums], ['CRASH', C.drums], ['PERC', C.drums],
  ['SUB BASS', C.bass], ['MID BASS', C.bass],
  ['MAIN LEAD', C.synth], ['PAD', C.synth], ['PLUCK', C.synth],
  ['GUITAR', C.ens], ['PIANO', C.ens], ['STRINGS', C.ens],
  ['LEAD VOCAL', C.vocal], ['BACKGROUND VOCALS', C.vocal], ['FX', C.fx],
];

// カメラ：録画の座標で中心と倍率
type Cam = { t: number; x: number; y: number; s: number };
type Title = { t: number; kicker: string; lines: string[]; color?: string };
type Clip = {
  from: number; to: number;
  cam: Cam[];
  titles: Title[];
  mute?: { stem: string; on: number; off: number };
  boost?: { on: Record<string, number>; label: string };
  box?: { t: number; x: number; y: number; w: number; h: number; color: string };
};

const CLIPS: Clip[] = [
  {
    from: 86.4, to: 93.6,
    cam: [{ t: 86.4, x: 650, y: 446, s: 0.83 }, { t: 89.6, x: 650, y: 446, s: 0.83 }, { t: 90.6, x: 300, y: 300, s: 1.75 }, { t: 93.6, x: 300, y: 590, s: 1.75 }],
    titles: [
      { t: 86.4, kicker: 'DUETA で音源分離', lines: ['1曲を', '17の音に分解'] },
      { t: 90.0, kicker: 'ドラムだけで6つ', lines: ['キックもスネアも', '別々のトラック'], color: C.drums },
    ],
  },
  {
    from: 16.4, to: 19.8,
    cam: [{ t: 16.4, x: 330, y: 600, s: 1.5 }, { t: 17.4, x: 330, y: 690, s: 1.9 }],
    titles: [{ t: 16.4, kicker: '「M」を押すと', lines: ['歌だけ消える'], color: C.vocal }],
    mute: { stem: 'LEAD VOCAL', on: 18.0, off: 99 },
    box: { t: 16.9, x: 326, y: 712, w: 38, h: 40, color: C.vocal },
  },
  {
    from: 26.8, to: 33.7,
    cam: [{ t: 26.8, x: 330, y: 690, s: 1.9 }],
    titles: [
      { t: 26.8, kicker: 'コーラスは残ったまま', lines: ['歌だけ消える'], color: C.vocal },
      { t: 30.3, kicker: 'もう一度押すと', lines: ['歌が戻る'], color: C.vocal },
    ],
    mute: { stem: 'LEAD VOCAL', on: 0, off: 30.3 },
    box: { t: 0, x: 326, y: 712, w: 38, h: 40, color: C.vocal },
  },
  {
    // スネアは消しても 1〜2dB しか変わらず分かりにくかったので、低音がはっきり抜けるキックを使う
    from: 184.6, to: 193.8,
    cam: [{ t: 184.6, x: 400, y: 300, s: 1.45 }, { t: 185.8, x: 330, y: 250, s: 1.8 }],
    titles: [
      { t: 184.6, kicker: '次はドラム', lines: ['キックだけ消す'], color: C.drums },
      { t: 190.9, kicker: 'もう一度押すと', lines: ['キックが戻る'], color: C.drums },
    ],
    mute: { stem: 'KICK', on: 187.0, off: 190.9 },
    box: { t: 185.8, x: 326, y: 187, w: 38, h: 40, color: C.drums },
  },
  {
    from: 136.8, to: 142.4,
    cam: [{ t: 136.8, x: 400, y: 420, s: 1.5 }, { t: 137.8, x: 400, y: 420, s: 2.0 }],
    titles: [{ t: 136.8, kicker: '音量も1つずつ', lines: ['ベースだけ', '大きくする'], color: C.bass }],
    boost: { on: { 'SUB BASS': 137.7, 'MID BASS': 138.9 }, label: '+6 dB' },
    box: { t: 137.3, x: 400, y: 412, w: 156, h: 78, color: C.bass },
  },
  {
    from: 128.5, to: 133.6,
    cam: [{ t: 128.5, x: 1130, y: 200, s: 1.5 }, { t: 129.6, x: 1135, y: 190, s: 2.0 }],
    titles: [{ t: 128.5, kicker: '仕上げは', lines: ['分けた音を', 'まとめて保存'], color: C.synth }],
    box: { t: 129.6, x: 970, y: 6, w: 324, h: 50, color: C.synth },
  },
];

const frames = (c: Clip) => Math.round((c.to - c.from) * FPS);
export const DUETA_SHORT_FRAMES = CLIPS.reduce((a, c) => a + frames(c), 0);

const ease = Easing.inOut(Easing.cubic);
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const camAt = (cam: Cam[], t: number) => {
  let i = 0;
  while (i < cam.length - 1 && t >= cam[i + 1].t) i++;
  const a = cam[i];
  const b = cam[Math.min(i + 1, cam.length - 1)];
  const p = a === b ? 0 : interpolate(t, [a.t, b.t], [0, 1], { ...clamp, easing: ease });
  const s = a.s + (b.s - a.s) * p;
  const halfW = 540 / s;
  const halfH = PANEL_H / 2 / s;
  const x = Math.min(SRC_W - halfW, Math.max(halfW, a.x + (b.x - a.x) * p));
  const y = Math.min(SRC_H - halfH, Math.max(halfH, a.y + (b.y - a.y) * p));
  return { x, y, s };
};

const Heading: React.FC<{ title: Title; t: number; still: boolean }> = ({ title, t, still }) => {
  const f = Math.max(0, (t - title.t) * FPS);
  // 冒頭の見出しは1コマ目から出しておく（サムネに使われるため）
  const p = still ? 1 : spring({ frame: f + 4, fps: FPS, config: { damping: 18, stiffness: 190 } });
  return (
    <div style={{ position: 'absolute', left: 64, right: 64, top: 0, height: PANEL_Y - 44, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', transform: `translateY(${(1 - p) * 26}px)`, opacity: Math.min(1, p * 1.2) }}>
      <div style={{ fontSize: 46, fontWeight: 700, color: title.color ?? C.synth, marginBottom: 6 }}>{title.kicker}</div>
      {title.lines.map((l) => (
        <div key={l} style={{ fontSize: 112, fontWeight: 900, lineHeight: 1.16, letterSpacing: '-0.02em', color: C.text, whiteSpace: 'nowrap' }}>{l}</div>
      ))}
    </div>
  );
};

const Chips: React.FC<{ clip: Clip; t: number; intro: boolean }> = ({ clip, t, intro }) => (
  <div style={{ position: 'absolute', left: 64, width: 880, top: PANEL_Y + PANEL_H + 40, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
    {STEMS.map(([name, color], i) => {
      const m = clip.mute?.stem === name ? clip.mute : undefined;
      const muted = m ? t >= m.on && t < m.off : false;
      const bOn = clip.boost?.on[name];
      const b = bOn !== undefined && t >= bOn ? clip.boost : undefined;
      // 切り替わった瞬間だけ少し跳ねる
      const at = m ? (t >= m.off ? m.off : m.on) : b && bOn ? bOn : -1;
      const since = t - at;
      const pop = at > 0 && since >= 0 && since < 0.4 ? 1 + 0.14 * Math.sin((since / 0.4) * Math.PI) : 1;
      const show = intro ? interpolate(t - clip.from, [0.5 + i * 0.1, 0.62 + i * 0.1], [0.14, 1], clamp) : 1;
      const dim = clip.boost && bOn === undefined && t >= Math.min(...Object.values(clip.boost.on)) ? 0.45 : 1;
      return (
        <div key={name} style={{
          fontFamily: MONO, fontWeight: 700, fontSize: 34, lineHeight: '54px', padding: '0 16px', borderRadius: 10,
          background: muted ? 'transparent' : color, color: muted ? '#8791A6' : C.ink,
          boxShadow: muted ? 'inset 0 0 0 3px #4A5366' : 'none', textDecoration: muted ? 'line-through' : 'none',
          opacity: show * dim, transform: `scale(${pop})`,
        }}>
          {name}{b ? ` ${b.label}` : ''}
        </div>
      );
    })}
  </div>
);

const ClipView: React.FC<{ clip: Clip; intro: boolean; last: boolean }> = ({ clip, intro, last }) => {
  const frame = useCurrentFrame();
  const n = frames(clip);
  const t = clip.from + frame / FPS;
  const cam = camAt(clip.cam, t);
  const title = [...clip.titles].reverse().find((x) => t >= x.t - 0.001) ?? clip.titles[0];
  const { box } = clip;
  const boxIn = box ? interpolate(t, [box.t, box.t + 0.3], [0, 1], clamp) : 0;
  return (
    <AbsoluteFill>
      <Heading key={title.t} title={title} t={t} still={intro && title === clip.titles[0]} />
      <div style={{ position: 'absolute', left: 0, top: PANEL_Y, width: 1080, height: PANEL_H, overflow: 'hidden', background: C.ink }}>
        <div style={{ position: 'absolute', width: SRC_W, height: SRC_H, transformOrigin: '0 0', transform: `translate(${540 - cam.x * cam.s}px, ${PANEL_H / 2 - cam.y * cam.s}px) scale(${cam.s})` }}>
          <OffthreadVideo
            src={staticFile('dueta/screen.mp4')}
            startFrom={Math.round(clip.from * FPS)}
            volume={(f) => GAIN * interpolate(f, [0, 3, n - (last ? 24 : 4), n - 1], [0, 1, 1, 0], clamp)}
            style={{ width: SRC_W, height: SRC_H }}
          />
          {box && (
            <div style={{ position: 'absolute', left: box.x - 5, top: box.y - 5, width: box.w + 10, height: box.h + 10, borderRadius: 14, border: `4px solid ${box.color}`, opacity: boxIn, transform: `scale(${1.5 - 0.5 * boxIn})` }} />
          )}
        </div>
      </div>
      <Chips clip={clip} t={t} intro={intro} />
      {last && (
        <div style={{ position: 'absolute', left: 64, top: 1600, fontSize: 34, fontWeight: 700, color: '#A9B3C8' }}>使った曲：二重面相</div>
      )}
    </AbsoluteFill>
  );
};

export const DuetaShort: React.FC = () => {
  let at = 0;
  return (
    <AbsoluteFill style={{ background: C.ink, fontFamily: FONT }}>
      {CLIPS.map((c, i) => {
        const from = at;
        at += frames(c);
        return (
          <Sequence key={c.from} from={from} durationInFrames={frames(c)}>
            <ClipView clip={c} intro={i === 0} last={i === CLIPS.length - 1} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
