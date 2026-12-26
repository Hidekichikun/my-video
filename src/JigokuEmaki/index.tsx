import React from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, Easing, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Enma, Flames, GOFUN, GUNJO, INK, Moja, Oni, ROKUSHO, SHU, Smoke, Takichi, smooth } from "./figures";

if (typeof document !== "undefined") {
  const handle = delayRender("地獄絵巻のフォント");
  Promise.all(
    [["JigokuTitle", "GenkaiMincho.ttf"], ["JigokuText", "ShipporiMincho-SemiBold.ttf"]].map(async ([name, file]) => {
      document.fonts.add(await new FontFace(name, `url(${staticFile(`fonts/${file}`)})`).load());
    }),
  ).finally(() => continueRender(handle));
}

// 絵巻は右から左へ読むので、場面 i は左へ i 画面ぶんずれた所に置く。
const W = 1920;
const TITLE = 210;
const SCENE = 390;
const MOVE = 90;
export const JIGOKU_EMAKI_DURATION = TITLE + SCENE * 4 + 90;

const TOP = 96;
const BOTTOM = 984;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 紙の質感。重いので scripts/render_jigoku.cjs paper で public/jigoku/paper.png に焼いて使う */
export const PAPER_H = BOTTOM - TOP;
export const PaperTexture: React.FC = () => (
  <svg width={W} height={PAPER_H}>
    <defs>
              <filter id="fiber" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.4" numOctaves={3} seed={3} /><feColorMatrix type="matrix" values="0 0 0 0 .42  0 0 0 0 .3  0 0 0 0 .16  .9 0 0 0 -.25" /></filter>
              <filter id="stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.0035 0.005" numOctaves={5} seed={9} /><feColorMatrix type="matrix" values="0 0 0 0 .35  0 0 0 0 .2  0 0 0 0 .08  2.6 0 0 0 -1.05" /></filter>
            </defs>
    <rect width={W} height={PAPER_H} filter="url(#fiber)" />
    <rect width={W} height={PAPER_H} filter="url(#stain)" />
    {[0.24, 0.71].map((x) => <path key={x} d={`M${x * W} 0 l6 300 l-9 260 l5 340`} stroke="#5a3a1c" strokeWidth={2.5} opacity={0.5} fill="none" />)}
  </svg>
);

/** 縦書きの詞書。墨がしみるように一文字ずつ出る */
const Kotoba: React.FC<{ hour: string; lines: string[]; f: number }> = ({ hour, lines, f }) => {
  let n = 0;
  return (
    <div style={{ position: "absolute", right: 90, top: 170, height: 760, writingMode: "vertical-rl", fontFamily: "JigokuText", color: INK, fontSize: 45, lineHeight: 1.75, letterSpacing: "0.06em" }}>
      <div style={{ fontFamily: "JigokuTitle", fontSize: 62, color: "#8e2a18", opacity: interpolate(f, [0, 25], [0, 1], clamp) }}>{hour}</div>
      {lines.map((l, i) => {
        n += 9;
        return (
          <div key={i}>
            {[...l].map((c, j) => {
              const at = 12 + n++ * 3.1;
              const p = interpolate(f, [at, at + 14], [0, 1], clamp);
              return <span key={j} style={{ opacity: p, filter: p < 1 ? `blur(${(1 - p) * 7}px)` : undefined }}>{c}</span>;
            })}
          </div>
        );
      })}
    </div>
  );
};

const Ground: React.FC<{ y?: number; c?: string }> = ({ y = 850, c = "#7d6239" }) => (
  <>
    <path d={`M-60 ${y} Q300 ${y - 26} 700 ${y + 6} T1420 ${y - 8} L1420 ${BOTTOM} L-60 ${BOTTOM}Z`} fill={c} opacity={0.55} mask="url(#fadeR)" />
    <path d={`M-60 ${y} Q300 ${y - 26} 700 ${y + 6} T1420 ${y - 8}`} fill="none" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 16 }).map((_, i) => (
      <path key={i} d={`M${i * 90 + random(`g${i}`) * 50} ${y + 26 + random(`h${i}`) * 80} q20 -12 44 0`} fill="none" stroke={INK} strokeWidth={3} opacity={0.6} />
    ))}
  </>
);

