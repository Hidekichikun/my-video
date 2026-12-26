import React, { useId } from 'react';
import { Freeze, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import type { Plate } from './AngelPuppet';
import { type Clip, CLIPS, LAYERS } from './layers';
import { asset, clamp, PALETTE } from './PrintStage';
import { FPS } from './timeline';

// Phase 2 の静止画（1344x756）を画面いっぱい（1920x1080、ステージ座標の中央）に置く。
// 「紙の絵（_paper）」の上に「ピンクの版（_pink）」を乗算で刷るので、版だけをずらす・消す・刷り直すことができる。

export type StillId = '02' | '03' | '04' | '05';
export const SK = 1920 / 1344;
/** 静止画の座標（1344x756）→ ステージ座標 */
export const at02 = (x: number, y: number): [number, number] => [(x - 672) * SK, (y - 378) * SK];

const FULL: React.CSSProperties = { position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, maxWidth: 'none' };

export type StillProps = {
  id: StillId;
  /** ピンクの版のズレ（px） */
  pink?: Plate;
  pinkOpacity?: number;
  /** ピンクの版だけに掛けるマスク（涙を上から流すなど） */
  pinkMask?: string;
  /** 二度刷り：同じ版をもう一度ずらして刷る */
  ghost?: Plate;
  /** 呼吸 0〜1。胸から下だけがふくらむ */
  breath?: number;
  /** 呼吸の境目（画面の高さに対する割合） */
  chest?: number;
  children?: React.ReactNode;
};

export const Still: React.FC<StillProps> = ({ id, pink = [0, 0], pinkOpacity = 1, pinkMask, ghost, breath = 0, chest = 0.62, children }) => {
  const plate = (k: string, [dx, dy]: Plate, opacity: number) => (
    <Img key={k} src={asset(`stills/${id}_pink.png`)} style={{ ...FULL, left: dx, top: dy, opacity, mixBlendMode: 'multiply', maskImage: pinkMask, WebkitMaskImage: pinkMask }} />
  );
  const picture = (
    <div style={{ ...FULL, isolation: 'isolate' }}>
      <Img src={asset(`stills/${id}_paper.jpg`)} style={FULL} />
      {pinkOpacity > 0 && plate('p', pink, pinkOpacity)}
      {ghost && plate('g', ghost, pinkOpacity * 0.7)}
      {children && <div style={{ position: 'absolute', left: 960, top: 540 }}>{children}</div>}
    </div>
  );
  const mask = `linear-gradient(180deg, transparent ${chest * 100 - 12}%, #000 ${chest * 100 + 12}%)`;
  return (
    <div style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080, overflow: 'hidden' }}>
      {picture}
      {breath > 0 && <div style={{ ...FULL, maskImage: mask, WebkitMaskImage: mask }}><div style={{ ...FULL, transformOrigin: '50% 100%', transform: `scale(${1 + breath * 0.008}, ${1 + breath * 0.02})` }}>{picture}</div></div>}
    </div>
  );
};

/** 02 から切り抜いた正面の顔（w02 / p02）と瞳（iris02）。座標は静止画のまま */
export const Face02: React.FC<{ file: 'w02' | 'p02' | 'iris02'; x?: number; y?: number; scale?: number; rot?: number; opacity?: number; origin?: [number, number] }> = ({ file, x = 0, y = 0, scale = 1, rot = 0, opacity = 1, origin }) => {
  const { src, box: [bx, by, bw, bh] } = LAYERS[file];
  const [l, t] = at02(bx, by);
  const [ox, oy] = origin ? [(origin[0] - bx) * SK, (origin[1] - by) * SK] : [(bw * SK) / 2, (bh * SK) / 2];
  return <Img src={staticFile(src)} style={{ position: 'absolute', left: l, top: t, width: bw * SK, height: bh * SK, maxWidth: 'none', opacity, transformOrigin: `${ox}px ${oy}px`, transform: `translate(${x}px, ${y}px) rotate(${rot}deg) scale(${scale})` }} />;
};

/** 正面のピンクの目だけを窓から覗かせる。w,h は窓の大きさ、lid は 0=開 1=閉 */
export const PinkEye: React.FC<{ w: number; h: number; lid?: number; dx?: number; zoom?: number; gray?: boolean }> = ({ w, h, lid = 0, dx = 0, zoom = 5, gray }) => {
  const [ex, ey] = at02(799, 293);
  return (
    <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, overflow: 'hidden', background: gray ? PALETTE.paper : PALETTE.pink, filter: gray ? 'grayscale(1) contrast(1.2)' : 'contrast(1.12)' }}>
      <div style={{ position: 'absolute', left: w / 2, top: h / 2, transform: `scale(${zoom}) translate(${-ex + dx / zoom}px, ${-ey}px)` }}><Face02 file="p02" /></div>
      {lid > 0 && <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h * (0.18 + 0.42 * clamp(lid)), background: PALETTE.pink, borderBottom: `${h * 0.035}px solid ${PALETTE.ink}`, borderRadius: '0 0 50% 50%' }} />}
    </div>
  );
};

/**
 * 生成動画の差し替え口。public/niju-menso/clips/<name>.mp4 があれば動画、無ければ children（静止画＋2.5D）を描く。
 * 有無は scripts/niju_menso_assets.py が layers.ts の CLIPS に書き出す。
 * 動画も同じ印刷の重ね（色の締め・網点）を通し、紙の粒子と周辺の沈みは PrintStage 側で共通に掛かる。
 */
export const Slot: React.FC<{ name: keyof typeof CLIPS; at: number; children: React.ReactNode }> = ({ name, at, children }) => {
  const clip = CLIPS[name] as Clip | null;
  return clip ? <PrintedClip clip={clip} at={at} /> : <>{children}</>;
};
export const hasClip = (name: keyof typeof CLIPS) => CLIPS[name] !== null;

const PrintedClip: React.FC<{ clip: Clip; at: number }> = ({ clip, at }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const frame = useCurrentFrame();
  const from = Math.round(at * FPS);
  const last = from + Math.max(1, Math.floor(clip.dur * FPS) - 2);
  const dots = 'radial-gradient(circle at 50% 50%, rgba(20,17,19,.55) 22%, transparent 46%)';
  const video = (
    <Sequence from={from} layout="none">
      <OffthreadVideo src={staticFile(clip.src)} muted style={{ ...FULL, objectFit: 'cover', filter: `url(#${id})` }} />
    </Sequence>
  );
  return (
    <div style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080, overflow: 'hidden', isolation: 'isolate', background: PALETTE.ink }}>
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        {/* 青みを抜き、黒を締めて、紙の白とピンクだけの刷り色へ寄せる */}
        <filter id={id} colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1.10 0 0 0 -0.03  0 1.06 0.02 0 -0.03  0 0.10 0.92 0 -0.03  0 0 0 1 0" />
          <feComponentTransfer>{(['R', 'G', 'B'] as const).map((c) => React.createElement(`feFunc${c}`, { key: c, type: 'table', tableValues: '0.065 0.20 0.46 0.74 0.945' }))}</feComponentTransfer>
        </filter>
      </svg>
      {/* 尺が足りないときは最後のコマで止める */}
      {frame > last ? <Freeze frame={last}>{video}</Freeze> : video}
      <div style={{ ...FULL, background: dots, backgroundSize: '6px 6px', mixBlendMode: 'multiply', opacity: 0.32 }} />
    </div>
  );
};
