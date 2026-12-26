import React from 'react';
import { AbsoluteFill, Audio, Composition, useCurrentFrame, useVideoConfig } from 'remotion';
import { AngelPuppet, PINK_HIDDEN, type Plate } from './AngelPuppet';
import { Print, PrintAssets } from './LyricPrint';
import {
  art, asset, clamp, easeIn, easeInOut, easeOut, InkMap, JacketEdge, jitter, lerp, overshoot, PALETTE, PrintFrame, PrintStage, prog, stepped,
} from './PrintStage';
import { AngleGuide, Check, ColorBar, CropMarks, Cross, EraserRub, FluidStroke, Loupe, PatchPaste, Pencil, RegTarget, Toru } from './ProofreadMarks';
import { beat, cutAt, type CutId, level, PROTO_FRAMES, PROTO_FROM, punch, visualTime, W } from './timeline';

// 『二重面相』検証プロトタイプ 0:45.0〜1:19.0（Pre-Chorus 1 → Chorus 1）
// どのカットも「曲の秒 t」だけで絵が決まる。本編ではこのカット部品をそのまま並べる。

export type CutProps = { t: number };
const { ink, paper, pink, charcoal, ash } = PALETTE;
export const FACE = art(978, 530); // 白い顔の中心（ステージ座標）
export const COAT_X = 10; // 黒い胴体の中心。英語の活字はここに刷る

/** 枠の外の校正台：トンボ・見当合わせ・色玉・校数 */
export const Desk: React.FC<{ round: string; pinkOn?: boolean; k?: number; opacity?: number }> = ({ round, pinkOn, k = 1, opacity = 1 }) => (
  <div style={{ opacity }}>
    <CropMarks halfW={540} halfH={540} k={k} />
    <RegTarget x={-600} y={0} r={17} color={ash} />
    <RegTarget x={600} y={0} r={17} color={ash} />
    <ColorBar x={684} y={-508} pinkOn={pinkOn} />
    <div style={{ position: 'absolute', left: -862, top: -505, fontFamily: 'NM-Gothic', fontSize: 82, lineHeight: 1.05, color: paper, writingMode: 'vertical-rl', letterSpacing: '.1em', opacity: 0.88 }}>{round}</div>
    <div style={{ position: 'absolute', left: -745, top: -505, fontFamily: 'NM-Gothic', fontSize: 24, color: ash, writingMode: 'vertical-rl', letterSpacing: '.18em' }}>NIJU MENSO // 1:1 PROOF</div>
  </div>
);

export const jacketZoom = (t: number, from: number, base = 0.84) => base + (t - from) * 0.006 + punch(t) * 0.012;

// ---------------------------------------------------------------- Pre-Chorus 1
const Wait: React.FC<CutProps> = ({ t }) => {
  const out = t > 45.585 ? 0.86 : 0.42;
  return (
    <PrintStage t={t} cam={{ zoom: 0.83 }} desk={<Desk round="REV.01" k={easeOut(prog(t, 45.0, 45.4))} />}>
      <PrintFrame open={0} dim={out}><AngelPuppet pink={{ x: PINK_HIDDEN + 58 }} /></PrintFrame>
      <JacketEdge opacity={1 - out * 0.7} />
    </PrintStage>
  );
};

const Proof: React.FC<CutProps> = ({ t }) => {
  const s = stepped(t, W.correct);
  const n = t >= W.replace - 0.017 ? 3 : t >= W.erase - 0.017 ? 2 : t >= W.reject - 0.017 ? 1 : 0;
  const words = [['CORRECT', W.correct, 178], ['REJECT', W.reject, 206], ['ERASE', W.erase, 236], ['REPLACE', W.replace, 178]] as const;
  const [word, at, size] = words[n];
  const flinch = punch(t, [W.correct, W.reject, W.erase, W.replace], 0.1);
  const [jx, jy] = jitter(t, 2.2, n);
  const turn = [1.5, -3, 3.5, -1.5][n];
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 45.66), rot: flinch * (n % 2 ? 0.5 : -0.5) }} desk={<Desk round="REV.01" />}>
      <PrintFrame open={0} inner={{ zoom: 1.06 + n * 0.02, y: -14 }}>
        <AngelPuppet
          pink={{ x: PINK_HIDDEN + 74 + jx }}
          parts={{ whiteFace: { rot: turn, x: jx, y: jy + flinch * 10 }, halo: { rot: turn * 2, y: flinch * 14 } }}
          whiteK={[flinch * 14, flinch * -5]}
          wings={-0.25 - flinch * 0.2}
        />
        {/* 1語に1つずつ、別の直し方 */}
        <Toru t={s} at={W.correct + 0.04} out={W.erase} target={[70, -262]} r={[58, 118]} label={[196, -372]} size={104} />
        <EraserRub t={t} at={W.erase} box={[-90, -400, 330, 300]} dur={0.5} out={W.replace + 0.03} />
        <PatchPaste t={s} at={W.replace} x={-10} y={-242} w={330} h={372} />
        <Print t={t} at={at} x={COAT_X} y={150} size={size} ghosts={[[7, 5, 'rgba(233,228,218,.22)']]}>{word}</Print>
        <Print t={t} at={at + 0.21} x={COAT_X} y={352} size={178} color={paper} stamp={0.16}>ME</Print>
        <Cross t={s} at={W.reject + 0.03} out={W.erase} x={0} y={40} w={760} h={860} width={30} />
        {n === 2 && <Pencil t={s} at={W.erase + 0.1} width={13} paths={[{ d: 'M -275 158 Q -40 128, 300 166', len: 0.12 }]} />}
      </PrintFrame>
      <JacketEdge />
    </PrintStage>
  );
};

