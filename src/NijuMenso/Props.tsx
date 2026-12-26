import React from 'react';
import { Img } from 'remotion';
import { type FillProps } from './types';
import { Print, type TypeKind } from './LyricPrint';
import { asset, clamp, easeIn, easeOut, lerp, PALETTE, prog, rand, stepped } from './PrintStage';

// 全編で使い回す小道具：検品スタンプ・修正ペン・指さし・額縁・値札・活字・指紋・手書きのSTET

const { ink, paper, pink, charcoal, ash } = PALETTE;
const wearMask: React.CSSProperties = { maskImage: `url("${asset('tex/wear.png')}")`, WebkitMaskImage: `url("${asset('tex/wear.png')}")`, maskSize: '1024px', WebkitMaskSize: '1024px' };

/** 左から順に書かれていく（手書きの文字に掛ける） */
export const Wipe: React.FC<FillProps & { t: number; at: number; dur: number }> = ({ t, at, dur, children }) => {
  if (t < at - 0.017) return null;
  const k = prog(t, at - 0.034, at + dur);
  return <div style={{ position: 'absolute', left: -1600, top: -900, width: 3200, height: 1800, clipPath: k < 1 ? `inset(0 ${100 - k * 100}% 0 0)` : undefined }}><div style={{ position: 'absolute', left: 1600, top: 900 }}>{children}</div></div>;
};
/** Wipe は画面幅ぶんの帯なので、文字の左端〜右端だけを時間に割り当てる */
export const HandWrite: React.FC<{ t: number; at: number; dur: number; x: number; y: number; w: number; size: number; rot?: number; kind?: TypeKind; color?: string; out?: number; children: React.ReactNode }> = ({ t, at, dur, x, y, w, size, rot = 0, kind = 'handjp', color = pink, out, children }) => {
  if (t < at - 0.017 || (out !== undefined && t >= out - 0.017)) return null;
  const k = prog(t, at - 0.034, at + dur);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg)` }}>
      <div style={{ position: 'absolute', left: -w / 2, top: -size, width: w * k, height: size * 2, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: w / 2, top: size }}><Print t={t} at={at} x={0} y={0} size={size} kind={kind} color={color} stamp={0} boil>{children}</Print></div>
      </div>
    </div>
  );
};

/** 検品スタンプの跡。押した瞬間だけ沈み、あとはずっと残る */
export const StampMark: React.FC<{ t: number; at: number; x: number; y: number; text: string; size?: number; rot?: number; color?: string; sub?: string; gothic?: boolean; opacity?: number; knock?: string }> = ({ t, at, x, y, text, size = 170, rot = -6, color = paper, sub = 'QC', gothic, opacity = 1, knock }) => {
  if (t < at - 0.017) return null;
  const k = Math.exp(-Math.max(0, t - at) / 0.045);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 'max-content', opacity, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${1 + 0.14 * k})`, ...wearMask }}>
      <div style={{ border: `${size * 0.055}px solid ${color}`, outline: `${size * 0.018}px solid ${color}`, outlineOffset: size * 0.035, padding: `${size * 0.05}px ${size * 0.2}px ${size * 0.08}px`, background: knock ?? 'rgba(20,17,19,.28)', display: 'flex', alignItems: 'center', gap: size * 0.12 }}>
        {sub && <div style={{ fontFamily: 'NM-Gothic', fontSize: size * 0.24, writingMode: 'vertical-rl', color, letterSpacing: '.12em' }}>{sub}</div>}
        <div style={{ fontFamily: gothic ? 'NM-Gothic' : 'NM-Mincho', fontSize: size, lineHeight: 1.16, letterSpacing: gothic ? 0 : '.05em', color, whiteSpace: 'pre' }}>{text}</div>
      </div>
    </div>
  );
};

