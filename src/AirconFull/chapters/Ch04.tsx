// 04 暖房と四方弁のマジック
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame, WatchwordBar } from "./common";
import { Gate, Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, IconCallout, NoteBadge, PopBadge, TermPair } from "../parts";
import { KeywordIcon } from "../parts/icons";
import { HeatPumpLoop } from "../diagrams/HeatPumpLoop";
import { TempCompareCard } from "../diagrams/TempCompareCard";
import { FourWayValveDiagram, FrostDefrost, LiftMeter, WinterPanels } from "../diagrams/Ch04Diagrams";
import { PopArrow } from "../parts/base";
import { clamp, popScale } from "../theme";

/** 04-10：外気0℃ → 冷媒−10℃ → 圧縮 → 部屋へ */
const Chain: React.FC = () => {
  const f = useCurrentFrame();
  const items: [string, "term" | "meaning" | "note" | "white"][] = [
    ["外気 0℃", "white"],
    ["冷媒 −10℃", "term"],
    ["圧縮", "meaning"],
    ["部屋へ", "note"],
  ];
  return (
    <div style={{ position: "absolute", left: 640, width: 1220, top: 690, display: "flex", justifyContent: "center", alignItems: "center", gap: 10 }}>
      {items.map(([t, tone], i) => (
        <React.Fragment key={t}>
          {i ? (
            <div style={{ opacity: f >= i * 10 ? 1 : 0, transform: `scale(${popScale(f, i * 10 - 4)})` }}>
              <PopArrow width={64} height={52} />
            </div>
          ) : null}
          <PopBadge tone={tone} size={38} angle={i % 2 ? 2 : -2} delay={i * 10}>
            {t}
          </PopBadge>
        </React.Fragment>
      ))}
    </div>
  );
};