const Pose: React.FC<CutProps> = ({ t }) => {
  // お好きなように：角度線どおりに首をかしげさせられる。1拍ごとに直され、最後は「0°」
  const steps = [[beat(-16), -11], [beat(-15), 9], [beat(-14), -6], [beat(-13), 0]];
  let i = 0;
  steps.forEach(([b], k) => { if (t >= b - 0.017) i = k; });
  const prev = i ? steps[i - 1][1] : 0;
  const k = overshoot(clamp((stepped(t, steps[i][0], 15) - steps[i][0] + 0.067) / 0.2));
  const deg = lerp(prev, steps[i][1], k);
  const [px, py] = art(978, 700);
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 48.38, 0.85) }} desk={<Desk round="REV.02" />}>
      <PrintFrame open={0} inner={{ zoom: 1.02, y: -6 }}>
        <AngelPuppet pink={{ hide: true }} wings={-0.2} parts={{ whiteFace: { rot: deg }, halo: { rot: deg, x: deg * 9 }, coat: { rot: deg * 0.06 } }} />
        <AngleGuide x={px} y={py} r={272} deg={deg} label={`${Math.round(Math.abs(steps[i][1]))}°`} />
        <Print t={t} at={W.aimo} x={428} y={-52} size={92} kind="mincho" vertical stamp={0.05}>{t < W.seigimo - 0.017 ? '愛も' : '愛も正義も'}</Print>
        <Print t={t} at={W.osuki} x={-404} y={150} size={92} kind="mincho" vertical stamp={0.05}>お好きなように</Print>
        {i === 3 && <Check t={stepped(t, steps[3][0])} at={steps[3][0] + 0.1} x={250} y={-400} s={86} />}
      </PrintFrame>
      <JacketEdge typography={false} />
    </PrintStage>
  );
};

/** rebel … 2番。自分から版を外しに行く（t は1番の時刻に直して渡す） */
export const Perfect: React.FC<CutProps & { rebel?: boolean }> = ({ t, rebel }) => {
  const [a, b, c] = W.perfect;
  const n = t >= c - 0.017 ? 3 : t >= b - 0.017 ? 2 : 1;
  const lie = t >= W.lie - 0.017;
  const hit = punch(t, [a, b, c, W.lie], 0.09);
  const plates: Plate[] = [];
  if (n >= 2) plates.push([34, -12]);
  if (n >= 3) plates.push([-32, 16]);
  // lie：重ねた版が一斉にばらける
  const s = stepped(t, W.lie);
  const [jx, jy] = lie ? jitter(s, 10, 4) : [0, 0];
  const spread = lie ? 1 + 0.9 * overshoot(clamp((s - W.lie + 0.08) / 0.25)) : 1;
  const zoom = 2.18 + n * 0.09 + hit * 0.05 + (t - a) * 0.02;
  const soft = 'rgba(233,228,218,.42)';
  const ghosts: [number, number, string][] = [];
  if (n >= 2) ghosts.push([14, -9, soft]);
  if (n >= 3) ghosts.push([-13, 11, soft]);
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 50.88, 0.86) }} desk={<Desk round={rebel ? 'REV.07' : 'REV.03'} pinkOn={rebel} />}>
      <PrintFrame open={0} inner={{ x: FACE[0] + 6, y: FACE[1] + 66, zoom }}>
        <AngelPuppet
          wings={-0.3}
          pink={rebel ? { x: PINK_HIDDEN + n * 52 + (lie ? 90 : 0) + hit * 16 } : { hide: !lie, x: PINK_HIDDEN + 92 * overshoot(clamp((s - W.lie + 0.08) / 0.2)) }}
          whiteK={[jx, jy]}
          overprint={plates.map(([x, y]) => [x * spread + jx, y * spread - jy] as Plate)}
          parts={{ halo: { y: 34 } }}
        />
      </PrintFrame>
      <div style={{ position: 'absolute', left: -540, top: -540, width: 1080, height: 1080, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 540, top: 540 }}>
          <Print t={t} at={a} out={W.lie} x={0} y={374} size={306} tracking={0.005} ghosts={rebel ? [] : ghosts}>{rebel ? <>P{n >= 2 ? <Flip>E</Flip> : 'E'}RF{n >= 3 ? <Flip>E</Flip> : 'E'}CT</> : 'PERFECT'}</Print>
          <Print t={t} at={W.lie} x={0} y={366} size={336} tracking={0.02} color={rebel ? pink : paper} ghosts={[[-22, 12, rebel ? ink : pink]]} rot={-2}>LIE</Print>
        </div>
      </div>
      <JacketEdge typography={false} />
    </PrintStage>
  );
};

/** 1字だけ逆さに刷る誤植 */
export const Flip: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = pink }) => <span style={{ display: 'inline-block', transform: 'rotate(180deg)', color }}>{children}</span>;

/** 剥がす動き：めくれて浮く → 引き抜かれる */
export const peel = (t: number, at: number, dx: number, dy: number, rot: number) => {
  if (t < at - 0.017) return {};
  const s = stepped(t, at, 15);
  const k = clamp((s - at + 0.067) / 0.5);
  const lift = Math.min(1, k * 4);
  const go = easeIn(clamp((k - 0.12) / 0.88));
  return { x: dx * go - 8 * lift, y: dy * go - 12 * lift, rot: rot * (0.12 * lift + 0.88 * go), scale: 1 + 0.03 * lift, lift, hide: k >= 1 };
};

