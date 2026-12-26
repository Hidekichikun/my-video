// 07 冷媒の進化と環境問題
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame } from "./common";
import { Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, IconCallout, NoteBadge } from "../parts";
import { KeywordIcon } from "../parts/icons";
import { CylinderArt, GlobeArt } from "../parts/art";
import { LeakArt, OdpGwpMeters, RefrigerantBarChart } from "../diagrams/Ch07Ch08Diagrams";
import { POP, clamp, popScale } from "../theme";

/** 07-10：冷媒の粒が回収ボンベへ戻る */
const Recover: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{ position: "absolute", left: 1250 - 100, top: 330, transform: `scale(${popScale(f)})` }}>
        <CylinderArt w={200} fill={interpolate(f, [10, 140], [0.15, 0.7], clamp)} />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {Array.from({ length: 8 }, (_, i) => {
          const p = ((f * 1.1 + i * 12) % 96) / 96;
          const x = 760 + p * 470;
          const y = 520 - Math.sin(p * Math.PI) * 180 - 120 * p;
          return <circle key={i} cx={x} cy={y} r={13} fill={POP.cyan} stroke={POP.ink} strokeWidth={4} opacity={interpolate(p, [0, 0.1, 0.85, 1], [0, 1, 1, 0])} />;
        })}
      </svg>
    </>
  );
};

export const Ch07: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const s4 = s("07-04");
  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "talk", 3: "point", 4: "talk", 7: "point", 9: "talk", 10: "point" }}
      small={[4, 5, 6, 7, 8]}
    >
      {/* 07-01：地球と冷媒 */}
      <Show frame={frame} from={50} to={s("07-02")}>
        <div style={{ position: "absolute", left: 880, top: 260, transform: `scale(${popScale(frame - 50)})` }}>
          <GlobeArt size={320} />
        </div>
        <div style={{ position: "absolute", left: 1350, top: 300 }}>
          <KeywordIcon name="refrigerant" size={240} showLabel delay={58} />
        </div>
      </Show>
      {/* 07-02：漏れたら？ */}
      <Show frame={frame} from={s("07-02")} to={s("07-03")}>
        <LeakArt />
        <BadgeAt x={1250} y={700} tone="meaning" size={46} angle={-2} delay={40}>
          2つの数字で比べる
        </BadgeAt>
      </Show>
      {/* 07-03：ODP と GWP */}
      <Show frame={frame} from={s("07-03")} to={s4}>
        <OdpGwpMeters labelsFrom={0} />
      </Show>
      {/* 07-04〜08：R22 → R410A → R32 */}
      <Show frame={frame} from={s4} to={s("07-09")}>
        <RefrigerantBarChart s2={s("07-05") - s4} s3={s("07-06") - s4} s4={s("07-07") - s4} s5={s("07-08") - s4} />
      </Show>
      {/* 07-09：R32もフロンの仲間 */}
      <Show frame={frame} from={s("07-09")} to={s("07-10")}>
        <BadgeAt x={1250} y={380} tone="note" size={72} angle={-2}>
          R32もフロンの仲間
        </BadgeAt>
        <BadgeAt x={1250} y={580} tone="white" size={40} angle={2} delay={30}>
          GWPはゼロではない・微燃性（A2L）
        </BadgeAt>
      </Show>
      {/* 07-10：漏らさず回収 */}
      <Show frame={frame} from={s("07-10")} to={end}>
        <Recover />
        <BadgeAt x={1250} y={220} tone="ok" size={62} angle={-2} delay={10}>
          漏らさず回収
        </BadgeAt>
        <IconCallout name="refrigerant" x={1650} y={480} size={140} hold={80} />
        <NoteBadge text="※GWPの比較は、同じ重さを放出した場合・AR4の100年値" x={1840} y={770} size={28} delay={20} />
      </Show>
    </ChapterFrame>
  );
};