const SceneEnma: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const rage = interpolate(f, [170, 200], [0, 1], clamp);
  return (
    <>
      <Smoke x={-40} y={150} w={560} t={t} />
      <Smoke x={860} y={130} w={520} t={t + 2} />
      <Ground y={810} />
      <g transform="translate(830 850)"><Enma t={t} rage={rage} /></g>
      {/* 浄玻璃の鏡 */}
      <g transform="translate(330 560)">
        <path d="M-22 128 L22 128 L46 290 L-46 290Z" fill="#6e2a1c" stroke={INK} strokeWidth={5} />
        <circle r={138} fill="#8c6a2c" stroke={INK} strokeWidth={6} />
        <circle r={114} fill={rage > 0 ? "#e9dfc0" : "#7f8b86"} stroke={INK} strokeWidth={5} />
        <g opacity={rage}>
          {Array.from({ length: 16 }).map((_, i) => <path key={i} transform={`rotate(${i * 22.5 + t * 12})`} d="M-7 -152 L0 -204 L7 -152Z" fill="#d9a43c" stroke={INK} strokeWidth={2} />)}
          <text textAnchor="middle" y={52} fontSize={150} fontFamily="JigokuTitle" fill="#8e2a18">嘘</text>
        </g>
      </g>
      <g transform={`translate(560 945) scale(0.95) rotate(${rage * Math.sin(t * 30) * 1.4})`}><Moja pose="kneel" t={t * (1 + rage * 5)} /></g>
      <g transform="translate(1230 950)"><Takichi t={rage * t} /></g>
    </>
  );
};

const SceneNeedle: React.FC<{ t: number }> = ({ t }) => {
  const ridge = (x: number) => 860 - 470 * Math.exp(-(((x - 520) / 330) ** 2)) - 24 * Math.sin(x / 60);
  const needles = [];
  for (let row = 0; row < 6; row++)
    for (let x = -20; x < 1080; x += 30) {
      const y = ridge(x + row * 9) + row * 74;
      if (y > 890) continue;
      const h = 70 + random(`n${row}-${x}`) * 62;
      const a = (x - 520) / 46 + (random(`a${row}-${x}`) - 0.5) * 12;
      needles.push(<path key={`${row}-${x}`} transform={`translate(${x + row * 9} ${y + 16}) rotate(${a})`} d={`M-7 0 L0 ${-h} L7 0Z`} fill={row % 2 ? "#5b5854" : "#7b766c"} stroke={INK} strokeWidth={2.6} />);
    }
  const pts = Array.from({ length: 30 }).map((_, i) => [-40 + i * 40, ridge(-40 + i * 40)]);
  return (
    <>
      <circle cx={1060} cy={270} r={84} fill={SHU} opacity={0.85} />
      <Smoke x={760} y={210} w={600} t={t} />
      <path d={`${smooth(pts, false)} L1120 905 L-40 905Z`} fill="#3d3935" stroke={INK} strokeWidth={5} />
      {needles}
      {[0, 0.36, 0.7].map((o, i) => {
        // のぼりきると、ふもとへ戻る
        const p = (t * 0.045 + o) % 1;
        const x = 50 + p * 440;
        const step = Math.abs(Math.sin(t * 3 + i * 2)) * 9;
        return <g key={i} opacity={interpolate(p, [0, 0.05, 0.93, 1], [0, 1, 1, 0])} transform={`translate(${x} ${ridge(x) - 14 - step}) scale(0.7) rotate(16)`}><Moja pose="climb" t={t * 3 + i * 2} /></g>;
      })}
      <Smoke x={-60} y={840} w={720} t={t + 4} o={0.72} />
      <Ground y={905} />
      <g transform="translate(1000 940) scale(0.86)"><Oni skin={GUNJO} dark="#22384a" arm={-6 + Math.sin(t * 1.7) * 13} jaw={0.4 + 0.4 * Math.sin(t * 1.7)} lean={Math.sin(t * 1.7) * 2} look={Math.sin(t) * 4} /></g>
      <g transform="translate(1290 958)"><Takichi t={t} /></g>
    </>
  );
};