/** answer … 2番。顔の消えた切り抜きに置くもの（1番の「Who am I?」への答え） */
export const Peel: React.FC<CutProps & { answer?: React.ReactNode }> = ({ t, answer }) => {
  const halo = 53.47, wl = 54.1, wr = 54.66, pk = 55.24, coat = 55.8, face = 56.53;
  const push = easeInOut(prog(t, 53.47, 58.0));
  const kp = peel(t, face, 620, -420, 34);
  const pp = peel(t, pk, 1500, 260, 16);
  return (
    <PrintStage t={t} cam={{ zoom: lerp(0.86, 0.95, push) }} grain={0.26} desk={<Desk round={answer ? 'REV.07' : 'REV.03'} opacity={lerp(1, 0.25, push)} />}>
      <PrintFrame open={0} inner={{ zoom: lerp(1.0, 1.12, push), y: lerp(0, -34, push) }}>
        <AngelPuppet
          wings={-0.15}
          pink={{ ...pp, x: PINK_HIDDEN + 30 + (pp.x ?? 0) }}
          parts={{
            cutout: {},
            halo: peel(t, halo, 700, -500, 80),
            wingL: peel(t, wl, -1500, 500, -28),
            wingR: peel(t, wr, 1500, 460, 28),
            coat: peel(t, coat, -260, 2100, -9),
            whiteNeck: t >= coat - 0.017 ? { hide: true } : {},
            whiteFace: { hide: true },
          }}
        />
        {/* 顔のインクだけが1枚の紙として剥がれ、下は何も刷られていない */}
        {!kp.hide && <AngelPuppet pink={{ hide: true }} parts={{ ...hideAll, whiteFace: kp }} />}
        <Print t={t} at={W.dareno} out={coat} x={COAT_X} y={110} size={74} kind="mincho" stamp={0} tracking={0.16}>{answer ? '誰が描いた' : '誰のための'}</Print>
        <Print t={t} at={W.paradise} out={coat} x={COAT_X} y={246} size={152} stamp={0.03}>PARADISE?</Print>
        <Print t={t} at={W.tell1 + 0.1} out={W.who} x={-300} y={-330} size={92} kind="hand" stamp={0} boil rot={-5}>Tell me,</Print>
        <Print t={t} at={W.tell2} out={W.who} x={300} y={-196} size={100} kind="hand" stamp={0} boil rot={4}>tell me,</Print>
        <Print t={t} at={W.who} x={COAT_X} y={196} size={146} kind="hand" color={ink} stamp={0} boil rot={-3} wear={false}>{t < W.who + 0.21 ? 'Who' : t < W.who + 0.42 ? 'Who am' : 'Who am I?'}</Print>
        {answer}
      </PrintFrame>
      <JacketEdge typography={false} />
    </PrintStage>
  );
};

// ---------------------------------------------------------------- Chorus 1：四分割の箱
export const BOX = 462;
export const GUT = 24;
export const boxPos = (i: number): [number, number] => [((i % 2 ? 1 : -1) * (BOX + GUT)) / 2, ((i > 1 ? 1 : -1) * (BOX + GUT)) / 2];
export const hideAll = { wingL: { hide: true }, wingR: { hide: true }, coat: { hide: true }, whiteNeck: { hide: true }, whiteFace: { hide: true }, halo: { hide: true } };
type Kind = 0 | 1 | 2 | 3;

/** 箱の中身。同じ1人から切り取った4つの断片 */
export const Content: React.FC<{ kind: Kind; t: number }> = ({ kind, t }) => {
  const [jx, jy] = jitter(t, 1.6, kind * 7);
  const view = (cx: number, cy: number, z: number, node: React.ReactNode) => (
    <div style={{ position: 'absolute', left: BOX / 2 + jx, top: BOX / 2 + jy, transform: `scale(${z}) translate(${-art(cx, cy)[0]}px, ${-art(cx, cy)[1]}px)` }}>{node}</div>
  );
  if (kind === 0) return view(985, 590, 1.72, <AngelPuppet pink={{ hide: true }} parts={{ wingL: { hide: true }, wingR: { hide: true }, halo: { hide: true } }} />);
  if (kind === 1) return view(330, 1640, 0.8, <AngelPuppet pink={{ hide: true }} parts={{ ...hideAll, wingL: {} }} />);
  if (kind === 2) return view(985, 300, 2.0, <AngelPuppet pink={{ hide: true }} parts={{ ...hideAll, halo: { scale: 1.35, y: 30, rot: 14 }, whiteFace: { y: 110 } }} />);
  // まだピンクとは認められていない横顔（色を抜いて刷る）
  return <div style={{ position: 'absolute', inset: 0, filter: 'grayscale(1) contrast(1.15) brightness(1.15)' }}>{view(1150, 575, 1.75, <AngelPuppet parts={hideAll} />)}</div>;
};
const BOX_BG = [charcoal, '#d9d4c9', '#5a5a56', ink];
const BOX_FG = [paper, ink, paper, paper];

export const Box: React.FC<{ i: number; at: number; t: number; label: string; labelAt?: number; kind: Kind; dim?: number; children?: React.ReactNode }> = ({ i, at, t, label, labelAt = at, kind, dim = 0, children }) => {
  const [x, y] = boxPos(i);
  const on = t >= at - 0.017;
  const k = on ? Math.exp(-Math.max(0, t - at) / 0.05) : 0;
  return (
    <div style={{ position: 'absolute', left: x - BOX / 2, top: y - BOX / 2, width: BOX, height: BOX, overflow: 'hidden', background: on ? BOX_BG[kind] : 'transparent', border: on ? undefined : `3px solid ${ash}`, boxSizing: 'border-box', transform: `scale(${1 + k * 0.07})`, zIndex: on && t - at < 0.2 ? 2 : 1 }}>
      {on && <Content kind={kind} t={t} />}
      {on && <div style={{ position: 'absolute', left: 20, top: BOX - 116 }}><Print t={t} at={labelAt} x={0} y={0} size={150} align="left" color={BOX_FG[kind]} ghosts={kind === 1 ? [] : [[6, 5, ink], [-3, -2, ink]]}>{label}</Print></div>}
      {children}
      {dim > 0 && <div style={{ position: 'absolute', inset: 0, background: ink, opacity: dim }} />}
    </div>
  );
};

const PICK_TEXT = ['PICK', 'PICK A BOX', 'PICK A BOX AND', 'PICK A BOX AND PLAY', 'PICK A BOX AND PLAY ALONG'];

