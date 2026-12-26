import React from "react";
import { Audio, interpolate, Sequence, staticFile } from "remotion";
import { ALL_LINES, FPS, TIMELINE } from "../Aircon/data/timeline";

/**
 * BGM：「Find You Again（inst）」をループする。
 * 曲は 319.2 秒だが、305.5 秒で自然に無音になる（そのあとは大きめのコーダ）。
 * そこで 0〜305.5 秒だけを使い、無音の切れ目で頭からもう一度つなぐ（つなぎ目が目立たない）。
 * ナレーションをはっきり聞かせるため、全体を 0.09〜0.11 の小さな音量にする。
 */
type Track = { file: string; sec: number; gain: number };
export const PLAYLIST: Track[] = [
  { file: "music/pyramid/find-you-again-inst.mp3", sec: 305.5, gain: 1 },
];

export const BGM_SETTINGS = {
  /** ナレーション中の音量 */
  ducked: 0.09,
  /** 行の間・演出の間の音量 */
  open: 0.11,
  /** ナレーションの前後で音量を戻すまでのフレーム */
  ramp: 14,
  /** ループのつなぎ（短いクロスフェード） */
  crossfade: 24,
  /** 動画の頭のフェードイン */
  startFade: 36,
  /** 動画の終わりのフェードアウト */
  endFade: 90,
};

const SPEECH = ALL_LINES.map((l) => [l.from, l.from + l.durationInFrames] as const);
const duckAt = (f: number) => {
  let near = Infinity;
  for (const [a, b] of SPEECH) {
    if (f >= a && f <= b) return BGM_SETTINGS.ducked;
    near = Math.min(near, Math.abs(f - a), Math.abs(f - b));
  }
  return interpolate(near, [0, BGM_SETTINGS.ramp], [BGM_SETTINGS.ducked, BGM_SETTINGS.open], {
    extrapolateRight: "clamp",
  });
};

const PARTS: { from: number; length: number; track: Track; first: boolean; last: boolean }[] = [];
{
  let cursor = 0;
  let i = 0;
  const total = TIMELINE.totalFrames;
  while (cursor < total) {
    const track = PLAYLIST[i % PLAYLIST.length];
    const natural = Math.round(track.sec * FPS);
    const last = cursor + natural >= total;
    PARTS.push({ from: cursor, length: last ? total - cursor : natural, track, first: i === 0, last });
    cursor += natural - BGM_SETTINGS.crossfade;
    i++;
  }
}

const Part: React.FC<(typeof PARTS)[number]> = ({ from, length, track, first, last }) => (
  <Sequence from={from} durationInFrames={length} layout="none">
    <Audio
      src={staticFile(track.file)}
      volume={(f) => {
        const fadeIn = interpolate(
          f,
          [0, first ? BGM_SETTINGS.startFade : BGM_SETTINGS.crossfade],
          [0, 1],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        );
        const fadeOut = interpolate(
          f,
          [length - (last ? BGM_SETTINGS.endFade : BGM_SETTINGS.crossfade), length],
          [1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
        );
        return duckAt(from + f) * track.gain * fadeIn * fadeOut;
      }}
    />
  </Sequence>
);

export const AirconBgm: React.FC = () => (
  <>
    {PARTS.map((p) => (
      <Part key={p.from} {...p} />
    ))}
  </>
);
