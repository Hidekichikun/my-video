import React from 'react';
import { AbsoluteFill, Img } from 'remotion';
import { AngelPuppet } from './AngelPuppet';
import { Print } from './LyricPrint';
import { asset, clamp, easeIn, easeInOut, easeOut, InkMap, lerp, overshoot, PALETTE, PrintFrame, PrintStage, prog, rand, stepped } from './PrintStage';
import { Bust, Gilded, PriceTag, TypeBlock } from './Props';
import { BURST, Slam } from './Proto';
import { beat, punch } from './timeline';
import type { Cut, CutProps } from './types';

// Post-Chorus（1:18.7〜1:28.1）と Verse 2（1:28.1〜1:53.7）

const { ink, paper, pink, charcoal, ash } = PALETTE;
const Fill: React.FC<{ bg: string; opacity?: number }> = ({ bg, opacity }) => <div style={{ position: 'absolute', left: -1500, top: -900, width: 3000, height: 1800, background: bg, opacity }} />;

// ---------------------------------------------------------------- Post-Chorus：活版
const ROWS = ['GOD MADE', 'A TYPO'];
const CELL = 232, ROWH = 512, TYPE = 520;
const slot = (row: number, i: number): [number, number] => [(i - (ROWS[row].length - 1) / 2) * CELL, (row - 0.5) * ROWH];
/** 逆さに植わった1字（TYPO の P） */
const HOT = 4;
type Four = readonly [number, number, number, number];

export const Setting: React.FC<{ t: number; at: Four; print?: boolean; wrong?: number }> = ({ t, at, print, wrong = 0 }) => (
  <>
    {ROWS.map((r, row) => [...r].map((ch, i) => {
      if (ch === ' ') return null;
      const time = row === 0 ? (i < 3 ? at[0] : at[1]) : i === 0 ? at[2] : at[3];
      const [x, y] = slot(row, i);
      const n = row * 8 + i;
      const hot = row === 1 && i === HOT;
      const turned = hot || rand(n * 3.7 + 2) < wrong;
      const lean = turned && !hot ? (rand(n) - 0.5) * 26 : 0;
      return (
        <div key={n} style={{ transformOrigin: `${x}px ${y}px`, transform: `rotate(${lean}deg)` }}>
          <TypeBlock t={t} at={time} x={x} y={y} w={CELL} h={ROWH} size={TYPE} ch={ch} flip={turned} hot={hot || (turned && rand(n + 40) < 0.6)} print={print} />
        </div>
      );
    }))}
  </>
);
const L1: Four = [79.0, 79.31, 79.62, 79.95], L2: Four = [81.52, 81.83, 82.14, 82.46], L3: Four = [84.05, 84.36, 84.69, 84.98];

const Letterpress: React.FC<CutProps> = ({ t }) => {
  if (t < 78.97) return <Slam t={t} />;
  const p = punch(t, [...L1, 80.29, 80.78], 0.1);
  return (
    <PrintStage t={t} cam={{ zoom: 0.94 + p * 0.03 + (t - 79) * 0.012, rot: -p * 0.6 }} deskColor={ink}>
      <Fill bg="#1a1819" />
      {[-1, 0, 1].map((r) => <div key={r} style={{ position: 'absolute', left: -1200, top: r * ROWH - 9, width: 2400, height: 18, background: ash, opacity: 0.5 }} />)}
      <Setting t={t} at={L1} />
    </PrintStage>
  );
};