const Boxes: React.FC<CutProps> = ({ t }) => {
  const at = [W.white, W.black, W.right, W.wrong];
  const labels = ['WHITE', 'BLACK', 'RIGHT', 'WRONG'];
  const line = overshoot(prog(t, 58.13, 58.4), 0.6);
  // Pick / a box / and / play / along：1語ごとに選択枠が飛ぶ
  const order = [0, 3, 1, 2, 3];
  let sel = -1;
  W.pick.forEach((p, k) => { if (t >= p - 0.017) sel = k; });
  const cur = sel >= 0 ? order[sel] : -1;
  const drop = t >= 60.42;
  const [sx, sy] = boxPos(Math.max(0, cur));
  const hop = sel >= 0 ? Math.exp(-(t - W.pick[sel]) / 0.05) : 0;
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 58.15, 0.88) }} desk={<Desk round="SORT" />}>
      <PrintFrame open={0} plain bg={ink}>
        <div style={{ position: 'absolute', left: -540 * line, top: -3, width: 1080 * line, height: 6, background: paper }} />
        <div style={{ position: 'absolute', top: -540 * line, left: -3, height: 1080 * line, width: 6, background: paper }} />
        {at.map((a, i) => <Box key={i} i={i} at={a} t={t} label={labels[i]} kind={i as Kind} dim={drop && i !== cur ? 0.8 : 0} />)}
        {cur >= 0 && <div style={{ position: 'absolute', zIndex: 3, left: sx - BOX / 2 - 9, top: sy - BOX / 2 - 9, width: BOX + 18, height: BOX + 18, boxSizing: 'border-box', border: `15px solid ${paper}`, transform: `scale(${1 + hop * 0.08})` }} />}
        {sel >= 0 && (
          <div style={{ position: 'absolute', zIndex: 4, left: -486, top: -47, width: 972, height: 94, background: paper, boxShadow: '0 8px 22px rgba(0,0,0,.5)' }}>
            <div style={{ position: 'absolute', left: 486, top: 48 }}>
              <Print t={t} at={W.pick[0]} x={-456} y={0} size={72} align="left" color={ink} stamp={0} tracking={0.02}>{PICK_TEXT[sel]}</Print>
            </div>
          </div>
        )}
      </PrintFrame>
      <JacketEdge typography={false} />
    </PrintStage>
  );
};

const Relabel: React.FC<CutProps> = ({ t }) => {
  // 同じ4枚を1つずつ隣へ回し、名札だけ替える。箱の名前に根拠がないことが見える
  const at = [W.saint, W.sin, W.fake, W.real];
  const labels = ['SAINT', 'SIN', 'FAKE', 'REAL'];
  let n = 0;
  at.forEach((a, k) => { if (t >= a - 0.017) n = k; });
  const ring = [0, 1, 3, 2]; // 時計回り
  const kindAt = (i: number) => ring[(ring.indexOf(i) + n + 1) % 4] as Kind;
  return (
    <PrintStage t={t} cam={{ zoom: jacketZoom(t, 61.0, 0.89), rot: punch(t, at, 0.08) * (n % 2 ? 0.7 : -0.7) }} desk={<Desk round="SORT" />}>
      <PrintFrame open={0} plain bg={ink}>
        {[0, 1, 2, 3].map((i) => (
          <Box key={i} i={i} at={at[n]} t={t} labelAt={at[i]} label={labels[i]} kind={kindAt(i)} dim={i > n ? 0.62 : 0}>
            {i === 1 && n >= 1 && <div style={{ position: 'absolute', left: BOX / 2, top: BOX / 2 }}><Cross t={stepped(t, W.sin)} at={W.sin} x={0} y={-76} w={250} h={200} width={18} /></div>}
            {i === 0 && <div style={{ position: 'absolute', left: BOX / 2, top: BOX / 2 }}><Check t={stepped(t, W.saint)} at={W.saint} x={140} y={-140} s={100} width={18} /></div>}
          </Box>
        ))}
      </PrintFrame>
      <JacketEdge typography={false} />
    </PrintStage>
  );
};

/** 1つの顔を4つの箱に割った状態。gap で箱どうしが離れ、溝からピンクがにじむ */
const SplitFace: React.FC<{ t: number; gap: number; inkAmount: number; shake?: number }> = ({ t, gap, inkAmount, shake = 0 }) => {
  const off: Plate[] = [[-10, 8], [14, -10], [12, 14], [-16, -6]];
  const s = stepped(t, W.whoGets);
  const [cx, cy] = art(980, 540);
  return (
    <>
      <InkMap map="ink_gutter" box={[-540, -540, 1080, 1080]} amount={inkAmount} fringe={0.05} />
      {[0, 1, 2, 3].map((i) => {
        const [bx, by] = boxPos(i);
        const [jx, jy] = jitter(s, 2 + shake * 7, i * 5);
        const sx = bx < 0 ? -1 : 1, sy = by < 0 ? -1 : 1;
        return (
          <div key={i} style={{ position: 'absolute', left: bx - BOX / 2 + sx * gap + jx, top: by - BOX / 2 + sy * gap + jy, width: BOX, height: BOX, overflow: 'hidden', background: ['#5a5a56', charcoal, charcoal, ink][i], transform: `rotate(${(i % 3 ? 1 : -1) * gap * 0.05}deg)` }}>
            <div style={{ position: 'absolute', left: BOX / 2 - bx + off[i][0], top: BOX / 2 - by + off[i][1], transform: `scale(${2.9 + (i % 2) * 0.16}) translate(${-cx}px, ${-cy}px)` }}>
              <AngelPuppet pink={{ hide: true }} parts={{ halo: { hide: true }, wingL: { hide: true }, wingR: { hide: true } }} whiteK={[jx * 0.8, 0]} />
            </div>
          </div>
        );
      })}
    </>
  );
};

const Split: React.FC<CutProps> = ({ t }) => (
  <PrintStage t={t} cam={{ zoom: jacketZoom(t, 62.15, 0.9) }} desk={<Desk round="SORT" />}>
    <PrintFrame open={0} plain bg={ink}>
      <SplitFace t={t} gap={lerp(-6, 8, easeOut(prog(t, 62.9, 63.6)))} inkAmount={lerp(0, 0.17, easeInOut(prog(t, 62.9, 63.65)))} />
      <Print t={t} at={W.whoGets} x={-488} y={-446} size={112} align="left" ghosts={[[6, 5, ink]]}>WHO GETS</Print>
      <Print t={t} at={W.tellMe - 0.1} x={488} y={-446} size={112} align="right" ghosts={[[6, 5, ink]]}>TO TELL ME</Print>
      <Print t={t} at={W.whatToFeel} x={0} y={424} size={186} ghosts={[[-10, 7, pink]]}>WHAT TO FEEL?</Print>
    </PrintFrame>
    <JacketEdge typography={false} />
  </PrintStage>
);

