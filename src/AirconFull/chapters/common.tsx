// 章ファイルの共通の骨組み：背景・いまどこ？バッジ・章タイトル・ガイド（BIG/SMALL の切り替え）
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Guide, usePoseTrack, type PoseName } from "../Guide";
import { ChapterTitleCard, NowBadge, PopBackground } from "../parts";
import { BIG, SMALL, mixLayout, smallWindows, smallness, type ChapterProps } from "../lib";
import { POP, POP_HEADING, popScale } from "../theme";

export const ChapterFrame: React.FC<
  ChapterProps & {
    poses: Record<number, PoseName>;
    /** ガイドを小さくする行番号 */
    small: number[];
    /** 行のあとの追加区間（小さいまま延長） */
    smallExtra?: Record<number, number>;
    /** 章タイトルを出す（00章は出さない） */
    title?: boolean;
    /** 中身（ガイドの後ろ） */
    children: React.ReactNode;
    /** ガイドの前に出すもの */
    front?: React.ReactNode;
    /** ガイドを隠す・下へ退場させる区間 [開始, 終了] */
    hideGuide?: [number, number][];
    nowBadge?: boolean;
  }
> = ({ chapter, poses, small, smallExtra, title = true, children, front, hideGuide = [], nowBadge = true }) => {
  const frame = useCurrentFrame();
  const { pose, since } = usePoseTrack(chapter, poses);
  const k = smallness(frame, smallWindows(chapter, small, smallExtra));
  const lay = mixLayout(BIG, SMALL, k);
  const exit = hideGuide.reduce((m, [a, b]) => Math.max(m, smallness(frame, [[a, b]], 14)), 0);
  return (
    <AbsoluteFill>
      <PopBackground />
      {children}
      {exit < 1 ? (
        <Guide chapter={chapter} pose={pose} since={since} x={lay.x} footY={lay.footY} height={lay.height} exit={exit} />
      ) : null}
      {front}
      {nowBadge && chapter.id !== "00" ? <NowBadge id={chapter.id} title={chapter.shortTitle} side={k > 0.5 ? "left" : "right"} /> : null}
      {title ? <ChapterTitleCard id={chapter.id} title={chapter.title} duration={50} /> : null}
    </AbsoluteFill>
  );
};

/** 合言葉バー「吸う → 圧縮 → 放す → 絞る」。active の語だけ yellow で光る */
export const WatchwordBar: React.FC<{ active: number | null; from?: number }> = ({ active, from = 0 }) => {
  const f = useCurrentFrame() - from;
  if (f < 0) return null;
  const words = ["吸う", "圧縮", "放す", "絞る"];
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        width: 1920,
        top: 22,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "6px 22px",
          background: POP.white,
          border: `5px solid ${POP.ink}`,
          borderRadius: 40,
          boxShadow: `6px 6px 0 ${POP.ink}`,
          transform: `scale(${popScale(f)})`,
        }}
      >
        {words.map((w, i) => (
          <React.Fragment key={w}>
            {i ? <span style={{ fontFamily: POP_HEADING, fontSize: 30, color: POP.pink }}>→</span> : null}
            <span
              style={{
                fontFamily: POP_HEADING,
                fontSize: 34,
                padding: "2px 16px",
                borderRadius: 18,
                color: POP.ink,
                background: active === i ? POP.yellow : "transparent",
                border: `4px solid ${active === i ? POP.ink : "transparent"}`,
                opacity: f >= i * 6 ? 1 : 0,
                transform: `scale(${active === i ? 1.12 : popScale(f, i * 6)})`,
              }}
            >
              {w}
            </span>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
