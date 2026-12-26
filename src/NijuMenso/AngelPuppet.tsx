import React, { useId } from 'react';
import { Img, staticFile } from 'remotion';
import { LAYERS, type LayerFile } from './layers';
import { ART, PALETTE } from './PrintStage';

// 15レイヤーの 2.5D パペット。座標は原画 2048 四方のまま。
// 顔は「版」に分かれていて、紙／ピンクのベタ版（base）と黒の網点版（k）を別々にずらせる＝本物の版ズレになる。

export type Part = 'wingL' | 'wingR' | 'pinkBody' | 'pinkNeck' | 'pinkFace' | 'pinkPaint' | 'coat' | 'shadow' | 'whiteNeck' | 'whiteFace' | 'halo' | 'cutout' | 'void';
export type Pose = { x?: number; y?: number; rot?: number; scale?: number; opacity?: number; hide?: boolean; lift?: number };
export type Plate = [number, number];

export type PuppetProps = {
  parts?: Partial<Record<Part, Pose>>;
  /** ピンクの版（顔・首・体）の横ズレ。PINK_HIDDEN で白い顔の裏にぴったり隠れ、0 が原画の位置 */
  pink?: Pose;
  /** 黒い網点版のズレ */
  whiteK?: Plate | null;
  pinkK?: Plate;
  /** 重ね刷り：白い顔の黒版をさらに刷る */
  overprint?: Plate[];
  /** 翼の開き 0=原画 1=大きく広げる（負で畳む） */
  wings?: number;
  /** 端まで全部入った完全な翼（wingFL / wingFR）を使う。枠の外・16:9 ではこちら */
  full?: boolean;
  /** 白い顔の白目に刷られたピンクの瞳 0〜1 */
  eyes?: number;
  /** カメラの横移動に対する奥行きのずれ（px、原画座標） */
  parallax?: number;
  /** インクなど、ピンクの体と黒い胴体の間に挟むもの（ステージ座標） */
  between?: React.ReactNode;
  /** 翼の後ろに敷くもの（ステージ座標） */
  behind?: React.ReactNode;
};

export const PINK_HIDDEN = -196;

const PIVOT: Record<Part, [number, number]> = {
  wingL: [940, 1080], wingR: [1230, 1080], pinkBody: [1300, 2048], pinkNeck: [1200, 860], pinkFace: [1190, 690], pinkPaint: [1200, 1000],
  coat: [1040, 2048], shadow: [1040, 1000], whiteNeck: [975, 760], whiteFace: [975, 700], halo: [985, 202], cutout: [1040, 1400], void: [1300, 2048],
};

const Piece: React.FC<{ file: LayerFile; dx?: number; dy?: number }> = ({ file, dx = 0, dy = 0 }) => {
  const { src, box } = LAYERS[file];
  return <Img src={staticFile(src)} style={{ position: 'absolute', left: box[0] + dx, top: box[1] + dy, width: box[2], height: box[3], maxWidth: 'none' }} />;
};

const tf = (p: Pose, [ox, oy]: [number, number], depth = 0): React.CSSProperties => ({
  position: 'absolute', left: 0, top: 0, width: 2048, height: 2048,
  transformOrigin: `${ox}px ${oy}px`,
  transform: `translate(${(p.x ?? 0) + depth}px, ${p.y ?? 0}px) rotate(${p.rot ?? 0}deg) scale(${p.scale ?? 1})`,
  opacity: p.opacity ?? 1,
  // 剥がれて浮いた紙の影
  filter: p.lift ? `drop-shadow(${p.lift * 26}px ${p.lift * 38}px ${p.lift * 16}px rgba(8,6,7,.6))` : undefined,
});

/** 白目の形で切り抜いたピンクの瞳（座標は原画） */
const EYES = [
  { d: 'M 905 506 C 915 493, 940 493, 954 507 C 945 518, 925 521, 905 506 Z', x: 929, y: 506 },
  { d: 'M 1041 513 C 1050 499, 1072 499, 1087 515 C 1070 526, 1050 523, 1041 513 Z', x: 1063, y: 512 },
];
const Irises: React.FC<{ k: number }> = ({ k }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg style={{ position: 'absolute', left: 797, top: 416, width: 364, height: 200 }} viewBox="797 416 364 200">
      {EYES.map(({ d, x, y }, i) => (
        <g key={i} clipPath={`url(#${id}${i})`}>
          <clipPath id={`${id}${i}`}><path d={d} /></clipPath>
          <circle cx={x} cy={y} r={12.5 * k} fill="#9c1558" /><circle cx={x} cy={y} r={10.4 * k} fill={PALETTE.pink} />
          <circle cx={x} cy={y} r={4.8 * k} fill={PALETTE.ink} /><circle cx={x - 4} cy={y - 4} r={2.1 * k} fill="#fff0f6" />
        </g>
      ))}
    </svg>
  );
};

