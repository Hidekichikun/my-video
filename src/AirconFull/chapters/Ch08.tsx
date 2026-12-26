// 08 思い出しクイズ＆まとめ
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame } from "./common";
import { Gate, Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, PopTitle, Stamp } from "../parts";
import { KeywordIcon, type IconName } from "../parts/icons";
import { HeatPumpLoop } from "../diagrams/HeatPumpLoop";
import { TempCompareCard } from "../diagrams/TempCompareCard";
import { QuizCountdown } from "../diagrams/Ch07Ch08Diagrams";
import { POP, POP_HEADING, clamp, popScale } from "../theme";

const ALL: IconName[] = ["heat", "refrigerant", "compressor", "valve", "fourway", "drop", "inverter", "cop"];

/** 08-08〜10：ループの両側にアイコン8個 */
const RING: [number, number][] = [
  [500, 230],
  [500, 420],
  [500, 610],
  [500, 790],
  [1730, 230],
  [1730, 420],
  [1730, 610],
  [1730, 790],
];

const Answer: React.FC<{ text: string; ok: boolean }> = ({ text, ok }) => (
  <>
    <BadgeAt x={1250} y={250} tone={ok ? "ok" : "ng"} size={84} angle={-3}>
      {text}
    </BadgeAt>
    <Stamp kind={ok ? "o" : "x"} x={1700} y={250} size={170} delay={10} />
  </>
);

