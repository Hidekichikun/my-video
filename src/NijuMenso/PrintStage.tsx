import React, { useId } from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';

// 統一印刷パイプライン。
// ・色は PALETTE だけ。生成動画を入れるときもここの重ね（紙の粒子・周辺の沈み）を通して画風をそろえる
// ・座標は「ステージ座標」：画面中央が (0,0)、カメラ倍率1のとき 1px = 画面1px。原画 2048 四方は 1080px 四方に置く

export const PALETTE = {
  ink: '#141113',
  desk: '#1b1a1b',
  charcoal: '#424340',
  ash: '#7b7a74',
  paper: '#e9e4da',
  pink: '#ff4fa0',
} as const;

export const ART = 1080 / 2048;
/** 原画の座標 → ステージ座標 */
export const art = (x: number, y: number): [number, number] => [(x - 1024) * ART, (y - 1024) * ART];
export const asset = (p: string) => staticFile(`niju-menso/${p}`);

// ---- 時間のヘルパー ----
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeIn = (k: number) => k * k * k;
/** 行き過ぎて戻る（版が滑って止まる動き） */
export const overshoot = (k: number, s = 1.9) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);

/**
 * 12fps 相当のコマ撮り。人物・紙・手書きの線はこれを通した時刻で動かす。
 * from（打点）から数え直すので、コマ撮りにしても音の頭は絶対に遅れない。
 */
export const stepped = (t: number, from = 0, fps = 12) => from + Math.floor((t - from) * fps + 0.02) / fps;

/** 決まった乱数（コマ撮りの揺れ用） */
export const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const jitter = (t: number, amp: number, seed = 0) => {
  const n = Math.floor(t * 12 + 0.02);
  return [(rand(n + seed) - 0.5) * 2 * amp, (rand(n + seed + 57) - 0.5) * 2 * amp];
};

// ---- カメラ ----
export type Cam = { x?: number; y?: number; zoom?: number; rot?: number };
export const Camera: React.FC<Cam & { children: React.ReactNode }> = ({ x = 0, y = 0, zoom = 1, rot = 0, children }) => (
  <div style={{ position: 'absolute', left: 960, top: 540, width: 0, height: 0, transform: `scale(${zoom}) rotate(${rot}deg) translate(${-x}px, ${-y}px)` }}>
    {children}
  </div>
);

// ---- 枠（1:1 ジャケット → 16:9） ----
export type FrameState = {
  /** 0 = 1:1 のジャケット、1 = 16:9 全面 */
  open: number;
  /** 枠の中だけのカメラ（枠を動かさずに中の絵へ寄る） */
  inner?: Cam;
  bg?: string;
  /** 背景を紙の地色のままにする（白い面・黒い面） */
  plain?: boolean;
};
export const frameWidth = (open: number) => lerp(1080, 2100, open);

export const PrintFrame: React.FC<FrameState & { children?: React.ReactNode; dim?: number }> = ({ open, inner = {}, bg = PALETTE.charcoal, plain, dim = 0, children }) => {
  const w = frameWidth(open);
  const h = lerp(1080, 1200, open);
  return (
    <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, overflow: 'hidden', background: bg, boxShadow: open < 1 ? '0 18px 60px rgba(0,0,0,.65)' : undefined }}>
      {!plain && (
        <>
          <Img src={asset('layers/background_16x9.jpg')} style={{ position: 'absolute', left: w / 2 - 1080, top: h / 2 - 608, width: 2160, height: 1215, maxWidth: 'none' }} />
          <Img src={asset('layers/01_background.jpg')} style={{ position: 'absolute', left: w / 2 - 540, top: h / 2 - 540, width: 1080, height: 1080, maxWidth: 'none', opacity: 1 - open }} />
        </>
      )}
      <div style={{ position: 'absolute', left: w / 2, top: h / 2, width: 0, height: 0, transform: `scale(${inner.zoom ?? 1}) rotate(${inner.rot ?? 0}deg) translate(${-(inner.x ?? 0)}px, ${-(inner.y ?? 0)}px)` }}>{children}</div>
      {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: PALETTE.ink, opacity: dim }} />}
    </div>
  );
};

