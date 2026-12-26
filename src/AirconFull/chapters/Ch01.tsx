// 01 エアコンは「熱の引っ越し屋」
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { ChapterFrame } from "./common";
import { Show, makeTimes, type ChapterProps } from "../lib";
import { BadgeAt, IconCallout, NoteBadge, PopBadge, PopCard, Stamp, TermPair } from "../parts";
import { HeatDot } from "../parts/icons";
import { CapsuleCarrier, FactoryArt, IndoorUnitArt, OutdoorUnitArt, PumpArt } from "../parts/art";
import { CopBlockCompare } from "../diagrams/CopBlockCompare";
import { AIR, POP, POP_BODY, POP_HEADING, clamp, popScale } from "../theme";

/** 01-02：熱の箱を運ぶ冷媒カプセル（部屋 → 外） */
const MoveScene: React.FC = () => {
  const f = useCurrentFrame();
  const x = interpolate(f, [12, 110], [760, 1600], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: 680, top: 330, width: 560, height: 400, boxSizing: "border-box", background: AIR.room, border: `6px solid ${POP.ink}`, borderRadius: "30px 0 0 30px", transform: `scale(${popScale(f)})` }}>
        <div style={{ position: "absolute", left: 24, top: 14, fontFamily: POP_HEADING, fontSize: 40, color: POP.ink }}>部屋</div>
      </div>
      <div style={{ position: "absolute", left: 1270, top: 330, width: 560, height: 400, boxSizing: "border-box", background: AIR.outside, border: `6px solid ${POP.ink}`, borderRadius: "0 30px 30px 0", transform: `scale(${popScale(f)})` }}>
        <div style={{ position: "absolute", right: 24, top: 14, fontFamily: POP_HEADING, fontSize: 40, color: POP.ink }}>外</div>
      </div>
      <div style={{ position: "absolute", left: 1240, top: 330, width: 30, height: 400, background: AIR.grayLight, borderTop: `6px solid ${POP.ink}`, borderBottom: `6px solid ${POP.ink}`, boxSizing: "border-box" }} />
      <div style={{ position: "absolute", left: x - 90, top: 450 + Math.abs(Math.sin(f / 4)) * -10 }}>
        <CapsuleCarrier size={180} step={f / 3} />
      </div>
    </>
  );
};

