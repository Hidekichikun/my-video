import React, { useId } from 'react';
import { AngelPuppet } from './AngelPuppet';
import { ART, clamp, easeOut, InkMap, PALETTE, prog, rand } from './PrintStage';

// 校正者（神様）の手。
// 限定パレットを守るため、赤字ではなく「白い色鉛筆・白い修正液」で入れる。ピンクは主人公の本音だけの色にする
// （Final Chorus で本人がピンクの手書きで STET と覆すときに、色だけで立場の逆転が読める）。

type Pt = [number, number];

/** 鉛筆の線の荒れ。seed を 12fps で回すと線が生きる */
const Rough: React.FC<{ id: string; t: number; amp?: number }> = ({ id, t, amp = 5 }) => (
  <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={1 + (Math.floor(t * 8) % 3)} result="n" />
    <feDisplacementMap in="SourceGraphic" in2="n" scale={amp} xChannelSelector="R" yChannelSelector="G" />
  </filter>
);

export const Pencil: React.FC<{ t: number; at: number; out?: number; paths: { d: string; len: number }[]; width?: number; color?: string; halo?: boolean; rough?: number }> = ({ t, at, out = 1e9, paths, width = 9, color = PALETTE.paper, halo = true, rough = 5 }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (t < at - 0.017 || t >= out - 0.017) return null;
  // len は「書くのにかかる秒」。順番に書いていく
  let start = at;
  const strokes = paths.map((p) => {
    const k = clamp((t - start + 0.034) / p.len);
    start += p.len;
    return { d: p.d, k };
  });
  return (
    <svg style={{ position: 'absolute', left: -1100, top: -700, width: 2200, height: 1400, overflow: 'visible' }} viewBox="-1100 -700 2200 1400">
      <Rough id={id} t={t} amp={rough} />
      <g filter={`url(#${id})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {strokes.map(({ d, k }, i) => k > 0 && (
          <g key={i} strokeDasharray="1 1.2" strokeDashoffset={1 - k}>
            {halo && <path d={d} pathLength={1} stroke={PALETTE.ink} strokeWidth={width * 2} opacity={0.55} />}
            <path d={d} pathLength={1} stroke={color} strokeWidth={width} />
            <path d={d} pathLength={1} stroke={color} strokeWidth={width * 0.45} transform="translate(2.5 -2)" opacity={0.8} />
          </g>
        ))}
      </g>
    </svg>
  );
};

/** 囲み → 引き出し線 →「トル」 */
export const Toru: React.FC<{ t: number; at: number; out?: number; target: Pt; r: Pt; label: Pt; size?: number }> = ({ t, at, out, target: [cx, cy], r: [rx, ry], label: [lx, ly], size = 74 }) => {
  const s = size;
  const side = Math.sign(lx - cx) || 1;
  const circle = `M ${cx + rx * 0.2} ${cy - ry} C ${cx - rx * 1.3} ${cy - ry * 1.1}, ${cx - rx * 1.15} ${cy + ry * 1.15}, ${cx} ${cy + ry} C ${cx + rx * 1.35} ${cy + ry * 0.95}, ${cx + rx * 1.1} ${cy - ry * 1.2}, ${cx - rx * 0.25} ${cy - ry * 0.92}`;
  const x = lx;
  return (
    <Pencil t={t} at={at} out={out} width={12} paths={[
      { d: circle, len: 0.1 },
      { d: `M ${cx + side * rx} ${cy - ry * 0.3} Q ${(cx + side * rx + x) / 2} ${ly - 20}, ${x - side * s * 0.5} ${ly}`, len: 0.04 },
      { d: `M ${x + s * 0.12} ${ly - s * 0.62} L ${x + s * 0.1} ${ly + s * 0.62}`, len: 0.034 },
      { d: `M ${x + s * 0.14} ${ly - s * 0.16} L ${x + s * 0.6} ${ly + s * 0.12}`, len: 0.034 },
      { d: `M ${x + s * 1.12} ${ly - s * 0.46} Q ${x + s * 1.14} ${ly + s * 0.3}, ${x + s * 0.8} ${ly + s * 0.6}`, len: 0.034 },
      { d: `M ${x + s * 1.46} ${ly - s * 0.58} L ${x + s * 1.44} ${ly + s * 0.52} Q ${x + s * 1.75} ${ly + s * 0.38}, ${x + s * 2.0} ${ly - s * 0.02}`, len: 0.04 },
    ]} />
  );
};

export const Cross: React.FC<{ t: number; at: number; out?: number; x: number; y: number; w: number; h: number; width?: number; color?: string }> = ({ t, at, out, x, y, w, h, width = 20, color }) => (
  <Pencil t={t} at={at} out={out} width={width} color={color} rough={9} paths={[
    { d: `M ${x - w / 2} ${y - h / 2} Q ${x + w * 0.05} ${y - h * 0.04}, ${x + w / 2} ${y + h / 2}`, len: 0.1 },
    { d: `M ${x + w / 2} ${y - h * 0.46} Q ${x - w * 0.02} ${y + h * 0.06}, ${x - w * 0.48} ${y + h * 0.48}`, len: 0.1 },
  ]} />
);

export const Check: React.FC<{ t: number; at: number; out?: number; x: number; y: number; s: number; width?: number; color?: string }> = ({ t, at, out, x, y, s, width = 16, color }) => (
  <Pencil t={t} at={at} out={out} width={width} color={color} paths={[{ d: `M ${x - s * 0.5} ${y} L ${x - s * 0.12} ${y + s * 0.42} L ${x + s * 0.6} ${y - s * 0.55}`, len: 0.14 }]} />
);

/** 消しゴム：刷られたインクが削れて紙の地が出る。消しカスと消しゴム本体つき */
export const EraserRub: React.FC<{ t: number; at: number; dur?: number; out?: number; box: [number, number, number, number]; color?: string }> = ({ t, at, dur = 0.55, out = 1e9, box, color = PALETTE.charcoal }) => {
  if (t < at - 0.017 || t >= out - 0.017) return null;
  const k = prog(t, at - 0.03, at + dur);
  // maps/eraser.png を作ったときのジグザグと同じ道を消しゴムが走る
  const zig: Pt[] = [[60, 60], [640, 130], [80, 210], [660, 290], [70, 370], [640, 460], [90, 540], [620, 610]];
  const p = Math.min(0.999, k / 0.92) * (zig.length - 1);
  const i = Math.floor(p);
  const ex = box[0] + ((zig[i][0] + (zig[i + 1][0] - zig[i][0]) * (p - i)) / 720) * box[2];
  const ey = box[1] + ((zig[i][1] + (zig[i + 1][1] - zig[i][1]) * (p - i)) / 680) * box[3];
  return (
    <>
      <InkMap map="eraser" box={box} amount={k} color={color} fringe={0} />
      {Array.from({ length: 16 }, (_, n) => {
        const born = at + (n / 16) * dur;
        if (t < born) return null;
        const f = Math.min(0.5, t - born);
        return <div key={n} style={{ position: 'absolute', left: box[0] + rand(n) * box[2] + (rand(n + 9) - 0.5) * 160 * f, top: box[1] + (n / 16) * box[3] + 60 + 420 * f * f, width: 16 + rand(n + 3) * 20, height: 5, borderRadius: 4, background: n % 4 ? PALETTE.ash : PALETTE.pink, transform: `rotate(${rand(n + 5) * 360}deg)` }} />;
      })}
      {k < 1 && (
        <div style={{ position: 'absolute', left: ex - 45, top: ey - 70, width: 90, height: 140, transform: `rotate(${28 + (i % 2 ? 7 : -7)}deg)`, boxShadow: '10px 22px 20px rgba(0,0,0,.5)' }}>
          <div style={{ position: 'absolute', inset: 0, background: PALETTE.paper, borderRadius: 12 }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 92, background: PALETTE.ink, borderBottom: `5px solid ${PALETTE.ash}` }} />
        </div>
      )}
    </>
  );
};

/** 白い修正液。厚みの影つき */
export const FluidStroke: React.FC<{ map: 'fluid_a' | 'fluid_b'; amount: number; box: [number, number, number, number]; flip?: boolean }> = ({ map, amount, box, flip }) => (
  <>
    <InkMap map={map} box={[box[0] + 5, box[1] + 9, box[2], box[3]]} amount={amount} color={PALETTE.ink} fringe={0} opacity={0.5} flip={flip} />
    <InkMap map={map} box={box} amount={amount} color={PALETTE.paper} fringe={0} flip={flip} />
  </>
);

/** 貼り替え：同じ白い顔を刷った紙片をテープで貼る */
export const PatchPaste: React.FC<{ t: number; at: number; out?: number; x: number; y: number; w: number; h: number; rot?: number }> = ({ t, at, out = 1e9, x, y, w, h, rot = -4 }) => {
  if (t < at - 0.017 || t >= out - 0.017) return null;
  const k = easeOut(prog(t, at - 0.034, at + 0.07));
  const zoom = 2.05;
  const tape = (left: number, top: number, r: number) => <div style={{ position: 'absolute', left, top, width: 120, height: 36, background: 'rgba(196,190,176,.78)', transform: `rotate(${r}deg)`, boxShadow: '0 3px 6px rgba(0,0,0,.35)' }} />;
  return (
    <div style={{ position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${rot + (1 - k) * 9}deg) scale(${1 + (1 - k) * 0.35})`, boxShadow: `${8 + 30 * (1 - k)}px ${14 + 50 * (1 - k)}px ${22 + 30 * (1 - k)}px rgba(0,0,0,.6)` }}>
      <div style={{ position: 'absolute', inset: 0, background: PALETTE.ash, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: w / 2, top: h / 2, transform: `scale(${zoom}) translate(${-(978 - 1024) * ART}px, ${-(545 - 1024) * ART}px)` }}>
          <AngelPuppet pink={{ hide: true }} parts={{ wingL: { hide: true }, wingR: { hide: true }, halo: { hide: true } }} />
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 0, boxSizing: 'border-box', border: `7px solid ${PALETTE.paper}` }} />
      {t > at + 0.12 && tape(-50, -10, -38)}
      {t > at + 0.2 && tape(w - 70, h - 26, -34)}
    </div>
  );
};