// ---------------------------------------------------------------- ピンクが 1:1 枠を突き破る
export const BURST: [number, number, number, number] = [-960, -540, 1920, 1080];

const ColorCut: React.FC<CutProps> = ({ t }) => {
  if (t < W.define - 0.017) {
    // ため：低域抜け（1:04.18〜1:04.66）で枠ごと縮んで震える
    const hold = easeInOut(prog(t, 64.15, 64.6));
    const [jx, jy] = jitter(t, hold * 7, 2);
    return (
      <PrintStage t={t} cam={{ zoom: lerp(jacketZoom(t, 63.65, 0.905), 0.79, hold), x: jx, y: jy }} desk={<Desk round="SORT" pinkOn />}>
        <PrintFrame open={0} plain bg={ink}>
          <SplitFace t={t} gap={lerp(8, 40, easeOut(prog(t, 63.65, 64.5)))} inkAmount={lerp(0.17, 0.62, easeInOut(prog(t, 63.65, 64.6)))} shake={hold} />
          <Print t={t} at={W.imTheColor} x={0} y={-6} size={186} ghosts={[[-11, 8, pink], [7, 6, ink]]}>{t < 64.0 ? "I'M" : "I'M THE COLOR"}</Print>
        </PrintFrame>
        <JacketEdge typography={false} />
      </PrintStage>
    );
  }
  // 突破：インク → 翼 → 体の順に、枠の外（クリップなし）へ出る。枠そのものはまだ残っている
  const b = W.define;
  const s = stepped(t, b, 15);
  const k = overshoot(clamp((s - b + 0.067) / 0.42), 1.5);
  // 翼は枠の中に畳んだ大きさから始めて、4コマほどで枠の外へ弾け出す
  const w = overshoot(clamp((s - b + 0.02) / 0.5), 0.9);
  const wing = { scale: lerp(0.3, 1, w) };
  const inkK = lerp(0.06, 0.2, easeOut(prog(t, b - 0.03, b + 0.75)));
  const beatP = punch(t, [64.67, 65.11], 0.12);
  return (
    <PrintStage t={t} cam={{ zoom: 0.93 + beatP * 0.035 + (t - b) * 0.02, rot: beatP * -0.6 }} deskColor="#2a2a29" desk={<Desk round="REJECT" pinkOn opacity={0.8} />}>
      <PrintFrame open={0} />
      <JacketEdge typography={false} />
      {/* 足元だけはジャケットの下端で切る。左右と上へははみ出す */}
      <div style={{ position: 'absolute', left: -1300, top: -900, width: 2600, height: 1440, overflow: 'hidden' }}><div style={{ position: 'absolute', left: 1300, top: 900 }}>
      <AngelPuppet
        full
        wings={lerp(-0.8, 0.55, k)}
        pink={{ x: lerp(PINK_HIDDEN, 44, k), rot: beatP * 1.2 }}
        pinkK={[beatP * 18, -beatP * 6]}
        whiteK={[-beatP * 10, 0]}
        behind={<InkMap map="ink_burst" box={BURST} amount={inkK} />}
        parts={{ wingL: wing, wingR: wing, halo: { y: -beatP * 26, rot: beatP * 8 }, whiteFace: { rot: -2.5 * k } }}
        between={(
          // 翼の上を越えて、枠の右の外まで飛ぶインク（噴き出し口を中心に地図を横へ 1.9 倍）
          <InkMap map="ink_burst" box={[170 - 1130 * 1.9, -540, 1920 * 1.9, 1080]} amount={lerp(0.05, 0.14, easeOut(prog(t, b - 0.03, b + 0.5)))} />
        )}
      />
      </div></div>
      <Print t={t} at={b - 0.02} x={COAT_X} y={156} size={138} ghosts={[[-9, 7, pink]]}>{"YOU CAN'T"}</Print>
      <Print t={t} at={64.98} x={COAT_X} y={344} size={206} color={pink} ghosts={[[8, 6, 'rgba(233,228,218,.55)']]}>DEFINE</Print>
    </PrintStage>
  );
};

// ---------------------------------------------------------------- misprint：版ズレ
const Misprint: React.FC<CutProps> = ({ t }) => {
  const m = W.misprint;
  const hit = t >= m - 0.017;
  const k1 = hit ? overshoot(clamp((t - m + 0.05) / 0.3), 2.2) : 0;
  const k2 = overshoot(clamp((t - W.grandDesign + 0.05) / 0.26), 2);
  const second = t >= W.grandDesign - 0.017 ? k2 : 0;
  const shift = lerp(PINK_HIDDEN, 178, k1) + second * 74;
  const p = punch(t, [66.05, 66.38, 67.19, 67.65], 0.1);
  // 枠が左右へ割れて出ていく（1:1 → 16:9）
  const open = easeInOut(prog(t, 65.4, 65.72));
  const zoom = hit ? 3.08 + (t - m) * 0.06 + p * 0.1 : lerp(1.9, 3.5, easeInOut(prog(t, 65.4, m)));
  const cx = lerp(980, 1122, hit ? easeOut(prog(t, m - 0.03, m + 0.35)) : 0) + second * 14;
  const [x, y] = art(cx, hit ? 588 : 540);
  const guide = easeOut(prog(t, 66.72, 67.15));
  const [bx] = art(1192 + shift, 0);
  return (
    <PrintStage t={t} cam={{ zoom: 1, rot: p * 0.5 }}>
      <PrintFrame open={open} inner={{ x, y, zoom }}>
        <AngelPuppet
          full
          wings={0.4}
          pink={{ x: shift, y: second * -10, hide: !hit }}
          pinkK={[(1 - clamp(k1)) * 40 + second * -26, second * 12]}
          whiteK={hit ? [-10 + p * 12, 6] : [0, 0]}
          parts={{ halo: { hide: true }, whiteFace: { rot: hit ? -2 : 0 } }}
          behind={hit && <InkMap map="ink_burst" box={BURST} amount={lerp(0.05, 0.13, easeOut(prog(t, m, 67.9)))} dot={4} />}
        />
        {/* grand design：設計図の線。ズレた分だけ寸法が入る */}
        {hit && guide > 0 && (
          <svg style={{ position: 'absolute', left: -700, top: -500, width: 1400, height: 1000 }} viewBox="-700 -500 1400 1000" fill="none" stroke={paper} strokeWidth={1.3}>
            <path d={`M ${FACE[0]} -400 V ${lerp(-400, -90, guide)} M ${bx} -400 V ${lerp(-400, -90, guide)}`} strokeDasharray="7 5" />
            <path d={`M ${FACE[0]} -383 H ${lerp(FACE[0], bx, guide)} M ${FACE[0]} -390 v 14 M ${lerp(FACE[0], bx, guide)} -390 v 14`} />
          </svg>
        )}
      </PrintFrame>
      {open < 1 && <div style={{ transform: `scale(${lerp(1, 1.2, open)})` }}><JacketEdge open={open} typography={false} /></div>}
      <Print t={t} at={65.47} out={m} x={0} y={394} size={170} stamp={0.02}>A LITTLE</Print>
      {hit && (
        <>
          <Print t={t} at={m} x={-14 - second * 26} y={352} size={360} color={pink} stamp={0.04} ghosts={[[12, 14, ink]]}>MISPRINT</Print>
          <Print t={t} at={m} x={lerp(0, 26, clamp(k1)) + second * 22} y={lerp(352, 366, clamp(k1))} size={360} outline wear={false} stamp={0.04}>MISPRINT</Print>
        </>
      )}
      <Print t={t} at={66.74} x={-900} y={-300} size={116} align="left" ghosts={[[5, 5, ink]]}>{t < W.grandDesign - 0.02 ? 'IN YOUR\n\n ' : 'IN YOUR\nGRAND\nDESIGN'}</Print>
    </PrintStage>
  );
};