const SceneCauldron: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const turn = interpolate(f, [215, 245], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const stir = Math.sin(t * 1.5) * 8 * (1 - turn);
  return (
    <>
      <Smoke x={-30} y={140} w={640} t={t} />
      <Smoke x={620} y={180} w={700} t={t + 3} />
      <Ground y={890} />
      <g transform="translate(960 880) scale(-0.94 0.94)"><Oni skin={SHU} dark="#6d1d10" tool="pole" arm={stir} lean={5 - turn * 7} look={-10 + turn * 22} jaw={0.2 + turn * 0.9} /></g>
      <g transform="translate(470 930)"><Flames w={740} h={270} t={t} n={11} /></g>
      {[-190, -60, 90, 205].map((x, i) => (
        <g key={x} transform={`translate(${470 + x} ${742 + Math.sin(t * 2.2 + i * 1.9) * 24}) scale(0.98)`}><Moja halfBody t={t * 4 + i * 2} /></g>
      ))}
      <path d="M150 560 C150 850 300 900 470 900 C640 900 790 850 790 560 Q470 640 150 560Z" fill="#332f2d" stroke={INK} strokeWidth={7} />
      <path d="M190 640 C200 800 300 868 420 880" fill="none" stroke="#7a6d5e" strokeWidth={9} opacity={0.6} strokeLinecap="round" />
      {/* 釜のふちの手前側と、煮え立つ湯 */}
      <path d="M126 548 Q470 652 814 548 L808 588 Q470 694 132 588Z" fill="#4c4642" stroke={INK} strokeWidth={6} />
      {Array.from({ length: 13 }).map((_, i) => {
        const p = (t * 0.9 + random(`b${i}`)) % 1;
        const x = 180 + i * 47;
        const y = 572 + 40 * (1 - ((x - 470) / 330) ** 2);
        return <circle key={i} cx={x} cy={y - 8 - p * 34} r={8 + p * 14} fill={GOFUN} stroke={INK} strokeWidth={3} opacity={1 - p} />;
      })}
      {Array.from({ length: 7 }).map((_, i) => {
        const p = (t * 0.16 + i / 7) % 1;
        return <path key={i} transform={`translate(${200 + i * 92 + Math.sin(t + i) * 18} ${540 - p * 380})`} opacity={Math.sin(p * Math.PI) * 0.75} d="M0 40 C-34 10 30 -10 0 -44 C-26 -74 22 -90 6 -116" fill="none" stroke={GOFUN} strokeWidth={15} strokeLinecap="round" />;
      })}
      <g transform="translate(300 955)"><Flames w={520} h={120} t={t + 5} n={9} seed={3} /></g>
      <g transform="translate(1270 955)"><Takichi t={turn * t * 2} /></g>
    </>
  );
};