/** スタンプの本体。打点の2コマ前に影ごと落ちてきて、3コマで離れる */
export const StampTool: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; rot?: number }> = ({ t, at, x, y, w, h, rot = -6 }) => {
  const d = t - at;
  if (d < -0.1 || d > 0.13) return null;
  const up = d < -0.017 ? clamp(-d / 0.1) : d < 0.034 ? 0 : easeIn(clamp((d - 0.034) / 0.1));
  const lift = up * 1;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `translate(${lift * 90}px, ${-lift * 620}px) rotate(${rot}deg) scale(${1 + lift * 0.5})` }}>
      <div style={{ position: 'absolute', inset: 0, background: '#262326', border: `6px solid ${ash}`, boxShadow: `${20 + lift * 90}px ${40 + lift * 260}px ${30 + lift * 40}px rgba(0,0,0,.65)` }} />
      <div style={{ position: 'absolute', left: w / 2 - 60, top: h / 2 - 60, width: 120, height: 120, borderRadius: 60, background: ink, border: `6px solid ${charcoal}` }} />
    </div>
  );
};

/** 修正ペン。先端が (0,0) を指す */
export const FluidPen: React.FC<{ x: number; y: number; rot?: number; scale?: number }> = ({ x, y, rot = 35, scale = 1 }) => (
  <svg style={{ position: 'absolute', left: x, top: y, width: 1, height: 1, overflow: 'visible', filter: 'drop-shadow(26px 34px 14px rgba(0,0,0,.55))' }}>
    <g transform={`rotate(${rot}) scale(${scale})`}>
      <path d="M 0 0 L -9 -34 L 9 -34 Z" fill={paper} /><rect x={-9} y={-70} width={18} height={38} fill={ash} />
      <path d="M -34 -150 L -13 -70 H 13 L 34 -150 Z" fill={paper} stroke={ink} strokeWidth={3} />
      <rect x={-44} y={-640} width={88} height={492} rx={10} fill={paper} stroke={ink} strokeWidth={3} />
      <rect x={-44} y={-430} width={88} height={190} fill={ink} /><rect x={-44} y={-226} width={88} height={10} fill={ash} />
      <text transform="rotate(90)" x={-388} y={16} fill={paper} fontFamily="NM-Gothic" fontSize={44} letterSpacing={8}>FIX</text>
      <rect x={22} y={-630} width={12} height={470} fill="rgba(20,17,19,.13)" />
    </g>
  </svg>
);

/** 指さす手。指先が (0,0)、angle の向きから指す */
export const Pointer: React.FC<{ x: number; y: number; angle: number; scale?: number; light?: boolean }> = ({ x, y, angle, scale = 1, light }) => {
  const f = light ? paper : ink, s = light ? ink : paper;
  return (
    <svg style={{ position: 'absolute', left: x, top: y, width: 1, height: 1, overflow: 'visible' }}>
      <g transform={`rotate(${angle}) scale(${scale}) scale(1 ${Math.abs(angle) > 90 ? -1 : 1})`} stroke={s} strokeWidth={5} strokeLinejoin="round">
        <rect x={-4000} y={-74} width={3690} height={140} fill={f} />
        <rect x={-312} y={-62} width={46} height={118} fill={s} />
        <path d="M -268 -46 C -240 -66, -180 -62, -150 -42 L -14 -34 C 6 -32, 6 -4, -14 -4 L -132 -2 C -112 6, -112 24, -134 28 C -122 40, -134 54, -156 52 C -176 62, -240 62, -268 46 Z" fill={f} />
        <path d="M -196 -44 C -176 -28, -150 -8, -128 -8 M -186 26 H -134 M -196 50 C -186 44, -176 30, -186 24" fill="none" />
        <path d="M -30 -30 C -20 -28, -12 -24, -12 -18" fill="none" strokeWidth={3} />
      </g>
    </svg>
  );
};