// ---------------------------------------------------------------- 16:9 全面
const Flaw: React.FC<CutProps> = ({ t }) => {
  const drift = prog(t, 68.0, 70.62);
  const p = punch(t, [68.59, 69.74, 70.17], 0.14);
  const s = stepped(t, 68);
  const [fx, fy] = art(1190 + 90, 510);
  const lk = easeOut(prog(t, W.theFlaw - 0.05, W.theFlaw + 0.3));
  // ルーペが寄ってきて「傷」を見つける
  const lx = lerp(fx + 330, fx, lk), ly = lerp(fy - 90, fy, lk);
  return (
    <PrintStage t={t} cam={{ zoom: lerp(1.16, 1.05, easeOut(drift)) + p * 0.02, x: lerp(46, 0, drift), y: lerp(-34, -8, drift) }}>
      <PrintFrame open={1}>
        <AngelPuppet
          full
          parallax={lerp(26, 0, drift)}
          wings={0.35 + Math.sin(s * 2.2) * 0.08}
          pink={{ x: 44, rot: Math.sin(s * 1.7) * 0.5 }}
          parts={{ halo: { rot: Math.sin(s * 2) * 3 } }}
          behind={<InkMap map="ink_burst" box={BURST} amount={lerp(0.06, 0.09, drift)} />}
        />
        <Print t={t} at={W.ifIm} x={COAT_X} y={90} size={86} stamp={0.02} tracking={0.02}>{"IF I'M"}</Print>
        <Print t={t} at={W.theFlaw - 0.2} x={COAT_X - 14} y={226} size={150} color={pink}>THE FLAW</Print>
        <Print t={t} at={W.masterpiece} x={COAT_X} y={362} size={64} stamp={0.03} tracking={0.012}>{t < 69.7 ? 'IN YOUR' : 'IN YOUR MASTERPIECE'}</Print>
        <Loupe x={lx} y={ly} r={134} k={lk} />
        {lk >= 1 && <Pencil t={s} at={W.theFlaw + 0.35} width={5} rough={3} paths={[{ d: `M ${fx + 122} ${fy - 58} L ${fx + 236} ${fy - 118} H ${fx + 420}`, len: 0.2 }]} />}
        <Print t={t} at={W.theFlaw + 0.6} x={fx + 240} y={fy - 156} size={54} kind="mincho" align="left" stamp={0.02}>要修正</Print>
      </PrintFrame>
    </PrintStage>
  );
};

