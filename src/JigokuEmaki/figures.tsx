import React from "react";

// 地獄絵巻の登場人物と道具。すべて SVG の線画で、足元の中心を原点に描く。
export const INK = "#1d1411";
export const SHU = "#b23a22"; // 朱
export const GUNJO = "#3f5f78"; // 群青
export const ROKUSHO = "#5d7a58"; // 緑青
export const GOFUN = "#e6d6b8"; // 胡粉
export const SUMI = "#38302b";

type P3 = [number, number, number];

/** 閉じた点列を Catmull-Rom でなめらかなパスにする */
export const smooth = (pts: number[][], closed = true) => {
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]];
    d += `C${c.map((v) => v.toFixed(1)).join(" ")}`;
  }
  return closed ? d + "Z" : d;
};

/** 太さの変わる骨（x, y, 半径）から手足の輪郭を作る */
export const limb = (b: P3[]) => {
  const l: number[][] = [];
  const r: number[][] = [];
  b.forEach(([x, y, w], i) => {
    const a = b[Math.max(0, i - 1)];
    const c = b[Math.min(b.length - 1, i + 1)];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    const nx = -(c[1] - a[1]) / len;
    const ny = (c[0] - a[0]) / len;
    l.push([x + nx * w, y + ny * w]);
    r.unshift([x - nx * w, y - ny * w]);
  });
  return smooth([...l, ...r]);
};