const Pressed: React.FC<CutProps> = ({ t }) => {
  const p = punch(t, [81.25, ...L2, 82.67, 82.82, 83.32], 0.1);
  const rise = overshoot(clamp((stepped(t, 83.1, 15) - 83.1 + 0.067) / 0.35), 1.2);
  return (
    <PrintStage t={t} cam={{ zoom: 0.94 + p * 0.03 + (t - 81.2) * 0.01, rot: p * 0.5 }} deskColor={paper} grain={0.42}>
      <Fill bg={paper} />
      <Setting t={t} at={L2} print />
      {t >= 83.08 && (
        <div style={{ transform: `translateY(${(1 - rise) * 900}px)` }}>
          <AngelPuppet full wings={0.4 + p * 0.2} pink={{ x: 60, rot: 1.5 }} pinkK={[p * 12, 0]} behind={<InkMap map="ink_burst" box={BURST} amount={0.05} />} />
          <Print t={t} at={83.1} x={10} y={210} size={150} kind="hand" stamp={0} boil rot={-4}>{t < 83.3 ? 'And' : t < 83.61 ? 'And here' : 'And here\nI am'}</Print>
        </div>
      )}
    </PrintStage>
  );
};

const Broken: React.FC<CutProps> = ({ t }) => {
  // 打点のたびに誤植が増え、最後はそのまま額に入って作品になる
  const hits = [84.69, 85.2, 85.34, 85.83, 85.98, 86.24];
  const n = hits.filter((h) => t >= h - 0.017).length;
  const p = punch(t, [...L3, ...hits], 0.09);
  const steps = [86.24, 86.75, 87.17, 87.49];
  let z = 1;
  steps.forEach((s, i) => { z = lerp(z, [0.84, 0.74, 0.65, 0.58][i], easeOut(prog(t, s - 0.03, s + 0.16))); });
  const framed = t >= 86.2;
  if (t >= 87.785) return <AbsoluteFill style={{ background: '#000' }} />;
  return (
    <PrintStage t={t} cam={{ zoom: 1, rot: framed ? 0 : p * 0.6 }} deskColor="#201f20">
      <div style={{ transform: `translateY(${framed ? (1 - z) * -190 : 0}px) scale(${framed ? z : 0.94 + p * 0.03})` }}>
        {framed ? <Gilded w={1920} h={1060} bg="#1a1819"><Setting t={t} at={L3} wrong={0.75} /></Gilded> : <><Fill bg="#1a1819" /><Setting t={t} at={L3} wrong={n * 0.13} /></>}
      </div>
      <Print t={t} at={86.24} x={0} y={424} size={128} kind="hand" stamp={0} boil rot={-2}>{t < 86.75 ? 'I' : t < 87.17 ? 'I made' : t < 87.49 ? 'I made it' : 'I made it art'}</Print>
    </PrintStage>
  );
};

// ---------------------------------------------------------------- Verse 2：値札のついた世界
const Wall: React.FC = () => (
  <>
    <div style={{ position: 'absolute', left: -1300, top: -800, width: 2600, height: 1340, background: 'repeating-linear-gradient(90deg, #333231 0 78px, #2d2c2b 78px 156px)' }} />
    <div style={{ position: 'absolute', left: -1300, top: 452, width: 2600, height: 400, background: '#1d1b1c', borderTop: `9px solid ${ash}` }} />
  </>
);

const Priced: React.FC<CutProps> = ({ t }) => {
  const swing = (at: number, a: number) => (t < at ? 0 : a * Math.exp(-(t - at) / 1.3) * Math.sin((t - at) * 5.6));
  const drop = overshoot(prog(t, 88.75, 89.0), 1.5);
  const p = punch(t, [88.12, 88.79, 90.4], 0.12);
  const [hx, hy] = [-24, -330];
  return (
    <PrintStage t={t} cam={{ zoom: 1.02 + (t - 88.1) * 0.012 + p * 0.02 }}>
      <Wall />
      <div style={{ transform: `translate(0px, 40px) rotate(${swing(88.12, 0.9)}deg)` }}>
        <Gilded w={620} h={620}>
          <div style={{ transform: 'scale(.62) translateY(16px)' }}>
            <PrintFrame open={0}><AngelPuppet pink={{ x: 40 }} parts={{ halo: { hide: true } }} /></PrintFrame>
          </div>
        </Gilded>
        {/* 光輪は額から飛び出して売り物になっている */}
        <svg style={{ position: 'absolute', left: hx, top: hy, width: 1, height: 1, overflow: 'visible' }}>
          <g transform="rotate(-12)"><ellipse rx={176} ry={46} fill="none" stroke={ink} strokeWidth={26} opacity={0.6} cy={8} /><ellipse rx={176} ry={46} fill="none" stroke={paper} strokeWidth={16} /></g>
        </svg>
        {t >= 88.72 && <PriceTag x={hx + 168} y={hy - 28 - (1 - drop) * 300} rot={swing(88.79, 26) + swing(90.4, 14) - 3} scale={0.98} />}
      </div>
      <Print t={t} at={88.15} x={770} y={-90} size={104} kind="mincho" vertical stamp={0.05}>天使の輪っかに</Print>
      <Print t={t} at={89.7} x={-770} y={0} size={104} kind="mincho" vertical stamp={0.05}>値札がついて</Print>
    </PrintStage>
  );
};