/** 修正液 → 突き破るピンク、の繰り返し。Let me be の完全静止もここ */
const DontFix: React.FC<CutProps> = ({ t }) => {
  const { burst1, burst2, dontFix1, dontFix2, letMeBe } = W;
  const inkBack = lerp(0.1, 0.16, easeOut(prog(t, burst1 - 0.03, burst1 + 0.35))) + 0.06 * easeOut(prog(t, burst2 - 0.03, burst2 + 0.5));
  const over = 0.09 * easeOut(prog(t, burst1 - 0.03, burst1 + 0.4)) + 0.08 * easeOut(prog(t, burst2 - 0.03, burst2 + 0.6));
  const s = stepped(t, dontFix1);
  const p = punch(t, [burst1, burst2, 72.7], 0.13);
  const [jx, jy] = jitter(t, t >= letMeBe ? 0 : 1 + p * 5, 3);
  const push = t >= burst1 - 0.017 ? overshoot(clamp((s - burst1 + 0.05) / 0.25)) : 0;
  const push2 = t >= burst2 - 0.017 ? overshoot(clamp((s - burst2 + 0.05) / 0.25)) : 0;
  const pinkPose = { x: 44 + push * 62 + push2 * 78, y: -push2 * 14, rot: push + push2 * 1.6, scale: 1 + push2 * 0.05 };
  const [fx, fy] = art(1200, 560);
  return (
    <PrintStage t={t} cam={{ zoom: 1.08 + p * 0.035 + (t - 70.6) * 0.03, x: jx + 26, y: jy - 26, rot: p * -0.7 }}>
      <PrintFrame open={1}>
        <AngelPuppet
          full
          wings={0.35 + push * 0.12 + push2 * 0.2}
          pink={pinkPose}
          pinkK={[p * 22, -p * 8]}
          whiteK={[-p * 8, 0]}
          parts={{ whiteFace: { rot: -2 * push - 2 * push2 }, halo: { rot: push2 * 9, y: -push2 * 20 } }}
          behind={<InkMap map="ink_burst" box={BURST} amount={inkBack} />}
          between={(
            <>
              {/* 1回目の修正液は体の上から塗られ、2回目は液の上へピンクが出てくる */}
              <FluidStroke map="fluid_a" amount={easeInOut(prog(t, dontFix1 - 0.05, 71.36))} box={[fx - 330, fy - 200, 1080, 547]} />
              <InkMap map="ink_burst" box={BURST} amount={over * 0.7} />
              <FluidStroke map="fluid_b" amount={easeInOut(prog(t, dontFix2 - 0.12, 72.24))} box={[fx - 250, fy - 330, 1080, 547]} flip />
              <InkMap map="ink_burst" box={[-930, -540, 1920, 1080]} amount={t >= burst2 - 0.05 ? over * 0.82 : 0} />
            </>
          )}
        />
        {/* 液を突き破って出てくる横顔 */}
        {t >= burst1 - 0.017 && !(t >= dontFix2 && t < burst2 - 0.017) && <AngelPuppet parts={{ ...hideAll, pinkBody: { hide: true } }} pink={pinkPose} pinkK={[p * 22, -p * 8]} />}
        <Print t={t} at={dontFix1} out={letMeBe} x={COAT_X - 6} y={86} size={120} kind="hand" boil rot={-4} stamp={0}>{t < 71.1 ? "Don't" : "Don't fix me"}</Print>
        <Print t={t} at={dontFix2} out={letMeBe} x={COAT_X - 6} y={276} size={178} kind="hand" color={pink} boil rot={-3} stamp={0.02} leading={0.84}>{t < 72.3 ? "DON'T\n " : "DON'T\nFIX ME"}</Print>
        <Print t={t} at={letMeBe} x={COAT_X} y={236} size={252} kind="hand" stamp={0} rot={-4} leading={0.8}>{'Let me\nbe'}</Print>
      </PrintFrame>
    </PrintStage>
  );
};

/** Oh-oh-oh：光輪が声の輪になって広がる */
export const HaloRings: React.FC<{ t: number; hits: readonly number[]; x: number; y: number }> = ({ t, hits, x, y }) => (
  <svg style={{ position: 'absolute', left: x - 1000, top: y - 600, width: 2000, height: 1200, overflow: 'visible' }} viewBox="-1000 -600 2000 1200" fill="none">
    {hits.map((h, i) => {
      if (t < h - 0.017) return null;
      const k = easeOut(clamp((stepped(t, h, 15) - h + 0.067) / 0.75));
      return <ellipse key={i} rx={120 + 400 * k} ry={(120 + 400 * k) * 0.32} transform="rotate(-14)" stroke={i % 2 ? pink : paper} strokeWidth={lerp(24, 6, k)} opacity={k >= 1 ? 0 : 1} />;
    })}
  </svg>
);