// ---- 刷り見本の道具（枠の外） ----
export const RegTarget: React.FC<{ x: number; y: number; r?: number; color?: string; width?: number; opacity?: number }> = ({ x, y, r = 20, color = PALETTE.ash, width = 2, opacity = 1 }) => (
  <svg style={{ position: 'absolute', left: x - r * 1.6, top: y - r * 1.6, width: r * 3.2, height: r * 3.2, opacity }} viewBox="-1.6 -1.6 3.2 3.2" fill="none" stroke={color} strokeWidth={width / r}>
    <circle r={1} /><path d="M -1.6 0 H 1.6 M 0 -1.6 V 1.6" /><circle r={0.35} />
  </svg>
);

/** トンボ。half = 仕上がり枠の半分の長さ、open で外へ逃げる */
export const CropMarks: React.FC<{ halfW: number; halfH: number; k?: number; color?: string; width?: number }> = ({ halfW, halfH, k = 1, color = PALETTE.paper, width = 2.5 }) => {
  const L = 62 * k;
  const g = 14;
  const lines: string[] = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = sx * halfW, y = sy * halfH;
    for (const o of [0, 16]) {
      lines.push(`M ${x - sx * o} ${y + sy * g} v ${sy * L}`, `M ${x + sx * g} ${y - sy * o} h ${sx * L}`);
    }
  }
  return (
    <svg style={{ position: 'absolute', left: -1100, top: -700, width: 2200, height: 1400 }} viewBox="-1100 -700 2200 1400" fill="none" stroke={color} strokeWidth={width}>
      <path d={lines.join(' ')} opacity={0.8} />
    </svg>
  );
};

