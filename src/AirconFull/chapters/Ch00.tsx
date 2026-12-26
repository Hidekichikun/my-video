// 00 オープニング：部屋30℃・外40℃のナゾ
import React from "react";
import { useCurrentFrame } from "remotion";
import { ChapterFrame } from "./common";
import { Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, IconCallout, PopBadge, PopTitle } from "../parts";
import { BoltPath, IconArt } from "../parts/icons";
import { IndoorUnitArt, OutdoorUnitArt } from "../parts/art";
import { TempCompareCard } from "../diagrams/TempCompareCard";
import { POP, POP_HEADING, popScale } from "../theme";

const TOPICS = [
  { label: "冷房", color: POP.cyan, art: "snow" },
  { label: "暖房", color: POP.red, art: "sun" },
  { label: "ドライ", color: "#9FE0F5", art: "drop" },
  { label: "電気代", color: POP.yellow, art: "bolt" },
] as const;

const TopicCard: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame() - i * 6;
  const t = TOPICS[i];
  return (
    <div
      style={{
        position: "absolute",
        left: 680 + i * 290,
        top: 610,
        width: 260,
        height: 190,
        boxSizing: "border-box",
        background: POP.white,
        border: `6px solid ${POP.ink}`,
        borderRadius: 26,
        boxShadow: `8px 8px 0 ${POP.ink}`,
        overflow: "hidden",
        opacity: f >= 0 ? 1 : 0,
        transform: `scale(${popScale(f)}) rotate(${i % 2 ? 2 : -2}deg)`,
      }}
    >
      <div style={{ height: 118, background: t.color, borderBottom: `6px solid ${POP.ink}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={100} height={100} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
          {t.art === "snow" ? (
            [0, 60, 120].map((a) => (
              <g key={a} transform={`rotate(${a} 50 50)`}>
                <path d="M 50 12 V 88 M 38 20 L 50 32 L 62 20 M 38 80 L 50 68 L 62 80" fill="none" stroke={POP.ink} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
                <path d="M 50 12 V 88 M 38 20 L 50 32 L 62 20 M 38 80 L 50 68 L 62 80" fill="none" stroke={POP.white} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ))
          ) : t.art === "sun" ? (
            <g>
              {Array.from({ length: 8 }, (_, k) => (
                <path key={k} d="M 50 6 V 20" stroke={POP.ink} strokeWidth={7} strokeLinecap="round" transform={`rotate(${k * 45} 50 50)`} />
              ))}
              <circle cx={50} cy={50} r={24} fill={POP.yellow} stroke={POP.ink} strokeWidth={6} />
            </g>
          ) : t.art === "drop" ? (
            <IconArt name="drop" />
          ) : (
            <BoltPath x={26} y={8} s={2.1} />
          )}
        </svg>
      </div>
      <div style={{ height: 60, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POP_HEADING, fontSize: 42, color: POP.ink }}>{t.label}</div>
    </div>
  );
};

export const Ch00: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const s1 = s("00-01");
  const s2 = s("00-02");
  const s4 = s("00-04");
  const s6 = s("00-06");
  const s7 = s("00-07");
  const r = (n: number) => n - s1;
  const after4 = frame >= s4;
  return (
    <ChapterFrame chapter={chapter} poses={{ 1: "talk", 3: "point", 4: "wonder", 6: "talk", 7: "point" }} small={[]} title={false}>
      {/* 00-01〜00-05：部屋30℃ と 外40℃ */}
      <Show frame={frame} from={s1} to={s6}>
        <TempCompareCard
          left={{ label: "部屋", value: 30, countFrom: 18 }}
          right={{ label: "外", value: 40, countFrom: 18, delay: 8 }}
          arrow={after4 ? "l2r" : frame >= s2 ? "r2l" : "none"}
          arrowFrom={after4 ? r(s4) + 30 : r(s2) + 12}
          arrowMax={after4 ? 0.55 : 1}
          arrowColor={after4 ? POP.pink : undefined}
          arrowLabel={after4 ? "部屋の熱を…" : "窓を開けると"}
          questionFrom={after4 ? r(s4) + 52 : undefined}
          y={400}
        />
        {/* 00-04：室内機と室外機 */}
        {after4 ? (
          <>
            <Show frame={frame - s1} from={r(s4)}>
              <div style={{ position: "absolute", left: 930 - 140, top: 108, transform: `scale(${popScale(frame - s4)})` }}>
                <IndoorUnitArt w={280} blow={1} />
              </div>
              <div style={{ position: "absolute", left: 1640, top: 580, transform: `scale(${popScale(frame - s4 - 6)})` }}>
                <OutdoorUnitArt w={200} spin={frame * 8} />
              </div>
            </Show>
          </>
        ) : null}
      </Show>
      <Show frame={frame} from={s("00-03")} to={s4}>
        <BadgeAt x={1240} y={720} tone="meaning" size={58} angle={-2}>
          熱は 熱い → 冷たい へ
        </BadgeAt>
        <IconCallout name="heat" x={1240} y={135} size={120} hold={70} />
      </Show>
      <Show frame={frame} from={s4} to={s6}>
        <BadgeAt x={1150} y={730} tone="note" size={56} angle={2} delay={20}>
          なのに 30℃ → 40℃ ？
        </BadgeAt>
      </Show>
      {/* 00-06：今日わかること */}
      <Show frame={frame} from={s6} to={end}>
        <BadgeAt x={1250} y={frame >= s7 ? 520 : 420} tone="term" size={52} angle={-2} still={frame >= s7}>
          今日わかること
        </BadgeAt>
        {[0, 1, 2, 3].map((i) => (
          <TopicCard key={i} i={i} />
        ))}
      </Show>
      {/* 00-07：タイトル */}
      <Show frame={frame} from={s7} to={end}>
        <PopTitle size={110} style={{ left: 640, width: 1220, top: 150 }}>
          エアコンの仕組み
        </PopTitle>
        <div style={{ position: "absolute", left: 640, width: 1220, top: 330, textAlign: "center" }}>
          <PopBadge tone="meaning" size={44} angle={2} delay={10}>
            急に詳しくなる9分
          </PopBadge>
        </div>
      </Show>
    </ChapterFrame>
  );
};