/** 額縁。中身は w×h の内側に切り抜く */
export const Gilded: React.FC<{ w: number; h: number; children: React.ReactNode; bg?: string }> = ({ w, h, children, bg = charcoal }) => {
  const ring = (d: number, c: string, b: number, extra?: React.CSSProperties) => <div style={{ position: 'absolute', left: -w / 2 - d, top: -h / 2 - d, width: w + d * 2, height: h + d * 2, boxSizing: 'border-box', border: `${b}px solid ${c}`, ...extra }} />;
  return (
    <>
      <div style={{ position: 'absolute', left: -w / 2 - 84, top: -h / 2 - 84, width: w + 168, height: h + 168, background: '#2b292a', boxShadow: '26px 40px 60px rgba(0,0,0,.7)' }} />
      <div style={{ position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, overflow: 'hidden', background: bg }}><div style={{ position: 'absolute', left: w / 2, top: h / 2 }}>{children}</div></div>
      {ring(84, paper, 5)}{ring(70, ash, 3)}{ring(58, paper, 16, { borderColor: `${paper} ${ash} ${charcoal} ${paper}` })}{ring(30, ash, 2)}{ring(16, paper, 10, { borderColor: `${ash} ${paper} ${paper} ${ash}` })}{ring(4, ink, 5)}
      {[-1, 1].map((sx) => [-1, 1].map((sy) => (
        <svg key={`${sx}${sy}`} style={{ position: 'absolute', left: sx * (w / 2 + 44), top: sy * (h / 2 + 44), width: 1, height: 1, overflow: 'visible' }}>
          <g transform={`scale(${sx} ${sy})`} fill={paper} stroke={ink} strokeWidth={4}>
            <circle r={34} /><circle r={16} fill={ink} />
            <path d="M -30 -10 C -80 -44, -150 -36, -176 -6 C -140 -14, -90 -2, -34 12 Z M -10 -30 C -44 -80, -36 -150, -6 -176 C -14 -140, -2 -90, 12 -34 Z" />
          </g>
        </svg>
      )))}
    </>
  );
};

/** 値札。(0,0) が結び目、揺れは rot で渡す */
export const PriceTag: React.FC<{ x: number; y: number; rot: number; string?: number; price?: string; label?: string; scale?: number }> = ({ x, y, rot, string = 120, price = '$9.99', label = 'GOOD GIRL', scale = 1 }) => (
  <svg style={{ position: 'absolute', left: x, top: y, width: 1, height: 1, overflow: 'visible', filter: 'drop-shadow(12px 18px 8px rgba(0,0,0,.5))' }}>
    <g transform={`rotate(${rot}) scale(${scale})`}>
      <path d={`M 0 0 Q -8 ${string * 0.5}, 0 ${string + 22}`} fill="none" stroke={paper} strokeWidth={4} />
      <path d={`M -34 ${string} L 34 ${string} L 92 ${string + 52} V ${string + 330} H -92 V ${string + 52} Z`} fill={paper} stroke={ink} strokeWidth={4} />
      <circle cx={0} cy={string + 30} r={13} fill={ink} />
      <text x={0} y={string + 114} textAnchor="middle" fontFamily="NM-Gothic" fontSize={32} fill={ink} letterSpacing={2}>{label}</text>
      <path d={`M -66 ${string + 140} H 66`} stroke={ink} strokeWidth={4} />
      <text x={0} y={string + 230} textAnchor="middle" fontFamily="NM-Gothic" fontSize={72} fill={ink}>{price}</text>
      {Array.from({ length: 19 }, (_, i) => <rect key={i} x={-64 + i * 7} y={string + 262} width={2 + ((i * 7) % 4)} height={44} fill={ink} />)}
    </g>
  </svg>
);