export const Ch08: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const len = (id: string) => chapter.lines.find((l) => l.id === id)!.durationInFrames;
  const s8 = s("08-08");
  const s11 = s("08-11");
  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "talk", 2: "wonder", 3: "point", 4: "wonder", 5: "point", 6: "wonder", 7: "point", 8: "talk", 9: "point", 10: "point", 11: "talk", 12: "talk", 13: "point" }}
      small={[8, 9, 10]}
    >
      {/* 08-01：Q1〜Q3 */}
      <Show frame={frame} from={50} to={s("08-02")}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 900 + i * 330 - 110,
              top: 320,
              width: 220,
              height: 220,
              borderRadius: "50%",
              background: POP.cyan,
              border: `8px solid ${POP.ink}`,
              boxShadow: `8px 8px 0 ${POP.ink}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: POP_HEADING,
              fontSize: 96,
              color: POP.ink,
              opacity: frame - 50 >= i * 6 ? 1 : 0,
              transform: `scale(${popScale(frame - 50, i * 6)}) rotate(${(i - 1) * 4}deg)`,
            }}
          >
            Q{i + 1}
          </div>
        ))}
        <BadgeAt x={1230} y={680} tone="meaning" size={52} angle={-2} delay={30}>
          全3問・考える時間つき
        </BadgeAt>
      </Show>
      {/* Q1 */}
      <Show frame={frame} from={s("08-02")} to={s("08-03")}>
        <QuizCountdown q={1} question={"40℃の外の空気で、\n何かを冷やせる？"} icons={["heat", "refrigerant"]} countFrom={len("08-02") + 6} />
      </Show>
      <Show frame={frame} from={s("08-03")} to={s("08-04")}>
        <Answer text="できる！" ok />
        <TempCompareCard
          left={{ label: "冷媒", value: 80 }}
          right={{ label: "外", value: 40, delay: 4 }}
          arrow="l2r"
          arrowFrom={16}
          arrowLabel="40℃も涼しい風"
          leftX={1000}
          rightX={1520}
          y={590}
          w={300}
          h={230}
        />
      </Show>
      {/* Q2 */}
      <Show frame={frame} from={s("08-04")} to={s("08-05")}>
        <QuizCountdown q={2} question={"暖房にすると、\n圧縮機は逆回転する？"} icons={["compressor"]} countFrom={len("08-04") + 6} />
      </Show>
      <Show frame={frame} from={s("08-05")} to={s("08-06")}>
        <Answer text="しない！" ok={false} />
        <div style={{ position: "absolute", left: 820, top: 470 }}>
          <KeywordIcon name="fourway" size={230} showLabel spin={interpolate(frame - s("08-05"), [30, 42], [0, 1], clamp)} />
        </div>
        <BadgeAt x={1400} y={580} tone="term" size={44} angle={2} delay={24}>
          四方弁が 行き先を切り替える
        </BadgeAt>
      </Show>
      {/* Q3 */}
      <Show frame={frame} from={s("08-06")} to={s("08-07")}>
        <QuizCountdown q={3} question={"ドレンホースの水は、\nもともとどこにあった？"} icons={["drop"]} countFrom={len("08-06") + 6} />
      </Show>
      <Show frame={frame} from={s("08-07")} to={s8}>
        <Answer text="部屋の空気の中！" ok />
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {/* フィンに水滴が育つ縮小図 */}
          <g transform="translate(860 430)">
            <rect x={0} y={0} width={340} height={260} rx={26} fill={POP.white} stroke={POP.ink} strokeWidth={6} />
            {Array.from({ length: 9 }, (_, i) => (
              <path key={i} d={`M ${34 + i * 34} 24 V 236`} stroke="#B8B8C0" strokeWidth={5} />
            ))}
            {Array.from({ length: 8 }, (_, i) => {
              const g = interpolate(frame - s("08-07"), [10 + i * 5, 40 + i * 5], [0, 1], clamp);
              return (
                <g key={i} transform={`translate(${50 + (i % 4) * 75} ${70 + Math.floor(i / 4) * 110}) scale(${g * 1.6})`}>
                  <path d="M 0 -14 C 6 -6, 10 0, 10 5 A 10 10 0 0 1 -10 5 C -10 0, -6 -6, 0 -14 Z" fill="#7FD6F5" stroke={POP.ink} strokeWidth={3} />
                </g>
              );
            })}
          </g>
        </svg>
        <BadgeAt x={1490} y={560} tone="meaning" size={40} angle={2} delay={20}>
          水蒸気 → フィンで水に
        </BadgeAt>
      </Show>
      {/* 08-08〜10：まとめ（ループの縮小＋アイコン8個） */}
      <Gate frame={frame} from={s8} to={s11}>
        <HeatPumpLoop
          mode="cool"
          x={360}
          y={90}
          scale={0.7}
          flowFrom={s8}
          tempsFrom={s8}
          heatArrowsFrom={s8 + 10}
          focus={frame >= s("08-09") ? "hx" : null}
          focusFrom={s("08-09")}
          namesFrom={s("08-09")}
          pressureFrom={s("08-10") + 6}
          roomTemp="30℃"
          outTemp="40℃"
        />
        {ALL.map((n, i) => (
          <div key={n} style={{ position: "absolute", left: RING[i][0] - 60, top: RING[i][1] - 60 }}>
            <KeywordIcon name={n} size={120} delay={s8 + i * 6} />
          </div>
        ))}
      </Gate>
      <Show frame={frame} from={s("08-09")} to={s11}>
        <BadgeAt x={800} y={800} tone="term" size={40} angle={-2} delay={10}>
          蒸発で積む
        </BadgeAt>
        <BadgeAt x={1420} y={800} tone="note" size={40} angle={2} delay={24}>
          凝縮で降ろす
        </BadgeAt>
      </Show>
      <Show frame={frame} from={s("08-10")} to={s11}>
        <BadgeAt x={1110} y={150} tone="meaning" size={56} angle={-2} delay={8}>
          カギは圧力
        </BadgeAt>
      </Show>
      {/* 08-11：冒頭のナゾの回収 */}
      <Show frame={frame} from={s11} to={s("08-12")}>
        <TempCompareCard
          left={{ label: "部屋", value: 30 }}
          right={{ label: "外", value: 40, delay: 4 }}
          arrow="l2r"
          arrowFrom={30}
          arrowLabel="冷媒80℃で運ぶ"
          stamp={{ kind: "o", at: 50 }}
          y={400}
        />
        <BadgeAt x={1240} y={772} tone="meaning" size={46} angle={-2} delay={60}>
          外より熱くしてから捨てる
        </BadgeAt>
      </Show>
      {/* 08-12：アイコンが一斉に跳ねる */}
      <Show frame={frame} from={s("08-12")} to={s("08-13")}>
        {ALL.map((n, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const t = frame - s("08-12");
          const jump = Math.abs(Math.sin((t - i * 3) / 7)) * 30;
          return (
            <div key={n} style={{ position: "absolute", left: 760 + col * 260, top: 200 + row * 300 - jump }}>
              <KeywordIcon name={n} size={190} showLabel delay={i * 3} glow={interpolate((t + i * 4) % 40, [0, 8, 16], [0, 1, 0], clamp)} />
            </div>
          );
        })}
      </Show>
      {/* 08-13：ありがとうございました */}
      <Show frame={frame} from={s("08-13")} to={end}>
        <PopTitle size={96} style={{ left: 620, width: 1260, top: 300 }}>
          ありがとうございました！
        </PopTitle>
        <BadgeAt x={1250} y={560} tone="term" size={48} angle={2} delay={14}>
          冷媒の旅を思い出してね
        </BadgeAt>
      </Show>
    </ChapterFrame>
  );
};