/** 色玉（パレットの4色だけ） */
export const ColorBar: React.FC<{ x: number; y: number; s?: number; vertical?: boolean; pinkOn?: boolean }> = ({ x, y, s = 34, vertical = true, pinkOn = false }) => (
  <div style={{ position: 'absolute', left: x, top: y, display: 'flex', flexDirection: vertical ? 'column' : 'row', gap: 5 }}>
    {[PALETTE.paper, PALETTE.ash, PALETTE.charcoal, PALETTE.ink, PALETTE.pink].map((c, i) => (
      <div key={c} style={{ boxSizing: 'border-box', width: s, height: s, background: i === 4 && !pinkOn ? 'transparent' : c, border: `2px solid ${i === 4 && !pinkOn ? PALETTE.ash : 'rgba(233,228,218,.25)'}` }} />
    ))}
  </div>
);

/** 角度の指示線。首をかしげる角度を測る */
export const AngleGuide: React.FC<{ x: number; y: number; r: number; deg: number; label?: string; color?: string }> = ({ x, y, r, deg, label, color = PALETTE.paper }) => {
  const a = ((deg - 90) * Math.PI) / 180;
  const ex = Math.cos(a) * r, ey = Math.sin(a) * r;
  const ar = r * 0.86;
  return (
    <svg style={{ position: 'absolute', left: x - r * 1.5, top: y - r * 1.5, width: r * 3, height: r * 3, overflow: 'visible' }} viewBox={`${-r * 1.5} ${-r * 1.5} ${r * 3} ${r * 3}`} fill="none" stroke={color} strokeWidth={3}>
      <path d={`M 0 ${r * 0.1} V ${-r * 1.12}`} strokeDasharray="10 8" opacity={0.7} />
      <path d={`M 0 0 L ${ex * 1.12} ${ey * 1.12}`} />
      {Math.abs(deg) > 0.5 && <path d={`M 0 ${-ar} A ${ar} ${ar} 0 0 ${deg > 0 ? 1 : 0} ${Math.cos(a) * ar} ${Math.sin(a) * ar}`} />}
      {label && <text x={ex * 1.2 + (deg >= 0 ? 14 : -14)} y={ey * 1.2 + 4} textAnchor={deg >= 0 ? 'start' : 'end'} fill={color} stroke="none" fontFamily="NM-Gothic" fontSize={34}>{label}</text>}
    </svg>
  );
};

/** 検品のルーペ */
export const Loupe: React.FC<{ x: number; y: number; r: number; k: number; color?: string }> = ({ x, y, r, k, color = PALETTE.paper }) => (
  <svg style={{ position: 'absolute', left: x - r * 1.6, top: y - r * 1.6, width: r * 3.2, height: r * 3.2, overflow: 'visible' }} viewBox={`${-r * 1.6} ${-r * 1.6} ${r * 3.2} ${r * 3.2}`} fill="none" stroke={color} strokeWidth={4}>
    <circle r={r} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - k} transform="rotate(-90)" />
    {[0, 90, 180, 270].map((d) => <path key={d} d={`M ${r * 0.9} 0 H ${r * (0.9 + 0.3 * k)}`} transform={`rotate(${d})`} />)}
  </svg>
);