/** いいねの数だけ光る検品ランプ（光輪が電球の輪になっている） */
const Likes: React.FC<CutProps> = ({ t }) => {
  const k = prog(t, 91.1, 93.3);
  const count = Math.floor(3 * Math.pow(33333, easeInOut(prog(t, 91.2, 93.0))));
  const lit = Math.floor(k * 34);
  const p = punch(t, [91.34, 92.28], 0.14);
  const glow = 0.15 + k * 0.85;
  return (
    <PrintStage t={t} cam={{ zoom: 1 + k * 0.05 + p * 0.02 }} deskColor={ink}>
      <Fill bg={ink} />
      <div style={{ position: 'absolute', left: -900, top: -760, width: 1800, height: 1700, background: `radial-gradient(ellipse 46% 52% at 50% 36%, rgba(233,228,218,${0.36 * glow}), transparent 100%)` }} />
      <Bust x={0} y={250} h={880} filter={`brightness(${0.32 + glow * 0.8})`} />
      <svg style={{ position: 'absolute', left: 0, top: -330, width: 1, height: 1, overflow: 'visible' }}>
        <g transform="rotate(-8)">
          <ellipse rx={330} ry={92} fill="none" stroke={charcoal} strokeWidth={30} />
          {Array.from({ length: 34 }, (_, i) => {
            const a = (i / 34) * Math.PI * 2 - Math.PI / 2;
            const on = i < lit && rand(Math.floor(t * 12) + i) >= 0.06;
            return <g key={i} transform={`translate(${Math.cos(a) * 330} ${Math.sin(a) * 92})`}>{on && <circle r={27} fill={paper} opacity={0.22} />}<circle r={12.5} fill={on ? paper : '#2c2a2b'} stroke={ash} strokeWidth={3} /></g>;
          })}
        </g>
      </svg>
      {Array.from({ length: 26 }, (_, i) => {
        const age = t - (91.2 + 1.9 * Math.sqrt(i / 26));
        if (age < 0) return null;
        return (
          <svg key={i} style={{ position: 'absolute', left: (i % 2 ? 1 : -1) * (330 + rand(i) * 230) + Math.sin(age * 5 + i) * 14, top: 430 - age * (330 + rand(i + 5) * 190), width: 1, height: 1, overflow: 'visible' }}>
            <path d="M 0 22 C -34 -4, -24 -30, -8 -26 Q 0 -24, 0 -14 Q 0 -24, 8 -26 C 24 -30, 34 -4, 0 22 Z" transform={`scale(${0.8 + rand(i + 9) * 0.9})`} fill="none" stroke={paper} strokeWidth={4} />
          </svg>
        );
      })}
      <div style={{ position: 'absolute', left: -330, top: 316, width: 660, height: 144, background: ink, border: `6px solid ${paper}`, boxSizing: 'border-box' }} />
      <svg style={{ position: 'absolute', left: -240, top: 390, width: 1, height: 1, overflow: 'visible' }}><path d="M 0 22 C -34 -4, -24 -30, -8 -26 Q 0 -24, 0 -14 Q 0 -24, 8 -26 C 24 -30, 34 -4, 0 22 Z" transform="scale(1.9)" fill={paper} /></svg>
      <Print t={t} at={91.1} x={50} y={390} size={118} stamp={0} tracking={0.02}>{count.toLocaleString('en-US')}</Print>
      <Print t={t} at={91.12} x={760} y={-70} size={108} kind="mincho" vertical stamp={0.05}>いいねの数だけ</Print>
      <Print t={t} at={92.6} x={-760} y={60} size={108} kind="mincho" vertical stamp={0.05}>光るらしい</Print>
    </PrintStage>
  );
};

