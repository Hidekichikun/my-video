// 03 冷房の1周を追う！4大パーツの旅（主役図 HeatPumpLoop）
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame, WatchwordBar } from "./common";
import { Gate, Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, IconCallout, NoteBadge, PopTitle } from "../parts";
import { KeywordIcon } from "../parts/icons";
import { BikePumpArt, OutdoorUnitArt } from "../parts/art";
import { HeatPumpLoop, type LegName } from "../diagrams/HeatPumpLoop";
import { TempCompareCard } from "../diagrams/TempCompareCard";
import { HeatArrowShape } from "../parts/marks";
import { POP, POP_BODY, POP_HEADING, clamp, popScale, tempColor } from "../theme";

/** 03-12〜13：膨張弁の拡大窓（液の一部が泡になり 50℃ → 5℃） */
const ValveZoom: React.FC<{ flashFrom: number }> = ({ flashFrom }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [flashFrom, flashFrom + 50], [0, 1], clamp);
  const t = 50 - 45 * k;
  const R = 120;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <path d="M 1205 742 L 1275 652" stroke={POP.ink} strokeWidth={6} strokeDasharray="10 8" />
      <g transform={`translate(1330 525) scale(${popScale(f)})`}>
        <circle r={R + 10} fill={POP.white} stroke={POP.ink} strokeWidth={8} />
        <clipPath id="vz-clip">
          <circle r={R} />
        </clipPath>
        <g clipPath="url(#vz-clip)">
          <path d={`M -140 -40 H -26 L 0 -10 L 26 -40 H 140 V 40 H 26 L 0 10 L -26 40 H -140 Z`} fill="#FFE1EC" stroke={POP.ink} strokeWidth={6} strokeLinejoin="round" />
          {Array.from({ length: 10 }, (_, i) => {
            const p = ((f * 1.3 + i * 13) % 130) / 130;
            const x = 140 - p * 280;
            const right = x > 0;
            const gas = !right && (i % 5 < 2 || x < -60) && k > 0.2;
            const y = (i % 3 - 1) * 16;
            const col = tempColor(right ? 50 : t);
            return gas ? (
              <g key={i}>
                <circle cx={x} cy={y} r={11} fill={POP.white} stroke={POP.ink} strokeWidth={4} />
                <circle cx={x} cy={y} r={5.5} fill="none" stroke={col} strokeWidth={3} />
              </g>
            ) : (
              <circle key={i} cx={x} cy={y} r={9} fill={col} stroke={POP.ink} strokeWidth={3} />
            );
          })}
        </g>
        <text x={-60} y={-70} textAnchor="middle" fontFamily={POP_HEADING} fontSize={30} fill={POP.ink}>{k > 0.1 ? `${Math.round(t)}℃` : ""}</text>
        <text x={70} y={-70} textAnchor="middle" fontFamily={POP_HEADING} fontSize={30} fill={POP.ink}>50℃</text>
        <text x={0} y={86} textAnchor="middle" fontFamily={POP_BODY} fontWeight={800} fontSize={24} fill={POP.ink}>← 流れる向き</text>
      </g>
    </svg>
  );
};

/** 03-16：室外機の熱風＝部屋の熱＋電気の分 */
const HotWind: React.FC = () => {
  const f = useCurrentFrame();
  const g = interpolate(f, [20, 40], [0, 1], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: 560, top: 300, transform: `scale(${popScale(f)})` }}>
        <OutdoorUnitArt w={440} spin={f * 10} />
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {[380, 470, 560].map((y, i) => (
          <HeatArrowShape key={y} x1={1010} y1={y} x2={1300} y2={y} width={40} progress={interpolate(f, [6 + i * 4, 22 + i * 4], [0, 1], clamp)} color={POP.red} />
        ))}
        <text x={1150} y={300} textAnchor="middle" fontFamily={POP_HEADING} fontSize={38} fill={POP.ink}>夏の熱風</text>
      </svg>
      {/* 2色ブロック */}
      <div style={{ position: "absolute", left: 1400, top: 260, width: 200, height: 420, transform: `scale(${popScale(f, 20)})`, opacity: f >= 20 ? 1 : 0 }}>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: 200, height: 340 * g, background: POP.red, border: `6px solid ${POP.ink}`, boxSizing: "border-box", borderRadius: "0 0 18px 18px" }} />
        <div style={{ position: "absolute", left: 0, bottom: 340 * g - 6, width: 200, height: 72 * g, background: POP.yellow, border: `6px solid ${POP.ink}`, boxSizing: "border-box", borderRadius: "18px 18px 0 0" }} />
      </div>
      <div style={{ position: "absolute", left: 1620, top: 520, fontFamily: POP_HEADING, fontSize: 38, color: POP.ink, opacity: g }}>部屋の熱</div>
      <div style={{ position: "absolute", left: 1620, top: 280, fontFamily: POP_HEADING, fontSize: 38, color: POP.ink, opacity: g }}>電気の分</div>
    </>
  );
};

