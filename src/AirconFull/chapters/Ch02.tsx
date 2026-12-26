// 02 熱を運ぶワザ：気化熱と圧力
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame } from "./common";
import { Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, NoteBadge, TermPair } from "../parts";
import { KeywordIcon } from "../parts/icons";
import { GaugeArt, TruckArt } from "../parts/art";
import { BoilingElevator, EvaporationScene, PotPanels } from "../diagrams/Ch02Diagrams";
import { POP, POP_HEADING, clamp, popScale } from "../theme";

export const Ch02: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const s8 = s("02-08");
  const s10 = s("02-10");
  const level = interpolate(
    frame,
    [s("02-11"), s("02-11") + 16, s("02-12"), s("02-12") + 24, s("02-13"), s("02-13") + 24],
    [1, 1, 1, 2, 2, 3],
    clamp,
  );
  const shrink = interpolate(frame, [s10, s10 + 16], [0, 1], clamp);
  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "wonder", 2: "talk", 4: "point", 5: "talk", 6: "point", 7: "talk", 10: "point", 11: "talk", 13: "point", 14: "point" }}
      small={[2, 3, 8, 9, 10, 11, 12, 13]}
    >
      {/* 02-01：冷媒はどうやって熱を運ぶ？ */}
      <Show frame={frame} from={50} to={s("02-02")}>
        <div style={{ position: "absolute", left: 1000, top: 270 }}>
          <KeywordIcon name="refrigerant" size={280} showLabel />
        </div>
        <div
          style={{
            position: "absolute",
            left: 1330,
            top: 230,
            fontFamily: POP_HEADING,
            fontSize: 220,
            color: POP.yellow,
            WebkitTextStroke: `12px ${POP.ink}`,
            paintOrder: "stroke",
            textShadow: `8px 8px 0 ${POP.pink}`,
            transform: `rotate(${Math.sin(frame / 5) * 8}deg) scale(${popScale(frame - 60)})`,
            opacity: frame >= 60 ? 1 : 0,
          }}
        >
          ？
        </div>
      </Show>
      {/* 02-02〜03：アルコール綿・打ち水 */}
      <Show frame={frame} from={s("02-02")} to={s("02-03")}>
        <EvaporationScene scene="swab" />
      </Show>
      <Show frame={frame} from={s("02-03")} to={s("02-04")}>
        <EvaporationScene scene="uchimizu" />
      </Show>
      {/* 02-04〜05：気化熱・凝縮熱 */}
      <Show frame={frame} from={s("02-04")} to={s("02-06")}>
        <TermPair term="気化熱" meaning="蒸発で奪う熱" x={1240} y={330} size={58} meaningDelay={14} />
      </Show>
      <Show frame={frame} from={s("02-05")} to={s("02-06")}>
        <TermPair term="凝縮熱" meaning="液体に戻るとき渡す熱" x={1240} y={600} size={54} meaningDelay={16} termTone="note" />
      </Show>
      {/* 02-06：積む・降ろす */}
      <Show frame={frame} from={s("02-06")} to={s("02-07")}>
        <div style={{ position: "absolute", left: 1250 - 250, top: 160, transform: `translateX(${interpolate(frame - s("02-06"), [0, 140], [-60, 60], clamp)}px)` }}>
          <TruckArt w={500} t={frame} load={interpolate(frame - s("02-06"), [10, 50, 90, 130], [0, 1, 1, 0], clamp)} />
        </div>
        <TermPair term="蒸発" meaning="熱を積む" x={1240} y={560} size={50} meaningDelay={10} />
        <TermPair term="凝縮" meaning="熱を降ろす" x={1240} y={730} size={50} meaningDelay={10} termTone="note" />
      </Show>
      {/* 02-07：圧力 */}
      <Show frame={frame} from={s("02-07")} to={s8}>
        <div style={{ position: "absolute", left: 1250 - 180, top: 190, transform: `scale(${popScale(frame - s("02-07"))})` }}>
          <GaugeArt size={360} v={0.3 + 0.5 * Math.abs(Math.sin((frame - s("02-07")) / 14))} />
        </div>
        <BadgeAt x={1250} y={680} tone="term" size={80} angle={-3} delay={8}>
          もう一つのワザ：圧力
        </BadgeAt>
      </Show>
      {/* 02-08〜13：鍋の2コマ → 沸騰温度エレベーター */}
      <Show frame={frame} from={s8} to={s("02-14")}>
        <PotPanels showRight={s("02-09") - s8} shrink={shrink} />
      </Show>
      <Show frame={frame} from={s10} to={s("02-14")}>
        <BoilingElevator level={level} show40={s("02-13") - s10 + 30} x={1060} />
        <BadgeAt x={680} y={660} tone="meaning" size={40} angle={-2} delay={12}>
          圧力で沸騰温度が変わる
        </BadgeAt>
      </Show>
      <Show frame={frame} from={s("02-11")} to={s("02-14")}>
        <NoteBadge text="R32・飽和温度の例" x={440} y={120} corner="tl" size={32} />
      </Show>
      {/* 02-14：まとめ */}
      <Show frame={frame} from={s("02-14")} to={end}>
        <BadgeAt x={1240} y={330} tone="term" size={62} angle={-2}>
          圧力↓ → 低い温度で沸く
        </BadgeAt>
        <BadgeAt x={1240} y={600} tone="note" size={62} angle={2} delay={30}>
          圧力↑ → 高い温度で液体に
        </BadgeAt>
      </Show>
    </ChapterFrame>
  );
};