const line = { fill: "none", stroke: INK, strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const Oni: React.FC<{
  skin: string; dark: string; hair?: string; arm?: number; lean?: number; jaw?: number; look?: number; tool?: "club" | "pole";
}> = ({ skin, dark, hair = "#2a1d18", arm = 0, lean = 0, jaw = 0.5, look = 0, tool = "club" }) => {
  const body = { fill: skin, stroke: INK, strokeWidth: 5, strokeLinejoin: "round" as const };
  const foot = (x: number, s: number) => (
    <g transform={`translate(${x} -18) scale(${s} 1)`}>
      <path d="M-26 -22 C-34 4 -30 18 -10 18 L52 18 C64 16 60 0 44 -4 C26 -8 24 -18 20 -28Z" {...body} />
      <path d="M36 18 l10 -14 l6 16 M50 17 l12 -10 l2 13 M22 18 l8 -14 l6 15" fill={GOFUN} stroke={INK} strokeWidth={3} />
    </g>
  );
  return (
    <g>
      <path d={limb([[-48, -240, 52], [-104, -150, 44], [-84, -90, 34], [-84, -30, 22]])} {...body} />
      <path d={limb([[48, -240, 52], [96, -150, 46], [92, -90, 34], [84, -30, 22]])} {...body} />
      <path d="M-124 -160 q18 -18 38 -4 M112 -160 q-18 -18 -36 -4 M-104 -118 q10 22 2 48 M104 -118 q-8 22 0 48" {...line} />
      {foot(-84, -1)}
      {foot(84, 1)}
      <g transform={`rotate(${lean} 0 -230)`}>
        {/* 腰に当てた腕 */}
        <path d={limb([[-104, -432, 46], [-176, -372, 42], [-196, -318, 34], [-140, -270, 26], [-104, -262, 24]])} {...body} />
        <path d="M-196 -350 q22 14 40 -4 M-168 -404 q-10 22 4 40" {...line} />
        {/* 胴 */}
        <path d={smooth([[-122, -452], [-60, -482], [0, -474], [60, -482], [122, -452], [122, -388], [98, -320], [104, -236], [0, -212], [-104, -236], [-98, -320], [-122, -388]])} {...body} />
        <path d={smooth([[60, -470], [118, -446], [116, -388], [92, -320], [98, -240], [60, -228], [72, -320], [84, -390]])} fill={dark} opacity={0.45} />
        <path d="M-96 -404 Q-56 -364 -6 -396 M96 -404 Q56 -364 6 -396 M0 -452 L0 -396 M-66 -346 q22 14 44 4 M66 -346 q-22 14 -44 4 M-70 -316 q26 16 50 4 M70 -316 q-26 16 -50 4 M-60 -286 Q0 -248 60 -286" {...line} />
        <circle cx={-54} cy={-402} r={6} fill={dark} stroke={INK} strokeWidth={2} />
        <circle cx={54} cy={-402} r={6} fill={dark} stroke={INK} strokeWidth={2} />
        {/* 虎の皮 */}
        <path d="M-110 -262 Q0 -224 110 -262 L126 -176 L92 -190 L72 -150 L38 -178 L4 -140 L-30 -178 L-66 -150 L-90 -190 L-126 -174Z" fill="#c39238" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-92 -246 l12 34 l-14 10 M-52 -234 l4 40 M-14 -228 l-8 44 M28 -228 l10 36 M64 -236 l-6 40 M96 -248 l-8 36 l14 14" {...line} strokeWidth={8} />
        {/* 頭 */}
        <g transform={`translate(0 -540) rotate(${look})`}>
          <path d={smooth([[-84, 66], [-128, 44], [-104, 16], [-142, -20], [-104, -34], [-124, -84], [-74, -72], [-66, -118], [-22, -86], [6, -128], [32, -86], [78, -112], [78, -68], [126, -78], [104, -32], [142, -14], [104, 18], [126, 48], [84, 66]])} fill={hair} stroke={INK} strokeWidth={4} />
          <path d="M-58 -58 C-84 -84 -84 -122 -62 -152 C-52 -118 -36 -96 -20 -74Z M58 -58 C84 -84 84 -122 62 -152 C52 -118 36 -96 20 -74Z" fill="#d8c08a" stroke={INK} strokeWidth={5} />
          <path d="M-74 -92 q14 6 26 -4 M74 -92 q-14 6 -26 -4 M-74 -112 q10 4 18 -2 M74 -112 q-10 4 -18 -2" {...line} strokeWidth={3} />
          <path d="M-84 -4 C-116 -26 -118 16 -84 24Z M84 -4 C116 -26 118 16 84 24Z" {...body} />
          <path d={smooth([[-84, -10], [-66, -60], [0, -76], [66, -60], [84, -10], [80, 44], [48, 78 + jaw * 12], [0, 88 + jaw * 14], [-48, 78 + jaw * 12], [-80, 44]])} {...body} />
          <path d="M-20 -60 q20 10 40 0 M-14 -46 q14 8 28 0" {...line} strokeWidth={3} />
          <path d="M-74 -34 Q-44 -58 -10 -20 Q-44 -34 -72 -20Z M74 -34 Q44 -58 10 -20 Q44 -34 72 -20Z" fill={INK} />
          <ellipse cx={-40} cy={-8} rx={24} ry={17} fill="#ecd98f" stroke={INK} strokeWidth={5} />
          <ellipse cx={40} cy={-8} rx={24} ry={17} fill="#ecd98f" stroke={INK} strokeWidth={5} />
          <circle cx={-36 - look * 0.8} cy={-7} r={6.5} fill={INK} />
          <circle cx={36 - look * 0.8} cy={-7} r={6.5} fill={INK} />
          <path d="M-66 14 q20 14 40 2 M66 14 q-20 14 -40 2" {...line} strokeWidth={3} />
          <path d="M-12 -14 C-14 8 -36 12 -28 26 C-18 34 -8 24 0 28 C8 24 18 34 28 26 C36 12 14 8 12 -14" fill={dark} stroke={INK} strokeWidth={4} />
          <path d={`M-56 44 Q0 26 56 44 Q52 ${62 + jaw * 26} 0 ${64 + jaw * 28} Q-52 ${62 + jaw * 26} -56 44Z`} fill="#33100c" stroke={INK} strokeWidth={5} />
          <path d={`M-46 41 l7 24 l9 -28 M46 41 l-7 24 l-9 -28 M-26 ${62 + jaw * 25} l5 -20 l8 22 M26 ${62 + jaw * 25} l-5 -20 l-8 22`} fill={GOFUN} stroke={INK} strokeWidth={2.5} />
        </g>
        {/* 振り上げる腕 */}
        <g transform={`rotate(${arm} 104 -430)`}>
          {tool === "club" ? (
            <g transform="translate(232 -560) rotate(24)">
              <path d="M-11 70 L-13 -20 L-30 -210 Q0 -240 30 -210 L13 -20 L11 70Z" fill="#46403c" stroke={INK} strokeWidth={5} />
              {[-190, -155, -120, -85, -50].map((y, i) => (
                <path key={y} d={`M${-26 + i * 2} ${y} l-16 -6 l16 -9Z M${26 - i * 2} ${y} l16 -6 l-16 -9Z M-7 ${y + 8} l7 -15 l7 15Z`} fill="#8d8172" stroke={INK} strokeWidth={2.5} />
              ))}
            </g>
          ) : (
            <path d="M160 -668 L176 -676 L398 -272 L382 -264Z" fill="#6b4a2c" stroke={INK} strokeWidth={4} />
          )}
          <path d={limb([[104, -432, 48], [178, -424, 44], [216, -460, 38], [226, -520, 28], [230, -556, 26]])} {...body} />
          <path d="M150 -462 q24 12 42 -2 M206 -434 q-14 -22 -34 -18" {...line} />
          <path d="M204 -562 q26 -14 52 2 M204 -546 q26 -12 52 2 M206 -574 q24 -12 48 0" {...line} strokeWidth={5} />
        </g>
      </g>
    </g>
  );
};

/** 亡者（大人）。やせた体に白い腰布 */
export const Moja: React.FC<{ pose?: "raise" | "climb" | "kneel"; t?: number; halfBody?: boolean }> = ({ pose = "raise", t = 0, halfBody }) => {
  const s = { fill: "#cdb596", stroke: INK, strokeWidth: 3.5, strokeLinejoin: "round" as const };
  const w = Math.sin(t) * 10;
  return (
    <g>
      {!halfBody && pose !== "kneel" && (
        <>
          <path d={limb([[-14, -100, 17], [-34, -58, 11], [-26, -4, 7]])} {...s} />
          <path d={limb([[14, -100, 17], [pose === "climb" ? 46 : 28, -72, 11], [34, -8, 7]])} {...s} />
        </>
      )}
      {pose === "kneel" && <path d={smooth([[-40, -96], [30, -100], [70, -34], [84, 0], [-60, 0], [-56, -40]])} fill={GOFUN} stroke={INK} strokeWidth={4} />}
      <path d={limb([[-26, -188, 9], [-54, -224 - w, 8], [-46, -278 - w, 6]])} {...s} />
      <path d={limb([[26, -188, 9], [58, -214 + w, 8], [62, -270 + w, 6]])} {...s} />
      <path d={`M-52 ${-280 - w} l-7 -15 M-46 ${-282 - w} l0 -18 M-41 ${-280 - w} l8 -14 M56 ${-272 + w} l-6 -15 M62 ${-274 + w} l1 -18 M68 ${-272 + w} l9 -13`} {...line} />
      <path d={smooth([[-32, -196], [0, -204], [32, -196], [24, -150], [22, -96], [-22, -96], [-24, -150]])} {...s} />
      <path d="M-20 -172 q12 8 18 0 M20 -172 q-12 8 -18 0 M-18 -158 q10 8 16 0 M18 -158 q-10 8 -16 0 M-15 -144 q9 7 13 0 M15 -144 q-9 7 -13 0" {...line} strokeWidth={2.2} />
      {pose !== "kneel" && <path d="M-26 -112 L26 -112 L22 -72 L2 -58 L-22 -74Z" fill={GOFUN} stroke={INK} strokeWidth={3.5} />}
      <g transform={`translate(0 -232) rotate(${-8 + w * 0.6})`}>
        <path d="M-26 -12 C-44 10 -40 34 -50 50 M-24 -4 C-34 20 -28 36 -34 56 M26 -10 C40 10 36 30 46 46" {...line} strokeWidth={4} />
        <path d={smooth([[-27, -8], [-16, -32], [16, -32], [27, -8], [20, 20], [0, 34], [-20, 20]])} {...s} />
        <path d="M-27 -8 Q-24 -40 0 -38 Q26 -38 27 -8 Q12 -26 0 -24 Q-14 -26 -27 -8Z" fill={SUMI} stroke={INK} strokeWidth={2} />
        <path d="M-18 -8 l12 5 M18 -8 l-12 5" {...line} strokeWidth={3} />
        <circle cx={-11} cy={3} r={4.5} fill={GOFUN} stroke={INK} strokeWidth={2} />
        <circle cx={11} cy={3} r={4.5} fill={GOFUN} stroke={INK} strokeWidth={2} />
        <ellipse cx={0} cy={20} rx={7} ry={8 + Math.abs(w) * 0.2} fill="#33100c" stroke={INK} strokeWidth={2} />
      </g>
    </g>
  );
};

/** 太吉。いつも後ろ姿で、見ているだけ */
export const Takichi: React.FC<{ t?: number }> = ({ t = 0 }) => (
  <g transform={`rotate(${Math.sin(t * 9) * 0.7})`}>
    <path d={limb([[-14, -40, 9], [-15, -6, 8]])} fill="#d8b48e" stroke={INK} strokeWidth={3} />
    <path d={limb([[14, -40, 9], [15, -6, 8]])} fill="#d8b48e" stroke={INK} strokeWidth={3} />
    <path d="M-28 -122 Q0 -134 28 -122 L56 -72 L36 -62 L34 -34 L-34 -34 L-36 -62 L-56 -72Z" fill="#33506b" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M-30 -88 L30 -88 L31 -74 L-31 -74Z" fill={SHU} stroke={INK} strokeWidth={3} />
    <path d="M-10 -90 q-22 4 -14 26 M8 -90 q20 6 12 28" {...line} strokeWidth={3} />
    <path d="M-34 -152 C-38 -196 38 -196 34 -152 C34 -132 20 -124 0 -124 C-20 -124 -34 -132 -34 -152Z" fill={SUMI} stroke={INK} strokeWidth={4} />
    <path d="M0 -186 q-10 -20 4 -26 q12 6 2 26" fill={SUMI} stroke={INK} strokeWidth={3} />
  </g>
);

export const Enma: React.FC<{ t: number; rage: number }> = ({ t, rage }) => (
  <g>
    {/* 衣 */}
    <path d="M-150 -330 Q0 -380 150 -330 Q280 -270 320 -60 L330 0 L-330 0 L-320 -60 Q-280 -270 -150 -330Z" fill="#2f4a3d" stroke={INK} strokeWidth={6} />
    <path d="M-150 -330 Q-60 -250 0 -170 Q60 -250 150 -330 L112 -346 Q50 -280 0 -240 Q-50 -280 -112 -346Z" fill={SHU} stroke={INK} strokeWidth={5} />
    <path d="M-250 -230 Q-200 -130 -250 0 M250 -230 Q200 -130 250 0 M-190 -270 Q-120 -140 -150 0 M190 -270 Q120 -140 150 0" {...line} />
    {[[-215, -90], [-110, -120], [110, -120], [215, -90]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}><circle r={24} fill="none" stroke="#b08a3c" strokeWidth={4} /><path d="M-14 0 q14 -20 28 0 q-14 20 -28 0" fill="none" stroke="#b08a3c" strokeWidth={3} /></g>
    ))}
    <g transform={`translate(0 -430) scale(${1 + rage * 0.05}) rotate(${Math.sin(t * 22) * rage * 0.8})`}>
      {/* ひげ */}
      <path d={smooth([[-112, 0], [-128, 70], [-96, 120], [-78, 168], [-40, 146], [0, 204], [40, 146], [78, 168], [96, 120], [128, 70], [112, 0]])} fill={INK} />
      <path d={smooth([[-112, -30], [-94, -90], [0, -108], [94, -90], [112, -30], [104, 50], [62, 100], [0, 116], [-62, 100], [-104, 50]])} fill="#a9331f" stroke={INK} strokeWidth={6} />
      <path d="M-110 -10 C-146 -34 -144 34 -106 38Z M110 -10 C146 -34 144 34 106 38Z" fill="#a9331f" stroke={INK} strokeWidth={5} />
      <path d={smooth([[-60, 84], [-84, 118], [-40, 126], [0, 160], [40, 126], [84, 118], [60, 84], [0, 98]])} fill={INK} />
      {/* 冠 */}
      <path d="M-122 -76 L-138 -150 L-84 -128 L-70 -204 L70 -204 L84 -128 L138 -150 L122 -76 Q0 -112 -122 -76Z" fill="#2b2320" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-116 -88 Q0 -124 116 -88 M-62 -192 L62 -192 L70 -126 Q0 -140 -70 -126Z" fill="none" stroke="#c49a42" strokeWidth={6} />
      <text x={0} y={-142} textAnchor="middle" fontSize={50} fontFamily="JigokuTitle" fill="#d8ae52">王</text>
      <path d={`M-96 ${-48 - rage * 10} Q-54 -76 -10 ${-22 + rage * 4} Q-54 -44 -92 -28Z M96 ${-48 - rage * 10} Q54 -76 10 ${-22 + rage * 4} Q54 -44 92 -28Z`} fill={INK} />
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * 48} -6)`}>
          <ellipse rx={30} ry={15 + rage * 8} fill="#f0dc92" stroke={INK} strokeWidth={6} />
          <circle r={9 - rage * 2.5} fill={INK} />
          <path d={`M${s * -22} 28 Q0 40 ${s * 34} 24`} {...line} />
        </g>
      ))}
      <path d="M-14 -20 C-14 14 -42 20 -32 38 C-20 46 -8 36 0 40 C8 36 20 46 32 38 C42 20 14 14 14 -20" fill="#8d2616" stroke={INK} strokeWidth={5} />
      <path d={`M-54 62 Q0 42 54 62 Q46 ${74 + rage * 34} 0 ${76 + rage * 38} Q-46 ${74 + rage * 34} -54 62Z`} fill="#2b0c09" stroke={INK} strokeWidth={5} />
      <path d="M-40 58 L40 58 L34 68 L-34 68Z" fill={GOFUN} stroke={INK} strokeWidth={2} />
      <path d="M-8 48 Q-60 44 -92 92 Q-50 66 -8 58Z M8 48 Q60 44 92 92 Q50 66 8 58Z" fill={INK} />
    </g>
    {/* 笏 */}
    <path d="M168 -262 L196 -258 L178 -86 L150 -90Z" fill="#c8a870" stroke={INK} strokeWidth={5} />
    <path d={smooth([[132, -170], [170, -190], [206, -168], [200, -130], [160, -118], [130, -136]])} fill="#a9331f" stroke={INK} strokeWidth={5} />
    <path d="M150 -166 L204 -160 M148 -150 L202 -144" {...line} />
    {/* 机 */}
    <rect x={-360} y={-52} width={720} height={34} fill="#6e2a1c" stroke={INK} strokeWidth={6} />
    <path d="M-330 -18 L-330 62 M330 -18 L330 62" stroke={INK} strokeWidth={26} />
    <path d="M-330 -18 L-330 58 M330 -18 L330 58" stroke="#6e2a1c" strokeWidth={15} />
    <path d="M-210 -58 L-60 -66 L-50 -54 L-206 -50Z" fill={GOFUN} stroke={INK} strokeWidth={4} />
  </g>
);

/** 絵巻の炎。渦を巻く舌を重ねる */
export const Flames: React.FC<{ w: number; h: number; t: number; n?: number; seed?: number }> = ({ w, h, t, n = 9, seed = 0 }) => (
  <g>
    {[{ c: "#7c2114", k: 1 }, { c: "#c2431f", k: 0.76 }, { c: "#dd8a2e", k: 0.46 }].map(({ c, k }, layer) => (
      <g key={c}>
        {Array.from({ length: n }).map((_, i) => {
          const x = (i / (n - 1) - 0.5) * w;
          const p = i * 2.4 + seed + layer * 0.7;
          const hh = h * k * (0.72 + 0.28 * Math.sin(t * 5 + p) + 0.18 * Math.sin(i * 5.1 + seed));
          const s = Math.sin(t * 3.4 + p) * 24;
          const b = (w / n) * 0.95 * (1 - layer * 0.18);
          return (
            <path key={i} fill={c} stroke={layer === 0 ? INK : "none"} strokeWidth={4}
              d={`M${x - b} 0 C${x - b * 1.2} ${-hh * 0.35} ${x - b * 0.2 + s} ${-hh * 0.45} ${x - b * 0.3 + s} ${-hh * 0.72} C${x - b * 0.3 + s} ${-hh * 0.9} ${x + b * 0.2 + s} ${-hh * 0.95} ${x + b * 0.55 + s * 1.6} ${-hh} C${x + b * 0.2 + s} ${-hh * 0.76} ${x + b * 0.7 + s} ${-hh * 0.6} ${x + b * 0.8} ${-hh * 0.4} C${x + b * 1.1} ${-hh * 0.2} ${x + b} 0 ${x + b} 0Z`} />
          );
        })}
      </g>
    ))}
  </g>
);

/** 横にたなびく、すやり霞ふうの黒煙 */
export const Smoke: React.FC<{ x: number; y: number; w: number; t: number; color?: string; o?: number }> = ({ x, y, w, t, color = "#2a211d", o = 0.8 }) => (
  <g transform={`translate(${x + Math.sin(t * 0.4 + y) * 26} ${y})`} opacity={o}>
    {[[0, 0, 1], [w * 0.16, 34, 0.72], [-w * 0.1, 66, 0.6]].map(([dx, dy, k], i) => (
      <rect key={i} x={dx} y={dy} width={w * k} height={42} rx={21} fill={color} />
    ))}
  </g>
);