export const Ch04: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const s2 = s("04-02");
  const s3 = s("04-03");
  const s4 = s("04-04");
  const s5 = s("04-05");
  const s7 = s("04-07");
  const s12 = s("04-12");
  const s13 = s("04-13");
  const frost = interpolate(frame, [s12 + 10, s12 + 120], [0, 1], clamp);
  const defrost = interpolate(frame, [s13 + 40, s13 + 130], [0, 1], clamp);
  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "talk", 2: "point", 3: "point", 4: "talk", 5: "talk", 6: "point", 7: "wonder", 8: "talk", 9: "point", 10: "point", 11: "talk", 12: "talk", 13: "point", 14: "talk" }}
      small={[2, 3, 4, 5, 6, 12, 13]}
      front={frame >= s2 && frame < s7 ? <WatchwordBar active={null} from={s2} /> : null}
    >
      {/* 04-01：雪の室外機と暖かい部屋 */}
      <Show frame={frame} from={50} to={s2}>
        <WinterPanels />
      </Show>
      {/* 04-02〜03：同じ1周を逆向きに。四方弁が入る */}
      <Gate frame={frame} from={s2} to={s4}>
        <HeatPumpLoop
          mode="heat"
          switchAt={s3 + 40}
          flowFrom={s2}
          fourWayFrom={s3}
          focus={frame >= s3 ? "fourway" : "comp"}
          focusFrom={frame >= s3 ? s3 : s2 + 20}
          roomTemp="20℃"
          outTemp="0℃"
        />
      </Gate>
      <Show frame={frame} from={s2} to={s3}>
        <BadgeAt x={1120} y={200} tone="ok" size={40} angle={-3} delay={30}>
          圧縮機は逆回転しない
        </BadgeAt>
        <BadgeAt x={1590} y={190} tone="meaning" size={40} angle={3} delay={8}>
          同じ1周を逆向きに
        </BadgeAt>
      </Show>
      <Show frame={frame} from={s3} to={s4}>
        <IconCallout name="fourway" x={1740} y={200} size={140} hold={70} />
        <BadgeAt x={1300} y={470} tone="note" size={40} angle={-2} delay={16}>
          四方弁＝熱い冷媒の行き先スイッチ
        </BadgeAt>
      </Show>
      {/* 04-04：四方弁の拡大 */}
      <Show frame={frame} from={s4} to={s5}>
        <FourWayValveDiagram switchAt={70} cx={1080} cy={460} size={320} />
      </Show>
      {/* 04-05〜06：暖房のループ */}
      <Gate frame={frame} from={s5} to={s7}>
        <HeatPumpLoop
          mode="heat"
          flowFrom={s5}
          fourWayFrom={-100}
          namesFrom={s5 + 10}
          heatArrowsFrom={s5 + 30}
          outArrowsFrom={s("04-06") + 16}
          focus="hx"
          focusFrom={s5}
          roomTemp="20℃"
          outTemp="0℃"
        />
      </Gate>
      <Show frame={frame} from={s5} to={s("04-06")}>
        <BadgeAt x={1150} y={190} tone="note" size={38} angle={-2} delay={20}>
          室内機で液体に戻る → 部屋に熱
        </BadgeAt>
      </Show>
      <Show frame={frame} from={s("04-06")} to={s7}>
        <BadgeAt x={1150} y={190} tone="term" size={38} angle={2} delay={10}>
          室外機で蒸発 → 外の空気から熱
        </BadgeAt>
      </Show>
      {/* 04-07〜10：0℃の空気にも熱はある */}
      <Show frame={frame} from={s7} to={s("04-11")}>
        <TempCompareCard
          left={{ label: "外気", value: 0 }}
          right={{ label: "冷媒", value: frame >= s("04-09") ? -10 : null, delay: 6 }}
          arrow={frame >= s("04-10") ? "l2r" : "none"}
          arrowFrom={s("04-10") - s7 + 8}
          questionFrom={frame >= s("04-09") ? undefined : 14}
          stamp={frame >= s("04-10") ? { kind: "o", at: s("04-10") - s7 + 26 } : undefined}
          y={380}
        />
      </Show>
      <Show frame={frame} from={s("04-08")} to={s("04-09")}>
        <TermPair term="水が凍る目安" meaning="熱が止まる温度ではない" x={1250} y={710} size={42} meaningDelay={18} />
      </Show>
      <Show frame={frame} from={s("04-09")} to={s("04-10")}>
        <BadgeAt x={1250} y={710} tone="meaning" size={44} angle={-2} delay={20}>
          0℃の空気の方が あたたかい！
        </BadgeAt>
      </Show>
      <Show frame={frame} from={s("04-10")} to={s("04-11")}>
        <Chain />
      </Show>
      <Show frame={frame} from={s7} to={s("04-11")}>
        <NoteBadge text="※−10℃はしくみを示す一例" x={1840} y={128} size={30} delay={s("04-09") - s7} />
      </Show>
      {/* 04-11：寒いほど効率↓ */}
      <Show frame={frame} from={s("04-11")} to={s12}>
        <LiftMeter k={interpolate(frame - s("04-11"), [10, 120], [0, 1], clamp)} />
        <BadgeAt x={1250} y={790} tone="note" size={44} angle={-2} delay={40}>
          寒いほど効率↓
        </BadgeAt>
      </Show>
      {/* 04-12〜13：霜と霜取り */}
      <Show frame={frame} from={s12} to={s("04-14")}>
        <FrostDefrost frost={frost} defrost={defrost} hotFrom={s13 - s12 + 20} cx={1150} cy={470} />
      </Show>
      <Show frame={frame} from={s12} to={s13}>
        <BadgeAt x={1150} y={790} tone="note" size={42} angle={-2} delay={60}>
          霜で熱を受け取りにくい
        </BadgeAt>
      </Show>
      <Show frame={frame} from={s13} to={s("04-14")}>
        <div style={{ position: "absolute", left: 440, top: 160 }}>
          <KeywordIcon name="fourway" size={150} showLabel spin={interpolate(frame - s13, [10, 20], [0, 1], clamp)} />
        </div>
        <BadgeAt x={1150} y={790} tone="term" size={40} angle={2} delay={20}>
          一時的に冷房の向き → 霜をとかす
        </BadgeAt>
        <NoteBadge text="よくある方式" x={1840} y={112} size={32} delay={10} />
      </Show>
      {/* 04-14：霜取り運転 */}
      <Show frame={frame} from={s("04-14")} to={end}>
        <TermPair term="霜取り運転" meaning="故障ではない" x={1250} y={340} size={62} meaningDelay={16} meaningTone="ok" />
        <BadgeAt x={1250} y={600} tone="white" size={38} angle={-1} delay={40}>
          時間・やり方は機種しだい（例：約3〜10分）
        </BadgeAt>
      </Show>
    </ChapterFrame>
  );
};