/** ジャケットの擦れた縁（原画の 14_frame と背文字）。open で左右へ割れて出ていく */
export const JacketEdge: React.FC<{ open?: number; typography?: boolean; opacity?: number }> = ({ open = 0, typography = true, opacity = 1 }) => {
  if (open >= 1 || opacity <= 0) return null;
  const shift = open * 520;
  const half = (side: -1 | 1) => (
    <div key={side} style={{ position: 'absolute', left: side < 0 ? -540 : 0, top: -540, width: 540, height: 1080, overflow: 'hidden', transform: `translateX(${side * shift}px) rotate(${side * open * 5}deg)`, opacity }}>
      <Img src={asset('layers/14_frame.png')} style={{ position: 'absolute', left: side < 0 ? 0 : -540, top: 0, width: 1080, height: 1080, maxWidth: 'none' }} />
      {typography && side < 0 && <Img src={asset('layers/15_typography.png')} style={{ position: 'absolute', left: 22 * ART, top: 39 * ART, width: 35 * ART, height: 1978 * ART, maxWidth: 'none' }} />}
    </div>
  );
  return <>{[half(-1), half(1)]}</>;
};

// ---- インク（到達時刻マップ） ----
const hexRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/**
 * maps/*.png は「黒いほど早く届く」時刻の地図。amount（0〜1）まで届いた所だけを color で刷る。
 * fringe > 0 で、これから届く縁を網点で先に出す（にじみが印刷物に見える）
 */
export const InkMap: React.FC<{ map: string; box: [number, number, number, number]; amount: number; color?: string; fringe?: number; opacity?: number; flip?: boolean; dot?: number }> = ({ map, box, amount, color = PALETTE.pink, fringe = 0.06, opacity = 1, flip, dot = 9 }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (amount <= 0.001 || opacity <= 0) return null;
  const [r, g, b] = hexRgb(color);
  const matrix = (a: number, k: number) => `0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  ${-k} 0 0 0 ${k * a}`;
  const img: React.CSSProperties = { position: 'absolute', left: box[0], top: box[1], width: box[2], height: box[3], maxWidth: 'none', transform: flip ? 'scaleX(-1)' : undefined };
  const a = Math.min(amount, 0.985);
  const mask = `radial-gradient(circle at 50% 50%, #000 34%, transparent 42%)`;
  return (
    <div style={{ position: 'absolute', opacity }}>
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <filter id={`${id}s`} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values={matrix(a, 60)} /></filter>
        <filter id={`${id}f`} colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values={matrix(Math.min(0.985, a + fringe), 40)} /></filter>
      </svg>
      {fringe > 0 && (
        <div style={{ position: 'absolute', left: box[0], top: box[1], width: box[2], height: box[3], maskImage: mask, WebkitMaskImage: mask, maskSize: `${dot}px ${dot}px`, WebkitMaskSize: `${dot}px ${dot}px` }}>
          <Img src={asset(`maps/${map}.png`)} style={{ ...img, left: 0, top: 0, filter: `url(#${id}f)` }} />
        </div>
      )}
      <Img src={asset(`maps/${map}.png`)} style={{ ...img, filter: `url(#${id}s)` }} />
    </div>
  );
};

// ---- 画面全体の仕上げ ----
/** 紙の粒子・網目・周辺の沈み。t は visualTime（静止中は粒子も止まる） */
export const PaperFinish: React.FC<{ t: number; grain?: number; vignette?: number }> = ({ t, grain = 0.34, vignette = 0.55 }) => {
  const [gx, gy] = jitter(t, 256, 11);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', mixBlendMode: 'overlay', opacity: grain }}>
        {[0, 1, 2].map((i) => [0, 1].map((j) => (
          <Img key={`${i}${j}`} src={asset('tex/grain.png')} style={{ position: 'absolute', left: i * 1024 - 512 + Math.round(gx), top: j * 1024 - 400 + Math.round(gy), width: 1024, height: 1024, maxWidth: 'none' }} />
        )))}
      </div>
      <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse 75% 80% at 50% 48%, transparent 55%, rgba(10,8,9,${vignette}) 115%)` }} />
    </AbsoluteFill>
  );
};

/** ステージ全体：机（枠の外）＋カメラの中身＋仕上げ */
export const PrintStage: React.FC<{ t: number; cam: Cam; desk?: React.ReactNode; children: React.ReactNode; screen?: React.ReactNode; deskColor?: string; grain?: number }> = ({ t, cam, desk, children, screen, deskColor = PALETTE.desk, grain }) => (
  <AbsoluteFill style={{ background: deskColor, overflow: 'hidden' }}>
    <Camera {...cam}>
      <Img src={asset('layers/background_16x9.jpg')} style={{ position: 'absolute', left: -1250, top: -703, width: 2500, height: 1406, maxWidth: 'none', opacity: 0.2, transform: 'scaleX(-1)' }} />
      {desk}
      {children}
    </Camera>
    {screen}
    <PaperFinish t={t} grain={grain} />
  </AbsoluteFill>
);