/** 善人ごっこの順番待ち */
const Queue: React.FC<CutProps> = ({ t }) => {
  const steps = [beat(55), beat(56), beat(57), beat(58), beat(59)];
  let shift = 0;
  steps.forEach((b) => { shift += easeInOut(prog(t, b - 0.04, b + 0.16)); });
  const p = punch(t, steps, 0.1);
  return (
    <PrintStage t={t} cam={{ zoom: 1 + p * 0.012 }}>
      <Wall />
      {Array.from({ length: 13 }, (_, i) => {
        const x = -940 + (i - shift) * 310;
        if (x < -1250 || x > 1250) return null;
        const hop = i % 2 ? p * 10 : -p * 6;
        return (
          <React.Fragment key={i}>
            <Bust x={x} y={130 + hop} h={640} />
            <svg style={{ position: 'absolute', left: x, top: 200 + hop, width: 1, height: 1, overflow: 'visible' }}>
              <g transform={`rotate(${(i % 3) * 3 - 3})`}>
                <rect x={-66} y={-46} width={132} height={104} fill={paper} stroke={ink} strokeWidth={4} />
                <text y={-14} textAnchor="middle" fontFamily="NM-Gothic" fontSize={28} fill={ink} letterSpacing={2}>SAINT</text>
                <text y={44} textAnchor="middle" fontFamily="NM-Gothic" fontSize={52} fill={ink}>{String(41 + i).padStart(3, '0')}</text>
              </g>
            </svg>
          </React.Fragment>
        );
      })}
      <div style={{ position: 'absolute', left: -1200, top: 440, width: 2400, height: 260, background: ink, borderTop: `10px solid ${paper}` }}>
        {Array.from({ length: 30 }, (_, i) => <div key={i} style={{ position: 'absolute', left: i * 90 - ((shift * 310) % 90), top: 18, width: 46, height: 14, background: charcoal, transform: 'skewX(-30deg)' }} />)}
      </div>
      <div style={{ position: 'absolute', left: -1200, top: -470, width: 2400, height: 168, background: ink }} />
      <Print t={t} at={93.4} x={-40} y={-386} size={122} kind="mincho" align="right" stamp={0.05}>善人ごっこは</Print>
      <Print t={t} at={94.72} x={60} y={-386} size={122} kind="mincho" align="left" stamp={0.05}>順番待ちで</Print>
    </PrintStage>
  );
};