const SceneWind: React.FC<{ t: number; f: number }> = ({ t, f }) => (
  <>
    <rect x={-100} y={TOP} width={1500} height={BOTTOM - TOP} fill="url(#night)" />
    <Ground y={840} c="#3d3a33" />
    <g transform="translate(1040 900) scale(0.8)"><Oni skin={ROKUSHO} dark="#334a33" arm={-14} jaw={0.2 + 0.5 * Math.abs(Math.sin(t * 2))} look={8} /></g>
    {[250, 450, 650, 830].map((x, i) => {
      const up = interpolate(f, [110 + i * 26, 185 + i * 26], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
      return <g key={x} transform={`translate(${x} ${925 + (i % 2) * 22}) rotate(${(1 - up) * -84}) scale(0.88)`}><Moja t={up * t * 2 + i} /></g>;
    })}
    {Array.from({ length: 11 }).map((_, i) => {
      const y = 200 + i * 58;
      const len = 380 + random(`w${i}`) * 300;
      const p = ((t * (0.2 + random(`v${i}`) * 0.14) + random(`o${i}`)) % 1) * 2100 - 350;
      return <path key={i} opacity={0.75} fill="none" stroke={i % 3 ? "#cfd3c4" : INK} strokeWidth={i % 3 ? 5 : 4} strokeLinecap="round" d={`M${1400 - p} ${y} q${-len / 3} -34 ${(-len * 2) / 3} 0 t${-len / 3} 4 q-52 14 -44 48 q16 30 42 10 q10 -22 -12 -26`} />;
    })}
    <g transform="translate(1290 958)"><Takichi t={t} /></g>
  </>
);

const Embers: React.FC<{ t: number; amount: number }> = ({ t, amount }) => (
  <AbsoluteFill style={{ mixBlendMode: "screen", opacity: amount }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at 30% 108%, rgba(255,110,30,${0.5 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3)}), transparent 72%)` }} />
    {Array.from({ length: 70 }).map((_, i) => {
      const p = (t * (0.1 + random(`es${i}`) * 0.16) + random(`eo${i}`)) % 1;
      const near = random(`en${i}`) ** 3;
      const s = 3 + near * 15;
      return <div key={i} style={{ position: "absolute", left: `${random(`ex${i}`) * 100 + Math.sin(t * 1.3 + i) * 3}%`, top: `${106 - p * 116}%`, width: s, height: s, borderRadius: "50%", background: "#ffb45a", boxShadow: `0 0 ${s * 2.5}px ${s * 0.7}px rgba(255,90,20,.75)`, filter: `blur(${near * 5}px)`, opacity: Math.sin(p * Math.PI) * (0.6 + 0.4 * Math.sin(t * 9 + i)) }} />;
    })}
  </AbsoluteFill>
);

const TEXTS = [
  { hour: "朝五つ　閻魔", lines: ["「うそは、ついておらぬか」", "亡者は、首をふった。", "すると、鏡がひかった。"] },
  { hour: "昼九つ　針の山", lines: ["のぼりきると、", "ふもとに、もどる。", "また、のぼる。"] },
  { hour: "八つ時　釜茹で", lines: ["ぐらり、ぐらり。", "「ひとつ、席があいておる」", "鬼が、太吉を見て、わらった。"] },
  { hour: "暮れ六つ　風", lines: ["「活きよ、活きよ」", "地獄の一日は、", "人の世の、九百万年。"] },
];

export const JigokuEmaki: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const ease = Easing.inOut(Easing.cubic);

  let cam = 0;
  for (let i = 0; i < 4; i++) cam += interpolate(frame, [TITLE + i * SCENE - 20, TITLE + i * SCENE - 20 + MOVE], [0, 1], { ...clamp, easing: ease });
  const drift = Math.sin(t * 0.35) * 10;
  // 軸棒：はじめに右から左へ転がって紙をひらき、最後は左から右へ巻き戻る
  const open = interpolate(frame, [20, 125], [1690, -150], { ...clamp, easing: ease });
  const close = interpolate(frame, [JIGOKU_EMAKI_DURATION - 85, JIGOKU_EMAKI_DURATION - 14], [-150, 1690], { ...clamp, easing: ease });
  const roller = Math.max(open, close);
  const fire = interpolate(frame, [TITLE + SCENE * 2 + 20, TITLE + SCENE * 2 + 120, TITLE + SCENE * 3 - 20, TITLE + SCENE * 3 + 40], [0, 1, 1, 0], clamp);
  const flicker = 0.93 + 0.04 * Math.sin(t * 9) + 0.03 * Math.sin(t * 15.7);
  const boil = Math.floor(frame / 6) % 4; // 線のゆらぎ。4枚の絵を回す

  return (
    <AbsoluteFill style={{ background: "#0b0706" }}>
      <Audio src={staticFile("jigoku/ambience.wav")} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, #2c1a10, #0b0706 75%)" }} />
      <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${Math.max(0, roller + 40)}px)` }}>
        {/* 表装と紙 */}
        <div style={{ position: "absolute", left: 0, right: 0, top: TOP - 46, height: BOTTOM - TOP + 92, background: "#4a2318", boxShadow: "0 20px 60px #000" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: TOP - 10, height: BOTTOM - TOP + 20, background: "#a9812f" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: TOP, height: BOTTOM - TOP, background: "#d3b985", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -TOP, left: 0, width: W, height: 1080, transform: `translateX(${cam * W + drift}px)` }}>
            <div style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 90, flexDirection: "row-reverse", opacity: cam < 1 ? 1 : 0 }}>
              <div style={{ writingMode: "vertical-rl", fontFamily: "JigokuTitle", fontSize: 138, color: INK, whiteSpace: "nowrap" }}>地獄の一日</div>
              <div style={{ writingMode: "vertical-rl", fontFamily: "JigokuText", fontSize: 46, lineHeight: 2, color: "#7d2413", opacity: interpolate(frame, [110, 150], [0, 1], clamp) }}>悪い子にだけ、<br />見せる巻物。</div>
            </div>
            {TEXTS.map((s, i) => {
              if (Math.abs(cam - (i + 1)) >= 1) return null;
              const f = frame - (TITLE + i * SCENE) - 30;
              return (
                <div key={i} style={{ position: "absolute", left: -W * (i + 1), top: 0, width: W, height: 1080 }}>
                  <svg width={W} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", overflow: "visible" }}>
                    <defs>
                      <filter id={`brush${i}`} filterUnits="userSpaceOnUse" x={-60} y={60} width={1560} height={960}>
                        <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves={3} seed={11 + boil} result="n" />
                        <feDisplacementMap in="SourceGraphic" in2="n" scale={9} xChannelSelector="R" yChannelSelector="G" result="d" />
                        {/* 顔料のはげ */}
                        <feTurbulence type="fractalNoise" baseFrequency="0.07 0.045" numOctaves={3} seed={4} result="g" />
                        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -9 0 0 0 6.9" result="m" />
                        <feComposite in="d" in2="m" operator="in" />
                      </filter>
                      <linearGradient id="fadeG" gradientUnits="userSpaceOnUse" x1={1080} x2={1400} y1={0} y2={0}><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
                      <mask id="fadeR" maskUnits="userSpaceOnUse" x={-100} y={0} width={1600} height={1080}><rect x={-100} width={1600} height={1080} fill="url(#fadeG)" /></mask>
                      <linearGradient id="night" x1="1" x2="0" y1="0" y2="0"><stop offset="0" stopColor="#26303a" stopOpacity="0" /><stop offset="0.3" stopColor="#26303a" stopOpacity="0.8" /><stop offset="0.9" stopColor="#26303a" stopOpacity="0.8" /><stop offset="1" stopColor="#26303a" stopOpacity="0" /></linearGradient>
                    </defs>
                    <g filter={`url(#brush${i})`}>
                      {i === 0 && <SceneEnma t={t} f={f} />}
                      {i === 1 && <SceneNeedle t={t} />}
                      {i === 2 && <SceneCauldron t={t} f={f} />}
                      {i === 3 && <SceneWind t={t} f={f} />}
                    </g>
                  </svg>
                  <Kotoba {...s} f={f} />
                </div>
              );
            })}
          </div>
          {/* 紙の繊維・しみ・折れ（絵と一緒に流れる） */}
          <div style={{ position: "absolute", left: -W * 5, top: 0, width: W * 6, height: PAPER_H, transform: `translateX(${cam * W + drift}px)`, mixBlendMode: "multiply" }}>
            {[0, 1, 2, 3, 4, 5].filter((k) => Math.abs(5 - k - cam) < 1.1).map((k) => (
              <Img key={k} src={staticFile("jigoku/paper.png")} style={{ position: "absolute", left: k * W, top: 0, width: W, height: PAPER_H }} />
            ))}
          </div>
        </div>
      </AbsoluteFill>
      {/* 軸棒 */}
      {roller > -140 && (
        <div style={{ position: "absolute", left: roller, top: TOP - 46, width: 100, height: BOTTOM - TOP + 92, background: "linear-gradient(90deg,#2a120b,#7d4a2c 35%,#a97a48 48%,#5a2c1a 75%,#1c0b06)", boxShadow: "18px 0 50px rgba(0,0,0,.65)" }}>
          {[-42, BOTTOM - TOP + 88].map((y) => <div key={y} style={{ position: "absolute", left: 22, top: y, width: 56, height: 46, borderRadius: 8, background: "linear-gradient(90deg,#0c0706,#6a5a4c 45%,#0c0706)" }} />)}
        </div>
      )}
      <Embers t={t} amount={fire} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 72% 78% at 50% 50%, transparent 45%, rgba(8,3,1,.82))", opacity: 2 - flicker }} />
      <AbsoluteFill style={{ background: "#000", opacity: 1 - flicker + interpolate(frame, [0, 25, JIGOKU_EMAKI_DURATION - 18, JIGOKU_EMAKI_DURATION - 1], [1, 0, 0, 1], clamp) }} />
    </AbsoluteFill>
  );
};