/** 活字1本。打点で上から植わる */
export const TypeBlock: React.FC<{ t: number; at: number; x: number; y: number; w: number; h: number; size: number; ch: string; flip?: boolean; hot?: boolean; print?: boolean }> = ({ t, at, x, y, w, h, size, ch, flip, hot, print }) => {
  if (t < at - 0.017) return null;
  const k = Math.exp(-Math.max(0, t - at) / 0.05);
  const face = print ? (hot ? pink : ink) : hot ? pink : paper;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `translateY(${-k * 70}px) scale(${1 + k * 0.16})`, zIndex: k > 0.1 ? 3 : 1 }}>
      {!print && <div style={{ position: 'absolute', inset: 5, background: 'linear-gradient(160deg, #57564f, #353433 60%, #2a2829)', boxShadow: `inset 0 6px 0 ${ash}, inset 6px 0 0 #6a6962, inset -7px -9px 0 ${ink}, ${10 + k * 40}px ${14 + k * 60}px ${16 + k * 20}px rgba(0,0,0,.6)` }} />}
      <div style={{ position: 'absolute', left: w / 2, top: h / 2, transform: `rotate(${flip ? 180 : 0}deg)` }}><Print t={t} at={at} x={0} y={flip ? -size * 0.02 : size * 0.0} size={size} color={face} stamp={0} ghosts={print ? [] : [[4, 5, ink]]}>{ch}</Print></div>
    </div>
  );
};

/** 行列用の胸像（白い顔の量産品） */
export const Bust: React.FC<{ x: number; y: number; h: number; rot?: number; flip?: boolean; filter?: string }> = ({ x, y, h, rot = 0, flip, filter }) => (
  <Img src={asset('sprites/bust.png')} style={{ position: 'absolute', left: x - h * 0.492, top: y - h / 2, width: h * 0.984, height: h, maxWidth: 'none', transform: `rotate(${rot}deg) scaleX(${flip ? -1 : 1})`, filter }} />
);
/** 胸像の瞳にピンクを入れる（ラスサビで工場の天使が目を覚ます） */
export const BustEyes: React.FC<{ x: number; y: number; h: number; k: number }> = ({ x, y, h, k }) => {
  const s = h / 1240; // 胸像は原画の (440,260)〜(1660,1500)
  return <>{[[929, 506], [1063, 512]].map(([ex, ey]) => <div key={ex} style={{ position: 'absolute', left: x + (ex - 1050) * s, top: y + (ey - 880) * s, width: 0, height: 0 }}><div style={{ position: 'absolute', left: -13 * s, top: -11 * s, width: 26 * s, height: 22 * s, borderRadius: '50%', background: `radial-gradient(circle, ${ink} 26%, ${pink} 32%)`, transform: `scale(${k})` }} /></div>)}</>;
};

/** 刷り見本1枚（KV を縮小した見本刷り） */
export const Sheet: React.FC<{ x: number; y: number; s: number; rot?: number; filter?: string; children?: React.ReactNode }> = ({ x, y, s, rot = 0, filter, children }) => (
  <div style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, transform: `rotate(${rot}deg)`, boxShadow: '10px 16px 24px rgba(0,0,0,.5)' }}>
    <Img src={asset('sprites/kv.jpg')} style={{ position: 'absolute', left: 0, top: 0, width: s, height: s, maxWidth: 'none', filter }} />
    <div style={{ position: 'absolute', left: s / 2, top: s / 2 }}>{children}</div>
  </div>
);

/** 押された指紋 */
export const Fingerprint: React.FC<{ t: number; at: number; x: number; y: number; h: number; rot?: number }> = ({ t, at, x, y, h, rot = 14 }) => {
  if (t < at - 0.017) return null;
  const k = Math.exp(-Math.max(0, t - at) / 0.06);
  return <Img src={asset('tex/fingerprint.png')} style={{ position: 'absolute', left: x - h * 0.367, top: y - h / 2, width: h * 0.733, height: h, maxWidth: 'none', transform: `rotate(${rot}deg) scale(${1 + k * 0.18})` }} />;
};