/** 01-03〜04：室内機の断面。部屋の空気から熱のつぶだけ抜き取る */
const IndoorSection: React.FC<{ capsuleFrom: number }> = ({ capsuleFrom }) => {
  const f = useCurrentFrame();
  const flow = (i: number, period = 60) => ((f + i * (period / 4)) % period) / period;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `translateY(36px) scale(${popScale(f) * 1.15})`, transformOrigin: "1100px 400px" }}>
      {/* 室内機の箱とフィン */}
      <rect x={760} y={240} width={680} height={230} rx={50} fill={POP.white} stroke={POP.ink} strokeWidth={8} />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M ${820 + i * 36} 280 V 420`} stroke={AIR.gray} strokeWidth={6} />
      ))}
      <path d="M 800 350 H 1400" stroke={POP.ink} strokeWidth={22} />
      <path d="M 800 350 H 1400" stroke={POP.cyan} strokeWidth={12} />
      <text x={735} y={368} textAnchor="end" fontFamily={POP_HEADING} fontSize={34} fill={POP.ink}>室内機の</text>
      <text x={735} y={410} textAnchor="end" fontFamily={POP_HEADING} fontSize={34} fill={POP.ink}>フィン</text>
      {/* 吸い込む空気（あたたかい） */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const p = flow(i * 0.67);
        const x = 830 + i * 108;
        const y = 120 + p * 140;
        return (
          <g key={`in-${i}`} opacity={interpolate(p, [0, 0.2, 0.9, 1], [0, 1, 1, 0])}>
            <path d={`M ${x} ${y - 30} V ${y}`} stroke={POP.red} strokeWidth={10} strokeLinecap="round" opacity={0.5} />
            <HeatDot cx={x} cy={y + 8} r={18} />
          </g>
        );
      })}
      {/* 出ていく風（熱を取られた空気） */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const p = flow(i * 0.67 + 2);
        const x = 830 + i * 108;
        const y = 500 + p * 130;
        return (
          <path key={`out-${i}`} d={`M ${x} ${y} q 14 20 0 40`} fill="none" stroke={POP.cyan} strokeWidth={12} strokeLinecap="round" opacity={interpolate(p, [0, 0.2, 0.9, 1], [0, 1, 1, 0])} />
        );
      })}
      {/* フィンから右へ：熱のつぶが管を通って運ばれる */}
      {[0, 1, 2].map((i) => {
        const p = flow(i, 45);
        return <HeatDot key={`h-${i}`} cx={1100 + p * 420} cy={350} r={16} />;
      })}
      <path d="M 1400 350 H 1560" stroke={POP.ink} strokeWidth={22} />
      <path d="M 1400 350 H 1560" stroke={POP.cyan} strokeWidth={12} />
      <text x={1450} y={150} fontFamily={POP_BODY} fontWeight={800} fontSize={32} fill={POP.ink}>部屋の空気 30℃</text>
      <text x={1350} y={600} fontFamily={POP_BODY} fontWeight={800} fontSize={32} fill={POP.ink}>熱だけ取って戻した風</text>
      {f >= capsuleFrom ? null : null}
    </svg>
  );
};

/** 01-05〜06：室内機と室外機を閉じた管でつなぐ。空気は壁を越えない */
const SimpleLoop: React.FC<{ airFrom: number }> = ({ airFrom }) => {
  const f = useCurrentFrame();
  const air = interpolate(f, [airFrom, airFrom + 12], [0, 1], clamp);
  // 管のループ（上：部屋→外、下：外→部屋）
  const loop: [number, number][] = [
    [720, 330],
    [1380, 330],
    [1380, 640],
    [720, 640],
  ];
  const seg = [660, 310, 660, 310];
  const total = 1940;
  const pos = (p: number) => {
    let d = p * total;
    for (let i = 0; i < 4; i++) {
      if (d <= seg[i]) {
        const a = loop[i];
        const b = loop[(i + 1) % 4];
        return [a[0] + ((b[0] - a[0]) * d) / seg[i], a[1] + ((b[1] - a[1]) * d) / seg[i]];
      }
      d -= seg[i];
    }
    return loop[0];
  };
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", transform: `scale(${popScale(f)})`, transformOrigin: "1120px 480px" }}>
      <rect x={400} y={170} width={500} height={620} rx={30} fill={AIR.room} stroke={POP.ink} strokeWidth={6} />
      <rect x={950} y={170} width={890} height={620} rx={30} fill={AIR.outside} stroke={POP.ink} strokeWidth={6} />
      <rect x={900} y={170} width={50} height={620} fill={AIR.grayLight} stroke={POP.ink} strokeWidth={6} />
      <text x={430} y={220} fontFamily={POP_HEADING} fontSize={40} fill={POP.ink}>室内</text>
      <text x={1810} y={220} textAnchor="end" fontFamily={POP_HEADING} fontSize={40} fill={POP.ink}>室外</text>
      <rect x={705} y={315} width={690} height={340} rx={10} fill="none" stroke={POP.ink} strokeWidth={30} />
      <rect x={705} y={315} width={690} height={340} rx={10} fill="none" stroke={POP.white} strokeWidth={18} />
      {Array.from({ length: 14 }, (_, i) => {
        const [x, y] = pos(((f / 160 + i / 14) % 1));
        const hot = y < 400 || (x > 1300 && y < 600);
        return <circle key={i} cx={x} cy={y} r={11} fill={hot ? POP.red : POP.cyan} stroke={POP.ink} strokeWidth={3.5} />;
      })}
      {/* 室内の空気のループ／外の空気のループ */}
      {air > 0 ? (
        <g opacity={air}>
          {[
            [560, 540, 110],
            [1650, 620, 100],
          ].map(([cx, cy, r], k) => (
            <g key={k} transform={`rotate(${f * (k ? -2 : 2)} ${cx} ${cy})`}>
              <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx} ${cy + r}`} fill="none" stroke={POP.ink} strokeWidth={18} strokeLinecap="round" />
              <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx} ${cy + r}`} fill="none" stroke={k ? "#FFB97A" : POP.cyan} strokeWidth={10} strokeLinecap="round" />
              <path d={`M ${cx - 22} ${cy + r - 20} L ${cx} ${cy + r} L ${cx - 22} ${cy + r + 22}`} fill="none" stroke={POP.ink} strokeWidth={8} strokeLinecap="round" />
            </g>
          ))}
          <text x={560} y={720} textAnchor="middle" fontFamily={POP_BODY} fontWeight={800} fontSize={30} fill={POP.ink}>部屋の空気</text>
          <text x={1650} y={760} textAnchor="middle" fontFamily={POP_BODY} fontWeight={800} fontSize={30} fill={POP.ink}>外の空気</text>
        </g>
      ) : null}
    </svg>
  );
};

export const Ch01: React.FC<ChapterProps> = ({ chapter }) => {
  const frame = useCurrentFrame();
  const { s, end } = makeTimes(chapter);
  return (
    <ChapterFrame
      chapter={chapter}
      poses={{ 1: "talk", 2: "point", 3: "talk", 4: "point", 5: "talk", 7: "talk", 8: "point", 9: "talk", 10: "point", 11: "talk", 12: "point", 13: "talk" }}
      small={[3, 4, 5, 6, 7, 9, 10, 11]}
    >
      {/* 01-01：冷気を作る工場？ → × */}
      <Show frame={frame} from={50} to={s("01-02")}>
        <div style={{ position: "absolute", left: 1250 - 260, top: 300 }}>
          <FactoryArt w={520} t={frame} />
        </div>
        <BadgeAt x={1250} y={210} tone="white" size={52} angle={-2}>
          冷たい空気を作る工場？
        </BadgeAt>
        <Stamp kind="x" x={1480} y={600} size={220} delay={30} />
      </Show>
      {/* 01-02：熱の引っ越し屋 */}
      <Show frame={frame} from={s("01-02")} to={s("01-03")}>
        <BadgeAt x={1250} y={200} tone="term" size={72} angle={-2}>
          熱の引っ越し屋
        </BadgeAt>
        <MoveScene />
      </Show>
      {/* 01-03〜04：室内機の断面 */}
      <Show frame={frame} from={s("01-03")} to={s("01-05")}>
        <IndoorSection capsuleFrom={s("01-04") - s("01-03")} />
      </Show>
      <Show frame={frame} from={s("01-04")} to={s("01-05")}>
        <div style={{ position: "absolute", left: 1560, top: 250, transform: `scale(${popScale(frame - s("01-04"))})` }}>
          <CapsuleCarrier size={200} step={frame / 4} />
        </div>
        <TermPair term="冷媒" meaning="熱を運ぶ物質" x={1170} y={780} size={52} meaningDelay={14} />
        <IconCallout name="refrigerant" x={1740} y={160} size={120} hold={45} />
      </Show>
      {/* 01-05〜06：閉じた管のループ */}
      <Show frame={frame} from={s("01-05")} to={s("01-07")}>
        <SimpleLoop airFrom={s("01-06") - s("01-05")} />
        <div style={{ position: "absolute", left: 476, top: 270 }}>
          <IndoorUnitArt w={240} />
        </div>
        <div style={{ position: "absolute", left: 1420, top: 250 }}>
          <OutdoorUnitArt w={230} spin={frame * 8} />
        </div>
      </Show>
      <Show frame={frame} from={s("01-06")} to={s("01-07")}>
        <BadgeAt x={1150} y={500} tone="note" size={54} angle={-2}>
          換気はしない
        </BadgeAt>
        <NoteBadge text="※換気機能付きの機種もあります" x={1840} y={104} delay={16} size={32} />
      </Show>
      {/* 01-07：水くみポンプの比喩 */}
      <Show frame={frame} from={s("01-07")} to={s("01-08")}>
        <div style={{ position: "absolute", left: 520, top: 180, transform: `scale(${popScale(frame - s("01-07"))})` }}>
          <PumpArt w={1180} k={((frame - s("01-07")) / 90) % 1} heat={frame - s("01-07") > 40 ? 1 : 0} />
        </div>
        <BadgeAt x={1110} y={150} tone="meaning" size={44} angle={-2} delay={40}>
          水のかわりに「熱」をくみ上げる
        </BadgeAt>
      </Show>
      {/* 01-08：ヒートポンプ */}
      <Show frame={frame} from={s("01-08")} to={s("01-09")}>
        <TermPair term="ヒートポンプ" meaning="熱をくみ上げる" x={1240} y={430} size={62} meaningDelay={14} />
      </Show>
      {/* 01-09〜11：COP のブロック比較 */}
      <Show frame={frame} from={s("01-09")} to={s("01-12")}>
        <CopBlockCompare s1={0} s2={s("01-10") - s("01-09")} s3={s("01-11") - s("01-09")} />
        {frame >= s("01-10") ? <NoteBadge text="※暖房COP5の場合の一例" x={1840} y={104} delay={s("01-10") - s("01-09")} size={32} /> : null}
      </Show>
      {/* 01-12〜13：COP と APF */}
      <Show frame={frame} from={s("01-12")} to={end}>
        <TermPair term="COP" meaning="運んだ熱 ÷ 電気" x={1180} y={frame >= s("01-13") ? 250 : 430} size={58} meaningDelay={12} />
        <IconCallout name="cop" x={1740} y={215} size={130} hold={50} />
      </Show>
      <Show frame={frame} from={s("01-13")} to={end}>
        <TermPair term="APF" meaning="1年を通した効率" x={1180} y={440} size={58} meaningDelay={12} />
        <PopCard x={880} y={560} w={600} h={170} delay={16} angle={-1}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 110, gap: 18 }}>
            <PopBadge tone="term" size={30} angle={0} still>
              カタログ
            </PopBadge>
            <div style={{ fontFamily: POP_HEADING, fontSize: 52, color: POP.ink }}>APF 7.0</div>
          </div>
          <div style={{ width: "100%", textAlign: "center", fontFamily: POP_BODY, fontWeight: 800, fontSize: 26, color: POP.ink, opacity: 0.75 }}>
            例：パナソニック CS-225DHX
          </div>
        </PopCard>
        <NoteBadge text="※毎瞬7倍ではありません" x={1840} y={760} delay={30} size={32} />
      </Show>
    </ChapterFrame>
  );
};
