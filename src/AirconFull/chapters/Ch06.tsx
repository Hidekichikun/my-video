// 06 インバーターと省エネの真実
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame } from "./common";
import { Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, IconCallout } from "../parts";
import { MeterArt, SpeedoArt } from "../parts/art";
import { ExperimentCard, InverterPowerGraph, OutingSlider } from "../diagrams/Ch06Diagrams";
import { POP, POP_HEADING, clamp, popScale } from "../theme";

const ChoiceCard: React.FC<{ x: number; label: string; color: string; delay: number }> = ({ x, label, color, delay }) => {
  const f = useCurrentFrame() - delay;
  return (
    <div
      style={{
        position: "absolute",
        left: x - 230,
        top: 290,
        width: 460,
        height: 280,
        boxSizing: "border-box",
        background: color,
        border: `6px solid ${POP.ink}`,
        borderRadius: 30,
        boxShadow: `10px 10px 0 ${POP.ink}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: POP_HEADING,
        fontSize: 60,
        color: POP.ink,
        opacity: f >= 0 ? 1 : 0,
        transform: `scale(${popScale(f)}) rotate(${x < 1250 ? -2 : 2}deg)`,
      }}
    >
      {label}
    </div>
  );
};

export const Ch06: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const s2 = s("06-02");
  const s7 = s("06-07");
  const s12 = s("06-12");
  const pos = interpolate(frame, [s12 + 10, s12 + 40, s("06-13"), s("06-13") + 40], [0.05, 0.22, 0.22, 0.88], clamp);
  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "talk", 2: "talk", 3: "point", 4: "talk", 6: "wonder", 7: "point", 8: "talk", 10: "talk", 11: "point", 12: "talk", 14: "point" }}
      small={[2, 3, 4, 5, 7, 8, 9, 12, 13]}
    >
      {/* 06-01：電気メーター */}
      <Show frame={frame} from={50} to={s2}>
        <div style={{ position: "absolute", left: 1250 - 160, top: 210, transform: `scale(${popScale(frame - 50)})` }}>
          <MeterArt size={320} spin={frame * 4} />
        </div>
        <BadgeAt x={1250} y={160} tone="meaning" size={50} angle={-2} delay={56}>
          気になる電気代
        </BadgeAt>
      </Show>
      {/* 06-02〜05：一定速とインバーター */}
      <Show frame={frame} from={s2} to={s("06-06")}>
        <InverterPowerGraph variant="control" drawFrom={8} secondFrom={s("06-03") - s2 + 6} arrowsFrom={s("06-04") - s2 + 10} />
      </Show>
      <Show frame={frame} from={s("06-03")} to={s("06-04")}>
        <IconCallout name="inverter" x={1740} y={420} size={140} hold={70} />
      </Show>
      <Show frame={frame} from={s("06-05")} to={s("06-06")}>
        <div
          style={{
            position: "absolute",
            left: 1380,
            top: 360,
            width: 420,
            height: 290,
            boxSizing: "border-box",
            background: POP.white,
            border: `6px solid ${POP.ink}`,
            borderRadius: 26,
            boxShadow: `8px 8px 0 ${POP.ink}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            transform: `scale(${popScale(frame - s("06-05"))})`,
          }}
        >
          <SpeedoArt w={280} v={interpolate(frame - s("06-05"), [10, 90], [0.85, 0.35], clamp)} />
          <div style={{ fontFamily: POP_HEADING, fontSize: 32, color: POP.ink }}>アクセルをゆるめる</div>
        </div>
      </Show>
      {/* 06-06：どちらがお得？ */}
      <Show frame={frame} from={s("06-06")} to={s7}>
        <ChoiceCard x={970} label="つけっぱなし" color={POP.green} delay={0} />
        <ChoiceCard x={1530} label="こまめに消す" color={POP.pink} delay={8} />
        <div
          style={{
            position: "absolute",
            left: 1250 - 60,
            top: 330,
            fontFamily: POP_HEADING,
            fontSize: 150,
            color: POP.yellow,
            WebkitTextStroke: `10px ${POP.ink}`,
            paintOrder: "stroke",
            transform: `rotate(${Math.sin(frame / 5) * 8}deg) scale(${popScale(frame - s("06-06") - 16)})`,
            opacity: frame - s("06-06") >= 16 ? 1 : 0,
          }}
        >
          ？
        </div>
      </Show>
      {/* 06-07〜09：面積で比べる（模式図） */}
      <Show frame={frame} from={s7} to={s("06-10")}>
        <InverterPowerGraph
          variant="area"
          drawFrom={4}
          secondFrom={20}
          shadeFrom={chapter.lines.find((l) => l.id === "06-07")!.durationInFrames - 10}
          restartFrom={s("06-08") - s7 + 10}
          offFrom={s("06-09") - s7 + 10}
        />
        <BadgeAt x={900} y={300} tone="meaning" size={44} angle={-2} delay={50}>
          見るのは山の高さより面積
        </BadgeAt>
      </Show>
      {/* 06-10〜11：大阪の実験 */}
      <Show frame={frame} from={s("06-10")} to={s12}>
        <ExperimentCard resultFrom={s("06-11") - s("06-10") + 10} />
      </Show>
      {/* 06-12〜13：外出時間のスライダー */}
      <Show frame={frame} from={s12} to={s("06-14")}>
        <OutingSlider pos={pos} />
      </Show>
      {/* 06-14：「30分」は全国共通ではない */}
      <Show frame={frame} from={s("06-14")} to={end}>
        <BadgeAt x={1250} y={250} tone="note" size={60} angle={-2}>
          「30分」は全国共通ではない
        </BadgeAt>
        <BadgeAt x={1250} y={410} tone="white" size={40} angle={2} delay={20}>
          家・時間帯・機種で変わる
        </BadgeAt>
        <OutingSlider pos={0.5} wobble={1} x0={760} x1={1760} y={640} tags={false} />
      </Show>
    </ChapterFrame>
  );
};