/** 誰も座らない悪人役の椅子 */
const Chair: React.FC<CutProps> = ({ t }) => {
  const still = Math.min(t, 97.64);
  const drip = easeOut(prog(t, 97.7, 98.55));
  return (
    <PrintStage t={still} cam={{ zoom: 1.0 + (still - 95.9) * 0.02 }} deskColor={ink}>
      <Fill bg="#121011" />
      <svg style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080 }} viewBox="-960 -540 1920 1080">
        <defs><linearGradient id="nmspot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={paper} stopOpacity={0.4} /><stop offset="1" stopColor={paper} stopOpacity={0.09} /></linearGradient></defs>
        <path d="M -60 -560 H 60 L 420 380 H -420 Z" fill="url(#nmspot)" />
        <ellipse cx={0} cy={380} rx={420} ry={84} fill="#8d8a82" />
        <ellipse cx={6} cy={392} rx={200} ry={34} fill={ink} opacity={0.6} />
        <g fill={ink} stroke={paper} strokeWidth={6} strokeLinejoin="round">
          <path d="M -118 120 L -140 396 H -116 L -92 120 Z M 118 120 L 140 396 H 116 L 92 120 Z M -84 120 L -92 344 H -72 L -62 120 Z M 84 120 L 92 344 H 72 L 62 120 Z" />
          <path d="M -112 96 L -124 -176 C -128 -214, -60 -206, 0 -238 C 60 -206, 128 -214, 124 -176 L 112 96 Z" />
          <path d="M -86 80 L -96 -150 C -60 -160, -30 -176, 0 -188 C 30 -176, 60 -160, 96 -150 L 86 80 Z" fill="#2c2a2b" strokeWidth={3} />
          <path d="M -150 96 H 150 L 136 146 H -136 Z" />
        </g>
        <g transform="translate(0 -60) rotate(-4)">
          <path d="M -70 -84 L 0 -150 L 70 -84" fill="none" stroke={paper} strokeWidth={3} />
          <rect x={-104} y={-84} width={208} height={132} fill={paper} />
          <text y={-32} textAnchor="middle" fontFamily="NM-Gothic" fontSize={32} fill={ink} letterSpacing={3}>VILLAIN</text>
          <text x={2} y={28} textAnchor="middle" fontFamily="NM-Gothic" fontSize={50} fill={ink} letterSpacing={4}>VACANT</text>
        </g>
      </svg>
      {/* 座るのは誰か、もう染みが答えている */}
      <InkMap map="ink_drop" box={[-150, 0, 300, 230]} amount={drip * 0.3} />
      <Print t={t} at={95.92} x={640} y={-90} size={118} kind="mincho" vertical stamp={0.05}>悪人役だけ</Print>
      <Print t={t} at={97.28} x={-640} y={60} size={118} kind="mincho" vertical stamp={0.05}>空いている</Print>
    </PrintStage>
  );
};

/** 観光ポスターのような「素敵な世界」 */
const Lovely: React.FC<CutProps> = ({ t }) => {
  const s = stepped(t, 98.6, 12);
  const p = punch(t, [98.6, 98.9, 100.07, 100.5, 101.11], 0.12);
  return (
    <PrintStage t={t} cam={{ zoom: 1 + p * 0.03 }} deskColor={charcoal}>
      <div style={{ position: 'absolute', left: -1400, top: -1400, width: 2800, height: 2800, background: `repeating-conic-gradient(from ${s * 14}deg at 50% 50%, ${paper} 0deg 9deg, #b9b4a8 9deg 18deg)` }} />
      <div style={{ position: 'absolute', left: -430, top: -470, width: 860, height: 860, borderRadius: 430, background: '#5c5c57', border: `16px solid ${ink}`, boxSizing: 'border-box', overflow: 'hidden' }}>
        <Bust x={420} y={590} h={900} rot={Math.sin(s * 3) * 1.6} />
      </div>
      <svg style={{ position: 'absolute', left: 0, top: -390, width: 1, height: 1, overflow: 'visible' }}><ellipse rx={150} ry={36} fill="none" stroke={ink} strokeWidth={26} transform="rotate(-8)" /><ellipse rx={150} ry={36} fill="none" stroke={paper} strokeWidth={14} transform="rotate(-8)" /></svg>
      <Print t={t} at={98.7} x={-690} y={-90} size={160} kind="mincho" vertical color={ink} stamp={0.08} rot={-4}>あらまあ</Print>
      <div style={{ position: 'absolute', left: -1300, top: 292, width: 2600, height: 210, background: ink, transform: 'rotate(-2deg)' }} />
      <Print t={t} at={99.51} x={60} y={394} size={128} kind="mincho" align="right" stamp={0.05} rot={-2}>なんて素敵な</Print>
      <Print t={t} at={100.66} x={140} y={384} size={180} kind="mincho" align="left" stamp={0.1} rot={-2} tracking={0.2}>世界</Print>
    </PrintStage>
  );
};