/** 羽根の束が落ちてくる。turn = 裏（ピンク）が見える割合 0〜1 */
export const FeatherFall: React.FC<{ t: number; from: number; n: number; speed?: number; turn?: number; seed?: number; size?: number; spread?: number; clear?: number }> = ({ t, from, n, speed = 120, turn = 0.5, seed = 0, size = 1.5, spread = 1000, clear = 0 }) => (
  <svg style={{ position: 'absolute', left: -1000, top: -600, width: 2000, height: 1200, overflow: 'visible' }} viewBox="-1000 -600 2000 1200">
    {Array.from({ length: n }, (_, i) => {
      const r = (k: number) => rand(i * 7.3 + k + seed);
      const age = t - from - r(1) * 2.2;
      if (age < 0) return null;
      const s = stepped(age, 0, 15);
      const y = -720 - r(2) * 260 + s * speed * (0.75 + r(3) * 0.6);
      if (y > 760) return null;
      const x0 = (r(4) - 0.5) * 2 * spread;
      const x = x0 + Math.sign(x0) * clear * (1 - Math.abs(x0) / spread) + Math.sin(s * 1.1 + i) * 80; // clear：顔のある中央を空ける
      const back = r(5) < turn;
      const open = 0.35 + 0.65 * Math.abs(Math.cos(s * 0.9 + i));
      return <Feather key={i} x={x} y={y} rot={Math.sin(s * 0.8 + i * 2) * 60 + r(6) * 360} sx={open * size * (0.7 + r(7) * 0.8)} sy={size * (0.7 + r(7) * 0.8)} color={back ? paper : ink} />;
    })}
  </svg>
);
export const Feather: React.FC<{ x: number; y: number; rot: number; sx: number; sy: number; color: string }> = ({ x, y, rot, sx, sy, color }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy})`}>
    <path d="M 0 -92 C 24 -66, 30 -10, 14 46 L 20 30 L 6 66 L 9 54 L -3 72 L -2 58 L -13 62 C -28 14, -26 -56, 0 -92 Z M 18 4 L 28 -4 L 24 14 Z" fill={color} stroke={color === ink ? '#3d3a3c' : ash} strokeWidth={2} />
    <path d="M 0 -84 C 3 -30, 1 30, -5 108" fill="none" stroke={color === ink ? ash : ink} strokeWidth={2.6} />
    <path d="M 1 -50 L 14 -34 M 1 -26 L 18 -8 M 0 0 L 15 18 M -1 -40 L -13 -24 M -1 -14 L -17 6 M -1 12 L -15 30" stroke={color === ink ? '#4a474a' : ash} strokeWidth={1.8} fill="none" />
  </g>
);

/** 羽根が敷き詰まった紙の上。wave が通った所から裏の白が返る */
export const FeatherFloor: React.FC<{ n: number; wave: number; shake?: number; t: number; settle?: number }> = ({ n, wave, shake = 0, t, settle = 1 }) => (
  <svg style={{ position: 'absolute', left: -1100, top: -700, width: 2200, height: 1400 }} viewBox="-1100 -700 2200 1400">
    {Array.from({ length: n }, (_, i) => {
      const r = (k: number) => rand(i * 5.1 + k + 400);
      const x = (r(1) - 0.5) * 2100, y = (r(2) - 0.5) * 1240;
      const d = Math.hypot(x, y * 1.2) / 1300;
      const f = clamp((wave - d) * 5);
      const land = clamp(settle * 1.4 - r(3) * 0.4);
      if (land <= 0) return null;
      const q = Math.floor(t * 15);
      return <Feather key={i} x={x + (rand(i + q) - 0.5) * shake} y={lerp(y - 260, y, easeOut(land)) + (rand(i + q + 9) - 0.5) * shake} rot={r(4) * 360 + (rand(i + q + 3) - 0.5) * shake} sx={Math.max(0.12, Math.abs(1 - f * 2)) * 1.7} sy={1.7 * (0.8 + r(5) * 0.6)} color={f > 0.5 ? paper : ink} />;
    })}
  </svg>
);