/** 羽根が散る（白黒） */
export const Feathers: React.FC<{ t: number; from: number; n?: number }> = ({ t, from, n = 16 }) => (
  <svg style={{ position: 'absolute', left: -1000, top: -600, width: 2000, height: 1200, overflow: 'visible' }} viewBox="-1000 -600 2000 1200">
    {Array.from({ length: n }, (_, i) => {
      const age = stepped(t, from) - from + i * 0.23;
      const side = i % 2 ? 1 : -1;
      const x = side * (260 + ((i * 197) % 640)) + Math.sin(age * 2.3 + i) * 46;
      const y = -640 + ((i * 173) % 420) + age * (190 + ((i * 53) % 90));
      const flip = Math.cos(age * 3.1 + i * 1.7);
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${Math.sin(age * 1.9 + i) * 48 + side * 24}) scale(${(0.75 + ((i * 31) % 50) / 80) * (0.25 + 0.75 * Math.abs(flip))} 1)`}>
          <path d="M 0 -72 C 26 -46, 25 20, 6 62 L 9 48 L -4 66 C -24 22, -25 -44, 0 -72 Z" fill={flip > 0 ? ink : paper} stroke={flip > 0 ? '#3d3a3c' : ash} strokeWidth={1.8} />
          <path d="M 0 -60 L 1 88" stroke={flip > 0 ? ash : ink} strokeWidth={2.5} />
        </g>
      );
    })}
  </svg>
);

const chorusTail = (t: number) => {
  const low = level(t, 'low');
  return { low, inkAmount: 0.19 + low * 0.045 + (t - 73.6) * 0.008 };
};

export const HaloCut: React.FC<CutProps & { hits: readonly number[]; second?: boolean }> = ({ t, hits, second }) => {
  const { low, inkAmount } = chorusTail(t);
  const p = punch(t, hits, 0.12);
  const z = (second ? 1.95 : 1.62) + p * 0.05 + (t - hits[0]) * 0.08;
  const [x, y] = art(second ? 1180 : 1090, 560);
  return (
    <PrintStage t={t} cam={{ zoom: z, x: x + (t - hits[0]) * (second ? -26 : 26), y: y + 40, rot: second ? 1.2 : -1.2 }}>
      <PrintFrame open={1}>
        <AngelPuppet
          full
          wings={0.55 + low * 0.35}
          pink={{ x: 184 + p * 14, y: -14, rot: 2.6 + p * 0.8, scale: 1.05 }}
          pinkK={[p * 14, -5]}
          whiteK={[-p * 10, 0]}
          parts={{ whiteFace: { rot: -4 - p * 2 }, halo: { hide: true } }}
          behind={<><InkMap map="ink_burst" box={BURST} amount={inkAmount} dot={6} /><HaloRings t={t} hits={hits} x={-20} y={-345} /></>}
        />
        {hits.map((h, i) => <Print key={h} t={t} at={h} x={(second ? -150 : -190) + i * (second ? 150 : 190)} y={(second ? -12 : 36) - i * 6} size={second ? 112 : 132} kind="hand" stamp={0.05} boil rot={-6 + i * 4} color={i === 2 ? pink : paper}>oh</Print>)}
      </PrintFrame>
    </PrintStage>
  );
};

const Beautiful: React.FC<CutProps> = ({ t }) => {
  const { low, inkAmount } = chorusTail(t);
  const p = punch(t, [74.79, 75.23, 75.5], 0.13);
  return (
    <PrintStage t={t} cam={{ zoom: 1.07 + low * 0.03 + (t - 74.79) * 0.02, y: -26, x: 16, rot: p * 0.5 }}>
      <PrintFrame open={1}>
        <AngelPuppet
          full
          wings={0.5 + low * 0.5}
          pink={{ x: 184 + low * 18, y: -14, rot: 2.6, scale: 1.05 }}
          pinkK={[p * 16, -5]}
          parts={{ whiteFace: { rot: -4 }, halo: { rot: 9 + low * 6, y: -20 - low * 16 } }}
          behind={<InkMap map="ink_burst" box={BURST} amount={inkAmount} />}
        />
        <Feathers t={t} from={74.6} />
        <Print t={t} at={74.68} x={COAT_X - 214} y={44} size={104} kind="hand" stamp={0} boil rot={-6}>{"I'm"}</Print>
        <Print t={t} at={W.beautifully} x={COAT_X} y={150} size={122} ghosts={[[-7, 5, pink]]}>BEAUTIFULLY</Print>
        {/* 1字だけ鏡文字に刷る誤植。直さない */}
        <Print t={t} at={W.wrong2} x={COAT_X} y={320} size={212} color={pink} rot={-3}>WRO<span style={{ display: 'inline-block', transform: 'scaleX(-1)', color: paper }}>N</span>G</Print>
      </PrintFrame>
    </PrintStage>
  );
};

const Belong: React.FC<CutProps> = ({ t }) => {
  const { low, inkAmount } = chorusTail(t);
  if (t < W.thatsWhere - 0.017) return <HaloCut t={t} hits={W.oh2} second />;
  const p = punch(t, [77.02, 77.32], 0.12);
  return (
    <PrintStage t={t} cam={{ zoom: 1.12 + p * 0.04, y: -30, rot: -p * 0.6 }}>
      <PrintFrame open={1}>
        <AngelPuppet full wings={0.7 + low * 0.4} pink={{ x: 190, y: -14, rot: 2.6, scale: 1.05 }} pinkK={[p * 16, -4]} parts={{ whiteFace: { rot: -4 }, halo: { rot: 12, y: -26 } }} behind={<InkMap map="ink_burst" box={BURST} amount={inkAmount} />} />
        <Feathers t={t} from={74.6} />
        <Print t={t} at={W.thatsWhere} x={COAT_X} y={210} size={262} ghosts={[[-9, 7, pink]]}>{"THAT'S"}</Print>
      </PrintFrame>
    </PrintStage>
  );
};

/** 低域抜けのアカペラ：紙もインクも消えて、2つの顔と本人の字だけが残る */
const Acapella: React.FC<CutProps> = ({ t }) => {
  const blink = (t >= 77.985 && t < 78.018) || (t >= 78.31 && t < 78.345);
  const [jx, jy] = jitter(stepped(t, 77.63), 2.5, 8);
  const [x, y] = art(1085, 560);
  if (blink) return <AbsoluteFill style={{ background: ink }} />;
  return (
    <PrintStage t={t} cam={{ zoom: 1.7 - (t - 77.63) * 0.05, x: x + 10, y: y + 78 }} deskColor={ink} grain={0.22}>
      <div style={{ position: 'absolute', left: -1000, top: -700, width: 2000, height: 1500, background: ink }} />
      <AngelPuppet parts={{ ...hideAll, whiteFace: { rot: -4, x: jx, y: jy }, pinkBody: { hide: true } }} pink={{ x: 190 - jx, y: -14 + jy, rot: 2.6 }} />
      <Print t={t} at={77.66} x={24} y={30} size={168} kind="hand" stamp={0} boil rot={-3}>{t < 78.0 ? 'where' : t < 78.32 ? 'I be—' : 'I belong'}</Print>
    </PrintStage>
  );
};

export const Slam: React.FC<CutProps> = ({ t }) => {
  const k = overshoot(clamp((t - W.post + 0.05) / 0.22), 2.4);
  const p = punch(t, [W.post], 0.12);
  return (
    <PrintStage t={t} cam={{ zoom: 1.04 + p * 0.12, y: -14, rot: p * 1.2 }}>
      <PrintFrame open={1}>
        <AngelPuppet full wings={lerp(0.2, 1.15, k)} pink={{ x: 196 + p * 40, y: -14, rot: 2.6, scale: 1.06 }} pinkK={[p * 30, -8]} whiteK={[-p * 18, 4]} parts={{ whiteFace: { rot: -4 }, halo: { rot: 12 + p * 20, y: -30 } }} behind={<InkMap map="ink_burst" box={BURST} amount={0.32} />} />
        <Feathers t={t} from={74.6} n={22} />
      </PrintFrame>
    </PrintStage>
  );
};

export const CUT_VIEW: Record<CutId, React.FC<CutProps>> = {
  wait: Wait, proof: Proof, pose: Pose, perfect: Perfect, peel: Peel, boxes: Boxes, relabel: Relabel, split: Split,
  color: ColorCut, misprint: Misprint, flaw: Flaw, dontfix: DontFix, halo: ({ t }) => <HaloCut t={t} hits={W.oh1} />,
  beautiful: Beautiful, halo2: Belong, acapella: Acapella, slam: Slam,
};

export const NijuMensoProto: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = visualTime(PROTO_FROM + useCurrentFrame() / fps);
  const View = CUT_VIEW[cutAt(t + 0.5 / fps).id];
  return (
    <AbsoluteFill style={{ background: ink }}>
      <View t={t} />
      <PrintAssets />
      <Audio src={asset('audio.wav')} startFrom={Math.round(PROTO_FROM * fps)} />
    </AbsoluteFill>
  );
};

export const NijuMensoCompositions: React.FC = () => (
  <Composition id="NijuMensoProto" component={NijuMensoProto} durationInFrames={PROTO_FRAMES} fps={30} width={1920} height={1080} />
);