export const AngelPuppet: React.FC<PuppetProps> = ({ parts = {}, pink = {}, whiteK = [0, 0], pinkK = [0, 0], overprint = [], wings = 0, full, eyes = 0, parallax = 0, between, behind }) => {
  const P = (k: Part): Pose => parts[k] ?? {};
  const part = (k: Part, depth: number, extra: Pose, children: React.ReactNode) => {
    const p = P(k);
    if (p.hide || p.opacity === 0) return null;
    return <div key={k} style={tf({ ...p, rot: (p.rot ?? 0) + (extra.rot ?? 0), x: (p.x ?? 0) + (extra.x ?? 0), y: (p.y ?? 0) + (extra.y ?? 0) }, PIVOT[k], parallax * depth)}>{children}</div>;
  };
  const stage = (node: React.ReactNode) => node && <div style={{ position: 'absolute', left: 1024, top: 1024, width: 0, height: 0, transform: `scale(${1 / ART})` }}>{node}</div>;
  return (
    <div style={{ position: 'absolute', left: -540, top: -540, width: 2048, height: 2048, transform: `scale(${ART})`, transformOrigin: '0 0' }}>
      {stage(behind)}
      {part('wingL', -0.5, full ? { rot: wings * 9 - 5 } : { rot: wings * 5, x: -wings * 26, y: -wings * 20 }, <Piece file={full ? 'wingFL' : 'wingL'} />)}
      {part('wingR', -0.5, full ? { rot: 5 - wings * 9 } : { rot: -wings * 5, x: wings * 26, y: -wings * 20 }, <Piece file={full ? 'wingFR' : 'wingR'} />)}
      {parts.void && part('void', 0, {}, <><Piece file="void" /><div style={{ position: 'absolute', left: 1131, top: 2040, width: 660, height: 260, background: PALETTE.paper }} /></>)}
      {!pink.hide && (
        <div style={tf(pink, [1200, 1400], parallax * -0.2)}>
          {part('pinkBody', 0, {}, <><Piece file="pinkBody" /><div style={{ position: 'absolute', left: 1131, top: 2040, width: 660, height: 260, background: PALETTE.pink }} /></>)}
          {part('pinkNeck', 0, {}, <><Piece file="pinkNeckBig_base" /><Piece file="pinkNeckBig_k" dx={pinkK[0]} dy={pinkK[1]} /></>)}
          {part('pinkFace', 0, {}, <><Piece file="pinkBig_base" /><Piece file="pinkBig_k" dx={pinkK[0]} dy={pinkK[1]} /></>)}
        </div>
      )}
      {parts.pinkPaint && part('pinkPaint', -0.1, {}, <Piece file="pinkPaint" />)}
      {stage(between)}
      {parts.cutout && part('cutout', 0.2, {}, <Piece file="cutout" />)}
      {part('coat', 0.2, {}, <><Piece file="coat" /><div style={{ position: 'absolute', left: 494, top: 2036, width: 1118, height: 300, background: '#1c181a' }} /></>)}
      {parts.shadow && part('shadow', 0.2, {}, <Piece file="shadow" />)}
      {part('whiteNeck', 0.3, {}, <Piece file="whiteNeck" />)}
      {part('whiteFace', 0.4, {}, (
        <>
          <Piece file="whiteBig_base" />
          {whiteK && <Piece file="whiteBig_k" dx={whiteK[0]} dy={whiteK[1]} />}
          {overprint.map(([x, y], i) => <div key={i} style={{ opacity: 0.62 }}><Piece file="whiteBig_k" dx={x} dy={y} /></div>)}
          {eyes > 0 && <Irises k={eyes} />}
        </>
      ))}
      {part('halo', 0.6, {}, <Piece file="halo" />)}
    </div>
  );
};