export const Ch03: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  const s2 = s("03-02");
  const s3 = s("03-03");
  const s6 = s("03-06");
  const s9 = s("03-09");
  const s12 = s("03-12");
  const s14 = s("03-14");
  const s15 = s("03-15");
  const loopEnd = s14 + chapter.lines.find((l) => l.id === "03-14")!.durationInFrames + 6; // 2周目の始まり
  const inLoop2 = frame >= loopEnd && frame < s15;

  // 粒を見せる区間（1周目は部品ごとに伸ばす）
  const legs: LegName[] | undefined =
    frame < s("03-05")
      ? ["toEvap", "evap"]
      : frame < s6
        ? ["toEvap", "evap", "toComp"]
        : frame < s9
          ? ["toEvap", "evap", "toComp", "comp", "fromComp"]
          : frame < s12
            ? ["toEvap", "evap", "toComp", "comp", "fromComp", "cond", "toValve"]
            : undefined;
  const focus =
    frame < s3 ? null : frame < s("03-05") ? "evap" : frame < s6 ? null : frame < s9 ? "comp" : frame < s12 ? "cond" : frame < s14 ? "valve" : "all";
  const focusFrom = frame < s("03-05") ? s3 : frame < s9 ? s6 : frame < s12 ? s9 : frame < s14 ? s12 : s14;
  const tempCount = frame < s("03-04") ? 1 : frame < s("03-08") ? 2 : frame < s("03-11") ? 3 : 4;
  // 合言葉バーの光る語
  const cycle = Math.floor(((frame - s14) / 24) % 4);
  const active =
    frame < s3 ? null : frame < s("03-05") ? 0 : frame < s6 ? null : frame < s9 ? 1 : frame < s12 ? 2 : frame < s14 ? 3 : frame < s15 ? cycle : null;
  const loopX = interpolate(frame, [loopEnd, loopEnd + 16, s15 - 10, s15], [360, 210, 210, 360], clamp);

  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "talk", 2: "point", 3: "point", 4: "talk", 5: "wonder", 6: "talk", 7: "talk", 8: "point", 9: "talk", 10: "point", 11: "talk", 12: "talk", 13: "point", 14: "talk", 15: "point", 16: "talk" }}
      small={[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16]}
      hideGuide={[[loopEnd - 6, s15 + 8]]}
      front={
        <>
          {frame >= s2 && frame < s15 ? <WatchwordBar active={active} from={s2} /> : null}
        </>
      }
    >
      {/* 03-01：冷媒アイコンに「出発！」の旗 */}
      <Show frame={frame} from={50} to={s2}>
        <div style={{ position: "absolute", left: 1250 - 140, top: 280 }}>
          <KeywordIcon name="refrigerant" size={280} />
        </div>
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <g transform={`translate(1420 240) rotate(${Math.sin(frame / 6) * 4})`}>
            <path d="M 0 0 V 200" stroke={POP.ink} strokeWidth={10} strokeLinecap="round" />
            <path d="M 4 4 H 190 L 160 50 L 190 96 H 4 Z" fill={POP.pink} stroke={POP.ink} strokeWidth={6} strokeLinejoin="round" />
            <text x={88} y={52} textAnchor="middle" dominantBaseline="central" fontFamily={POP_HEADING} fontSize={44} fill={POP.white}>出発！</text>
          </g>
        </svg>
      </Show>

      {/* 03-02〜03-14＋2周目：主役図 */}
      <Gate frame={frame} from={s2} to={s15}>
        <HeatPumpLoop
          mode="cool"
          x={loopX}
          appear={{ evap: s3, comp: s6, cond: s9, valve: s12 }}
          focus={inLoop2 ? null : focus}
          focusFrom={focusFrom}
          flowFrom={s3}
          legs={legs}
          speed={inLoop2 ? 150 : 170}
          tempsFrom={s3 + 20}
          tempCount={tempCount}
          heatArrowsFrom={s3 + 24}
          outArrowsFrom={s("03-11") + 16}
          namesFrom={s3 + 6}
          compNameFrom={s6 + 6}
          outNameFrom={s9 + 6}
          valveNameFrom={s12 + 6}
          pressureFrom={loopEnd + 10}
          roomTemp="30℃"
          outTemp="40℃"
        />
      </Gate>
      <Gate frame={frame} from={s3} to={s("03-04")}>
        <NoteBadge text="※温度はしくみを説明する一例" x={1840} y={34} size={30} />
      </Gate>
      {/* 03-03：シュー */}
      {/* 03-05：10℃ vs 40℃（逆向きで ×） */}
      <Show frame={frame} from={s("03-05")} to={s6}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080 }}>
          <div style={{ position: "absolute", left: 1370, top: 110, width: 480, height: 230, boxSizing: "border-box", background: POP.cream, border: `6px solid ${POP.ink}`, borderRadius: 26, boxShadow: `8px 8px 0 ${POP.ink}`, transform: `scale(${popScale(frame - s("03-05"))})` }} />
          <TempCompareCard
            left={{ label: "冷媒", value: 10 }}
            right={{ label: "外", value: 40, delay: 4 }}
            arrow="r2l"
            arrowFrom={18}
            wrong
            stamp={{ kind: "x", at: 34 }}
            leftX={1480}
            rightX={1740}
            y={225}
            w={190}
            h={170}
          />
        </div>
      </Show>
      {/* 03-06：圧縮機 */}
      <Show frame={frame} from={s6} to={s("03-07")}>
        <IconCallout name="compressor" x={1740} y={200} size={140} hold={60} />
      </Show>
      {/* 03-07：自転車の空気入れ */}
      <Show frame={frame} from={s("03-07")} to={s("03-08")}>
        <div style={{ position: "absolute", left: 1370, top: 110, width: 460, height: 260, boxSizing: "border-box", background: POP.white, border: `6px solid ${POP.ink}`, borderRadius: 26, boxShadow: `8px 8px 0 ${POP.ink}`, transform: `scale(${popScale(frame - s("03-07"))})`, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
          <BikePumpArt w={250} press={Math.abs(Math.sin((frame - s("03-07")) / 9))} />
          <div style={{ fontFamily: POP_HEADING, fontSize: 32, color: POP.ink, lineHeight: 1.3 }}>
            押すと
            <br />
            熱くなる
          </div>
        </div>
      </Show>
      {/* 03-08：80℃ ＞ 40℃ で ○ */}
      <Show frame={frame} from={s("03-08")} to={s9}>
        <div style={{ position: "absolute", left: 1370, top: 110, width: 480, height: 230, boxSizing: "border-box", background: POP.cream, border: `6px solid ${POP.ink}`, borderRadius: 26, boxShadow: `8px 8px 0 ${POP.ink}`, transform: `scale(${popScale(frame - s("03-08"))})` }} />
        <TempCompareCard
          left={{ label: "冷媒", value: 80, countFrom: 20 }}
          right={{ label: "外", value: 40, delay: 4 }}
          arrow="l2r"
          arrowFrom={30}
          stamp={{ kind: "o", at: 44 }}
          leftX={1480}
          rightX={1740}
          y={225}
          w={190}
          h={170}
        />
      </Show>
      {/* 03-10：40℃の風も「涼しい風」 */}
      <Show frame={frame} from={s("03-10")} to={s("03-11")}>
        <BadgeAt x={1590} y={190} tone="meaning" size={44} angle={-5}>
          40℃でも「涼しい風」
        </BadgeAt>
      </Show>
      {/* 03-12：膨張弁 */}
      <Show frame={frame} from={s12} to={s14}>
        <ValveZoom flashFrom={s("03-13") - s12} />
        <IconCallout name="valve" x={1740} y={200} size={140} hold={60} />
      </Show>
      <Show frame={frame} from={s("03-13")} to={s14}>
        <BadgeAt x={1560} y={190} tone="meaning" size={40} angle={-4} delay={10}>
          自分の熱で蒸発して冷える
        </BadgeAt>
      </Show>

      {/* 03-15：外より熱くしてから捨てる！ */}
      <Show frame={frame} from={s15} to={s("03-16")}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: 0.9 }}>
          <HeatPumpLoop mode="cool" x={500} y={250} scale={0.45} flowFrom={0} tempsFrom={0} heatArrowsFrom={0} roomTemp="30℃" outTemp="40℃" />
        </div>
        <PopTitle size={84} style={{ left: 620, width: 1260, top: 120 }}>
          外より熱くしてから捨てる！
        </PopTitle>
      </Show>
      {/* 03-16：熱風＝部屋の熱＋電気の分 */}
      <Show frame={frame} from={s("03-16")} to={end}>
        <HotWind />
        <NoteBadge text="例：2.2kW＋0.425kW ≒ 2.6kW" x={1840} y={112} size={32} delay={30} />
      </Show>
    </ChapterFrame>
  );
};