/** みんな違って → みんな同じ */
const Same: React.FC<CutProps> = ({ t }) => {
  const same = t >= 102.67 - 0.017;
  const p = punch(t, same ? [102.71, 103.0] : [101.41, 101.76, 102.04, 102.36], 0.1);
  const W = 320, H = 360;
  return (
    <PrintStage t={t} cam={{ zoom: 1 + p * 0.02 }} deskColor={ink}>
      {Array.from({ length: 21 }, (_, i) => {
        const x = ((i % 7) - 3) * W, y = (Math.floor(i / 7) - 1) * H;
        const v = (k: number) => rand(i * 3.3 + k);
        const bg = same ? '#5c5c57' : ['#5c5c57', '#d9d4c9', ink, '#8d8a82'][Math.floor(v(1) * 4)];
        return (
          <div key={i} style={{ position: 'absolute', left: x - W / 2 + 5, top: y - H / 2 + 5, width: W - 10, height: H - 10, overflow: 'hidden', background: bg }}>
            <Bust x={same ? W / 2 + 8 : W / 2 + (v(2) - 0.5) * 90} y={same ? 236 : 226 + (v(3) - 0.5) * 90} h={same ? 430 : 360 + v(4) * 240} rot={same ? 0 : (v(5) - 0.5) * 60} flip={!same && v(6) > 0.5} filter={same ? undefined : ['none', 'contrast(1.5)', 'grayscale(1) invert(1) sepia(.12)', 'brightness(.7)'][Math.floor(v(7) * 4)]} />
            <div style={{ position: 'absolute', left: 10, top: 8, padding: '0 10px', background: paper, fontFamily: 'NM-Gothic', fontSize: 30, lineHeight: '42px', color: ink }}>{same ? 'No.01' : `No.${String(i + 1).padStart(2, '0')}`}</div>
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: -1200, top: -112, width: 2400, height: 224, background: ink }} />
      <Print t={t} at={101.41} out={102.67} x={0} y={-6} size={176} kind="mincho" stamp={0.06} tracking={0.2}>みんな違って</Print>
      <Print t={t} at={102.67} x={0} y={-6} size={176} kind="mincho" stamp={0.06} tracking={0.2}>みんな同じ</Print>
    </PrintStage>
  );
};

/** 巨大な FREE の広告。引くと、その縦棒が檻だった */
const Free: React.FC<CutProps> = ({ t }) => {
  const back = easeInOut(prog(t, 104.35, 105.1));
  const p = punch(t, [103.53, 103.96, 104.5, 105.12], 0.12);
  const bars = [-780, -585, -390, -195, 0, 195, 390, 585, 780];
  const z = lerp(1.5, 0.86, back) + p * 0.02;
  return (
    <PrintStage t={t} cam={{ zoom: z }} deskColor={ink}>
      <Fill bg={t < 104.35 ? charcoal : '#171516'} />
      <div style={{ position: 'absolute', left: -700, top: -640, width: 1400, height: 1400, background: 'radial-gradient(ellipse 50% 50% at 50% 45%, rgba(233,228,218,.34), transparent)', opacity: back }} />
      <Bust x={0} y={200} h={900} />
      {/* 檻：FREE の縦棒の続きが上下に伸びる */}
      {bars.map((x, i) => {
        const at = 104.5 + Math.abs(i - 4) * 0.09;
        const k = easeOut(prog(t, at, at + 0.18));
        return k > 0 && <div key={i} style={{ position: 'absolute', left: x - 27, top: -720, width: 54, height: 1440 * k, background: `linear-gradient(90deg, ${ash}, ${paper} 30%, ${paper} 62%, ${ash})`, boxShadow: '16px 0 20px rgba(0,0,0,.45)' }} />;
      })}
      {t >= 105.0 && [-600, 600].map((y) => <div key={y} style={{ position: 'absolute', left: -1200, top: y - 34, width: 2400, height: 68, background: `linear-gradient(180deg, ${paper}, ${ash})` }} />)}
      <Print t={t} at={103.5} x={0} y={-20} size={860} stamp={0.08} tracking={0.035} outline={t >= 105.1} wear={t < 105.1} ghosts={t < 105.1 ? [[14, 16, ink]] : []}>FREE</Print>
      <div style={{ position: 'absolute', left: 0, top: 0, transform: `scale(${1 / z})` }}>
        <div style={{ position: 'absolute', left: -1000, top: 366, width: 2000, height: 176, background: ink }} />
        <Print t={t} at={103.62} x={60} y={448} size={112} kind="mincho" align="right" stamp={0.05}>自由に生きろと</Print>
        <Print t={t} at={104.9} x={130} y={448} size={112} kind="mincho" align="left" stamp={0.05}>言いながら</Print>
      </div>
    </PrintStage>
  );
};

/** 人型の抜け（ピンクの版の形） */
export const VoidShape: React.FC<{ x: number; y: number; h: number; filter?: string; opacity?: number }> = ({ x, y, h, filter, opacity }) => (
  <Img src={asset('plates/void.png')} style={{ position: 'absolute', left: x - h * 0.249, top: y - h / 2, width: h * 0.498, height: h, maxWidth: 'none', filter, opacity }} />
);
const PINK_LINE = [[5, 0], [-5, 0], [0, 5], [0, -5]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${pink})`).join(' ');

/** 自由の形＝ピンクの人型の抜き型。同じ形を次々に打ち抜く */
const DieCut: React.FC<CutProps> = ({ t }) => {
  const hits = [beat(76), beat(77), beat(78), beat(79)];
  const n = hits.filter((h) => t >= h - 0.017).length;
  let shift = 0;
  hits.forEach((h) => { shift += easeInOut(prog(t, h + 0.22, h + 0.5)); });
  const p = punch(t, hits, 0.1);
  const next = hits.find((h) => t < h - 0.017) ?? 999;
  const last = hits[Math.max(0, n - 1)];
  const lift = Math.min(clamp((next - t) / 0.12), n ? clamp((t - last - 0.05) / 0.12) : 1);
  const G = 470;
  return (
    <PrintStage t={t} cam={{ zoom: 1 + p * 0.02 }} deskColor={ink}>
      <Fill bg={ink} />
      <div style={{ position: 'absolute', left: -1200, top: -440, width: 2400, height: 800, background: '#d4cec1', borderTop: `6px solid ${ash}`, borderBottom: `6px solid ${ash}` }} />
      {Array.from({ length: 8 }, (_, i) => (i - 3 < n ? <VoidShape key={i} x={(i - 3 - shift) * G} y={-30} h={690} filter="brightness(.09)" /> : null))}
      <div style={{ transform: `translate(${lift * 24}px, ${-lift * 60}px) scale(${1 + lift * 0.09})` }}>
        <div style={{ position: 'absolute', left: -232, top: -410, width: 464, height: 760, background: 'rgba(38,35,38,.95)', boxShadow: `${20 + lift * 50}px ${26 + lift * 80}px ${22 + lift * 30}px rgba(0,0,0,.55)`, border: `6px solid ${ash}`, boxSizing: 'border-box' }} />
        {[[-196, -374], [196, -374], [-196, 314], [196, 314]].map(([x, y]) => <div key={`${x}${y}`} style={{ position: 'absolute', left: x - 14, top: y - 14, width: 28, height: 28, borderRadius: 14, background: ash }} />)}
        <VoidShape x={0} y={-30} h={690} filter={`brightness(0) ${PINK_LINE}`} />
      </div>
      <Print t={t} at={105.98} x={-60} y={446} size={118} kind="mincho" align="right" stamp={0.05}>自由の形まで</Print>
      <Print t={t} at={107.41} x={60} y={446} size={118} kind="mincho" align="left" stamp={0.05}>決めている</Print>
    </PrintStage>
  );
};

/** 書き割りの「ワンダフル」。低域が抜けた余白で、ぱたりと倒れて裏が見える */
const Scenery: React.FC<CutProps> = ({ t }) => {
  const fic = t >= 112.75;
  const fall = easeIn(prog(t, 112.4, 112.77));
  return (
    <PrintStage t={stepped(t, 108.99, 6)} cam={{ zoom: 1 }} deskColor={ink}>
      <Fill bg="#141213" />
      {/* 裏側：人の形だけが、抜かれたまま立っている */}
      <div style={{ position: 'absolute', left: -700, top: -700, width: 1400, height: 1400, background: 'radial-gradient(ellipse 40% 46% at 50% 46%, rgba(233,228,218,.34), transparent)' }} />
      <svg style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 1080 }} viewBox="-960 -540 1920 1080" stroke={charcoal} strokeWidth={22} fill="none"><path d="M -640 -560 L -820 420 M -640 -560 L -480 420 M 640 -560 L 820 420 M 640 -560 L 480 420 M -720 0 H -556 M 720 0 H 556" /><path d="M -960 420 H 960" stroke={ash} strokeWidth={6} /></svg>
      <VoidShape x={-6} y={120} h={600} filter="brightness(0)" />
      <InkMap map="ink_drop" box={[-230, 250, 460, 330]} amount={fic ? 0.12 + easeOut(prog(t, 112.8, 114)) * 0.18 : 0} />
      <Print t={t} at={112.77} x={0} y={-350} size={230} stamp={0.03}>FICTIONAL.</Print>
      {fall < 1 && (
        <div style={{ position: 'absolute', left: -960, top: -540, width: 1920, height: 960, perspective: 1500, perspectiveOrigin: '50% 40%' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 960, transformOrigin: '50% 100%', transform: `rotateX(${-fall * 89}deg)`, background: '#d4cec1', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: -400, top: -500, width: 2720, height: 2720, background: 'repeating-conic-gradient(from 4deg at 50% 50%, #d4cec1 0deg 9deg, #c3bdb0 9deg 18deg)' }} />
            {/* 同じ形の紙人形 */}
            <div style={{ position: 'absolute', left: 960, top: 640 }}>{Array.from({ length: 7 }, (_, i) => <VoidShape key={i} x={(i - 3) * 290} y={40} h={560} filter="brightness(.1)" />)}</div>
            <div style={{ position: 'absolute', left: 960, top: 210 }}>
              <Print t={t} at={108.99} out={111.52} x={0} y={-90} size={110} color={ink} stamp={0} tracking={0.04}>{t < 109.6 ? 'OH,' : 'OH, HOW'}</Print>
              <Print t={t} at={110.25} out={111.52} x={0} y={64} size={220} color={ink} stamp={0.02}>WONDERFUL.</Print>
              <Print t={t} at={111.52} x={0} y={-90} size={110} color={ink} stamp={0} tracking={0.04}>{t < 112.14 ? 'OH,' : 'OH, HOW'}</Print>
            </div>
          </div>
        </div>
      )}
      {t > 113.72 && <Fill bg={ink} opacity={0.85} />}
    </PrintStage>
  );
};

export const VERSE2_CUTS: Cut[] = [
  { from: 78.68, name: '活版', view: Letterpress },
  { from: 81.2, name: '刷り上がり', view: Pressed },
  { from: 84.02, name: '誤植が増えて額縁へ', view: Broken },
  { from: 88.1, name: '値札', view: Priced },
  { from: 91.08, name: 'いいねの検品灯', view: Likes },
  { from: 93.36, name: '善人の行列', view: Queue },
  { from: 95.86, name: '悪人役の椅子', view: Chair },
  { from: 98.58, name: '素敵な世界', view: Lovely },
  { from: 101.38, name: 'みんな同じ', view: Same },
  { from: 103.48, name: 'FREEの檻', view: Free },
  { from: 105.95, name: '自由の抜き型', view: DieCut },
  { from: 108.97, name: '書き割り', view: Scenery },
];
