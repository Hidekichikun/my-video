import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, Img, staticFile } from 'remotion';
import { asset, PALETTE } from './PrintStage';

// 画面の中の「印刷物」としての歌詞。
//   mincho … 日本語＝明朝活字 ／ gothic … 英語＝太ゴシック ／ hand / handjp … 本人の言葉＝手書き（英語 / 日本語）
// ステージ座標に置くので、紙と一緒に動く・切れる・ズレる。

export type TypeKind = 'mincho' | 'gothic' | 'hand' | 'handjp';
const FAMILY: Record<TypeKind, string> = { mincho: 'NM-Mincho', gothic: 'NM-Gothic', hand: 'NM-Hand', handjp: 'NM-HandJP' };
const FILES: [string, string][] = [
  ['NM-Mincho', 'fonts/ShipporiMincho-SemiBold.ttf'],
  ['NM-Gothic', 'niju-menso/fonts/Anton.woff2'],
  ['NM-Hand', 'niju-menso/fonts/CoveredByYourGrace.woff2'],
  ['NM-HandJP', 'fonts/OtsutomeFont_Ver3_16.ttf'],
];

let loading: Promise<void> | undefined;
const loadFonts = () => {
  loading = loading ?? Promise.all(FILES.map(async ([name, file]) => {
    const f = await new FontFace(name, `url("${staticFile(file)}")`).load();
    document.fonts.add(f);
  })).then(() => undefined);
  return loading;
};

/** フォントとかすれマスクを読み終えるまで描画を待たせる */
export const PrintAssets: React.FC = () => {
  const [handle] = useState(() => delayRender('二重面相のフォント'));
  useEffect(() => {
    loadFonts().then(() => continueRender(handle)).catch((e) => { console.error(e); continueRender(handle); });
  }, [handle]);
  // CSS の mask-image は Remotion が待たないので、同じ画像を Img で先に読ませておく
  return <Img src={asset('tex/wear.png')} style={{ position: 'absolute', width: 4, height: 4, opacity: 0.001 }} />;
};

export type PrintProps = {
  t: number;
  at: number;
  out?: number;
  x: number;
  y: number;
  size: number;
  kind?: TypeKind;
  color?: string;
  align?: 'left' | 'center' | 'right';
  rot?: number;
  skew?: number;
  vertical?: boolean;
  tracking?: number;
  leading?: number;
  /** 版ズレした別の版 [dx, dy, 色] */
  ghosts?: [number, number, string][];
  /** 刷った瞬間の沈み込み */
  stamp?: number;
  /** インクのかすれ。手書きは細くて字が欠けるので既定で入れない */
  wear?: boolean;
  /** 手書きの線の揺れ */
  boil?: boolean;
  opacity?: number;
  outline?: boolean;
  children: React.ReactNode;
};

export const Print: React.FC<PrintProps> = ({ t, at, out = 1e9, x, y, size, kind = 'gothic', color = PALETTE.paper, align = 'center', rot = 0, skew = 0, vertical, tracking, leading, ghosts = [], stamp = 0.1, wear = !kind.startsWith('hand'), boil, opacity = 1, outline, children }) => {
  if (t < at - 0.017 || t >= out - 0.017) return null;
  const k = 1 + stamp * Math.exp(-Math.max(0, t - at) / 0.035);
  const wobble = boil ? (Math.floor(t * 6) % 3) - 1 : 0;
  const mask = wear ? `url("${asset('tex/wear.png')}")` : undefined;
  const base: React.CSSProperties = {
    fontFamily: FAMILY[kind], fontSize: size, lineHeight: leading ?? (kind === 'gothic' ? 1.04 : kind === 'hand' ? 0.86 : 1.35),
    letterSpacing: `${tracking ?? (kind === 'mincho' ? 0.08 : 0)}em`, whiteSpace: 'pre', textAlign: align,
    writingMode: vertical ? 'vertical-rl' : undefined, fontFeatureSettings: vertical ? '"vert"' : undefined,
  };
  const shift = align === 'center' ? '-50%' : align === 'right' ? '-100%' : '0%';
  return (
    <div style={{ position: 'absolute', left: x, top: y, opacity, transform: `translate(${shift}, -50%) rotate(${rot + wobble * 0.35}deg) skewX(${skew + wobble * 0.5}deg) scale(${k})`, width: 'max-content' }}>
      {ghosts.map(([dx, dy, c], i) => (
        <div key={i} style={{ ...base, position: 'absolute', left: dx, top: dy, color: c }}>{children}</div>
      ))}
      <div style={{ ...base, position: 'relative', color: outline ? 'transparent' : color, WebkitTextStroke: outline ? `${Math.max(2, size * 0.014)}px ${color}` : undefined, maskImage: mask, WebkitMaskImage: mask, maskSize: '1024px', WebkitMaskSize: '1024px' }}>{children}</div>
    </div>
  );
};
