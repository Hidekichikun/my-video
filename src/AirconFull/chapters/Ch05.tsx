// 05 ドライ（除湿）の正体
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame } from "./common";
import { Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, IconCallout, NoteBadge } from "../parts";
import { KeywordIcon } from "../parts/icons";
import { DryButtonArt, UmbrellaArt } from "../parts/art";
import { CupScene, DewScale, DrainScene, DryModeCompare, FinSection } from "../diagrams/Ch05Diagrams";
import { POP, POP_HEADING, clamp, popScale } from "../theme";

export const Ch05: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const s2 = s("05-02");
  const s3 = s("05-03");
  const s6 = s("05-06");
  const s8 = s("05-08");
  const s11 = s("05-11");
  const step = interpolate(frame, [s("05-04") + 10, s("05-04") + 22, s("05-05") + 10, s("05-05") + 22], [0, 1.3, 1.3, 2.3], clamp);
  const cupX = interpolate(frame, [s3, s3 + 16], [980, 760], clamp);
  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "talk", 2: "point", 3: "talk", 4: "point", 6: "talk", 8: "wonder", 9: "point", 10: "talk", 13: "point", 14: "wonder" }}
      small={[2, 3, 4, 5, 6, 8, 9, 11, 12, 13]}
    >
      {/* 05-01：梅雨の味方 */}
      <Show frame={frame} from={50} to={s2}>
        <div style={{ position: "absolute", left: 800, top: 260 }}>
          <UmbrellaArt size={300} t={frame} />
        </div>
        <div style={{ position: "absolute", left: 1220, top: 330, transform: `scale(${popScale(frame - 60)})`, opacity: frame >= 60 ? 1 : 0 }}>
          <DryButtonArt size={420} press={Math.max(0, Math.sin(frame / 6))} />
        </div>
        <BadgeAt x={1250} y={720} tone="term" size={56} angle={-2} delay={64}>
          梅雨の味方「ドライ」
        </BadgeAt>
      </Show>
      {/* 05-02〜05：コップと露点 */}
      <Show frame={frame} from={s2} to={s6}>
        <CupScene cx={cupX} cy={frame >= s3 ? 540 : 470} grow={interpolate(frame - s2, [10, 110], [0, 1], clamp)} />
        <IconCallout name="drop" x={1740} y={200} size={140} hold={60} />
      </Show>
      <Show frame={frame} from={s3} to={s6}>
        <BadgeAt x={760} y={150} tone="term" size={48} angle={-2}>
          露点温度
        </BadgeAt>
        <BadgeAt x={760} y={250} tone="meaning" size={36} angle={2} delay={12}>
          水滴ができ始める温度
        </BadgeAt>
        <DewScale step={step} x={1440} />
      </Show>
      <Show frame={frame} from={s("05-04")} to={s6}>
        <NoteBadge text="室温28℃・湿度60%の例" x={1840} y={30} size={30} />
      </Show>
      {/* 05-06：受け皿 → ドレンホース */}
      <Show frame={frame} from={s6} to={s("05-07")}>
        <DrainScene k={interpolate(frame - s6, [20, 60], [0, 1], clamp)} />
      </Show>
      {/* 05-07：ふつうの冷房でも同じ */}
      <Show frame={frame} from={s("05-07")} to={s8}>
        <BadgeAt x={1250} y={360} tone="meaning" size={76} angle={-2}>
          ふつうの冷房でも同じ
        </BadgeAt>
        <div style={{ position: "absolute", left: 1250 - 80, top: 520 }}>
          <KeywordIcon name="drop" size={160} delay={10} />
        </div>
      </Show>
      {/* 05-08〜09：管の中と外 */}
      <Show frame={frame} from={s8} to={s("05-10")}>
        <FinSection grow={interpolate(frame, [s("05-09"), s("05-09") + 60], [0, 1], clamp)} labels={interpolate(frame - s8, [20, 30], [0, 1], clamp)} cx={1110} cy={450} />
      </Show>
      <Show frame={frame} from={s8} to={s("05-09")}>
        <BadgeAt x={1110} y={800} tone="meaning" size={44} angle={-2} delay={30}>
          中と外で 逆のことが起きる？
        </BadgeAt>
      </Show>
      <Show frame={frame} from={s("05-09")} to={s("05-10")}>
        <BadgeAt x={580} y={450} tone="term" size={38} angle={-3} delay={10}>
          中：冷媒が蒸発
        </BadgeAt>
        <BadgeAt x={1650} y={520} tone="meaning" size={38} angle={3} delay={40}>
          外：水蒸気が凝縮
        </BadgeAt>
        <IconCallout name="refrigerant" x={1740} y={200} size={140} hold={50} />
      </Show>
      {/* 05-10：ドライは2種類 */}
      <Show frame={frame} from={s("05-10")} to={s11}>
        <BadgeAt x={1250} y={430} tone="meaning" size={84} angle={-2}>
          ドライは2種類
        </BadgeAt>
      </Show>
      {/* 05-11〜13：弱冷房除湿と再熱除湿 */}
      <Show frame={frame} from={s11} to={s("05-14")}>
        <DryModeCompare second={s("05-12") - s11} tags={s("05-13") - s11} />
      </Show>
      {/* 05-14：ボタン名だけでは分からない */}
      <Show frame={frame} from={s("05-14")} to={end}>
        <div style={{ position: "absolute", left: 1250 - 230, top: 200 }}>
          <DryButtonArt size={460} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 1520,
            top: 150,
            fontFamily: POP_HEADING,
            fontSize: 200,
            color: POP.yellow,
            WebkitTextStroke: `12px ${POP.ink}`,
            paintOrder: "stroke",
            textShadow: `8px 8px 0 ${POP.pink}`,
            transform: `rotate(${Math.sin(frame / 5) * 8}deg)`,
          }}
        >
          ？
        </div>
        <BadgeAt x={1250} y={700} tone="note" size={46} angle={-2} delay={20}>
          ボタン名だけでは方式は分からない
        </BadgeAt>
      </Show>
    </ChapterFrame>
  );
};
