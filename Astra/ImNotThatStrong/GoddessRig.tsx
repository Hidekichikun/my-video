import React from "react";
import { Img, staticFile } from "remotion";

const L = (name: string) => staticFile(`im-not-that-strong/layers/${name}`);
const LW = (name: string) => staticFile(`im-not-that-strong/layers_white/${name}`);
const LHD = (name: string) => staticFile(`im-not-that-strong/layers_hd/${name}`);
const LWHD = (name: string) => staticFile(`im-not-that-strong/layers_white_hd/${name}`);

const HD_BASE_SET = new Set([
  "13_body.png",
  "14_arm_L.png",
  "15_arm_R.png",
  "20_head.png",
  "20_head_white_eyes.png",
  "21_eyes_closed.png",
  "23_hair_back.png",
  "24_hair_front_L.png",
  "25_hair_front_R.png",
  "26_hair_side_L.png",
  "27_hair_side_R.png",
  "28_hair_strands.png",
]);
const HD_WHITE_SET = new Set([
  "03_wing_L_base.png",
  "04_wing_L_upper.png",
  "05_wing_L_middle.png",
  "06_wing_L_primary.png",
  "07_wing_L_detail.png",
  "13_body.png",
]);

const pickL = (name: string, hd?: boolean) => (hd && HD_BASE_SET.has(name) ? LHD(name) : L(name));
const pickLW = (name: string, hd?: boolean) =>
  hd && HD_WHITE_SET.has(name) ? LWHD(name) : LW(name);

export interface RigPose {
  /** 全体のリグサイズ（基準2048px座標を何pxで描画するか） */
  size: number;
  /** 時間（秒） */
  t: number;
  /** 羽根の開き具合 0(閉じている) .. 1(サビで堂々と広げている) */
  wingOpen: number;
  /**
   * 顔まで隠すように翼を前に閉じる強度 0(通常・背後) .. 1(顔と体を黒い翼で完全に覆い隠す)
   * Bridge後半〜ラスサビ直前で 1 になり、ラスサビ突入で 0 へ一気に開く！
   */
  wingShield: number;
  /** ゆっくりの呼吸・風の揺らぎ 0..1 */
  wind: number;
  /** 目閉じ 0(開眼) .. 1(閉じ目) */
  eyesClosed: number;
  /** 白く光る開眼 0(通常) .. 1(純白に発光) */
  whiteEyes: number;
  /** ラスサビ純白化 0(黒翼・黒ドレス) .. 1(純白の翼・純白のドレス・白磁の肌) */
  whiteMode: number;
  /** サビの逆光リム強度 0..1 */
  rimGlow: number;
  /** 顔大拡大カット専用の2048px高解像度レイヤー使用フラグ */
  hd?: boolean;
}

const layerStyle: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  pointerEvents: "none",
  userSelect: "none",
};

const LayerImg: React.FC<{
  src: string;
  origin?: string;
  transform?: string;
  opacity?: number;
  filter?: string;
}> = ({ src, origin = "50% 50%", transform, opacity = 1, filter }) => {
  if (opacity <= 0.005) return null;
  return (
    <Img
      src={src}
      style={{
        ...layerStyle,
        transformOrigin: origin,
        transform,
        opacity,
        filter,
      }}
    />
  );
};

/** 黒→純白クロスフェード対応レイヤー（翼・ドレス用） */
const MorphLayer: React.FC<{
  file: string;
  whiteMode: number;
  hd?: boolean;
  origin?: string;
  transform?: string;
  filter?: string;
}> = ({ file, whiteMode, hd, origin, transform, filter }) => {
  const blackOp = Math.max(0, 1 - whiteMode);
  const whiteOp = Math.min(1, whiteMode);
  return (
    <>
      {blackOp > 0.005 && (
        <LayerImg
          src={pickL(file, hd)}
          origin={origin}
          transform={transform}
          opacity={blackOp}
          filter={filter}
        />
      )}
      {whiteOp > 0.005 && (
        <LayerImg
          src={pickLW(file, hd)}
          origin={origin}
          transform={transform}
          opacity={whiteOp}
          filter={filter}
        />
      )}
    </>
  );
};

/**
 * 28レイヤー透過PNGを使った「翼の女神」リグ（v4）。
 * - 通常は背後の翼を閉じて佇み、サビで堂々と広げる
 * - wingShield=1 のとき、黒い翼が体の前面へ回り込み、顔まで覆い隠すように閉じる
 * - 広げた瞬間（whiteMode 0->1）に、翼・ドレスが純白になり、肌も透き通る白磁トーンへ覚醒
 */
export const GoddessRig: React.FC<{ pose: RigPose }> = ({ pose }) => {
  const { size, t, wingOpen, wingShield, wind, eyesClosed, whiteEyes, whiteMode, rimGlow, hd } =
    pose;

  const breath = Math.sin(t * 1.25);
  const bodyBreathY = breath * 2.5;

  // 翼の開閉（サビで16:9画面の左右いっぱいまで大きく羽ばたく迫力シルエット）
  const slowWingBreath = Math.sin(t * 1.15) * (1.2 + wingOpen * 1.8) * (1 - wingShield * 0.7);
  const wingScaleX = 0.56 + wingOpen * 0.72; // 最大 1.28倍まで横へ大きく広げる
  const wingScaleY = 0.88 + wingOpen * 0.22; // 最大 1.10倍
  const wingDropY = (1 - wingOpen) * (size * 0.035) - wingOpen * (size * 0.018);

  const wingLDeg = -11 + wingOpen * 51 + slowWingBreath; // 最大 +40度まで天高くV字に大きく広げる
  const wingRDeg = 11 - wingOpen * 34 - slowWingBreath;

  // 顔まで隠す前面シールド翼の配置（wingShield=1 で左右の翼が中央へ抱え込むように顔〜体を覆う）
  const shieldShiftX = size * (0.145 * wingShield);
  const shieldLiftY = -size * (0.045 * wingShield);
  const shieldScaleX = 0.72 + (1 - wingShield) * 0.25;
  const shieldScaleY = 1.04;
  const shieldLDeg = 18 * wingShield - (1 - wingShield) * 14;
  const shieldRDeg = -14 * wingShield + (1 - wingShield) * 14;

  // 髪・ドレス裾の上品でゆっくりした揺らぎ
  const hairSway1 = Math.sin(t * 0.9) * (0.4 + wind * 0.9);
  const hairSway2 = Math.sin(t * 1.05 + 1.1) * (0.4 + wind * 1.0);
  const hairStrands = Math.sin(t * 1.35 + 0.6) * (0.6 + wind * 1.3);
  const dressSwayL = Math.sin(t * 0.85) * (0.35 + wind * 0.85);
  const dressSwayR = Math.sin(t * 0.9 + 1.4) * (0.35 + wind * 0.85);

  // 肌の白磁トーン補正（白い神のときに肌が黒ずまず透き通るように白く明るくする）
  const skinBright = 1.04 + whiteMode * 0.24;
  const skinContrast = 1.0 - whiteMode * 0.06;
  const skinSat = 1.0 - whiteMode * 0.28;
  const skinFilter = `brightness(${skinBright.toFixed(2)}) contrast(${skinContrast.toFixed(
    2
  )}) saturate(${skinSat.toFixed(2)})`;

  // 髪の明るさ（白い神のとき銀髪もさらに透き通る白銀へ）
  const hairFilter =
    whiteMode > 0.05
      ? `brightness(${(1 + whiteMode * 0.16).toFixed(2)}) contrast(0.98)`
      : undefined;

  const wingFilter =
    rimGlow > 0.04 || whiteMode > 0.05
      ? `drop-shadow(0 0 ${Math.round(12 + rimGlow * 20 + whiteMode * 14)}px rgba(${
          whiteMode > 0.35 ? "235, 242, 255" : "255, 130, 195"
        }, ${(rimGlow * 0.35 + whiteMode * 0.38).toFixed(2)}))`
      : undefined;

  const eyeGlowAlpha = whiteEyes * (1 - eyesClosed) * (1 - wingShield);
  const backWingOpacity = Math.max(0, 1 - wingShield * 1.35);

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
      }}
    >
      {/* 02: 台座 */}
      <LayerImg src={L("02_pedestal.png")} />

      {/* 体ルート */}
      <div
        style={{
          ...layerStyle,
          transform: `translateY(${(bodyBreathY / 2048) * size}px)`,
        }}
      >
        {/* 背後の翼（通常・サビ展開時） */}
        {backWingOpacity > 0.01 && (
          <div style={{ ...layerStyle, opacity: backWingOpacity }}>
            <div
              style={{
                ...layerStyle,
                transformOrigin: "45.8% 33.5%",
                transform: `translateY(${wingDropY.toFixed(1)}px) rotate(${wingLDeg.toFixed(
                  2
                )}deg) scale(${wingScaleX.toFixed(3)}, ${wingScaleY.toFixed(3)})`,
                filter: wingFilter,
              }}
            >
              <MorphLayer file="03_wing_L_base.png" whiteMode={whiteMode} hd={hd} />
              <MorphLayer file="04_wing_L_upper.png" whiteMode={whiteMode} hd={hd} />
              <MorphLayer file="05_wing_L_middle.png" whiteMode={whiteMode} hd={hd} />
              <MorphLayer file="06_wing_L_primary.png" whiteMode={whiteMode} hd={hd} />
              <MorphLayer file="07_wing_L_detail.png" whiteMode={whiteMode} hd={hd} />
            </div>

            {/* 右翼：1・2番サビ(黒)は元の非対称シルエット、ラスサビ(白覚醒)は両翼が大きく正面へ広がる完全対称シルエット */}
            {whiteMode < 0.5 ? (
              <div
                style={{
                  ...layerStyle,
                  transformOrigin: "54.2% 33.5%",
                  transform: `translateY(${wingDropY.toFixed(1)}px) rotate(${wingRDeg.toFixed(
                    2
                  )}deg) scale(${wingScaleX.toFixed(3)}, ${wingScaleY.toFixed(3)})`,
                  filter: wingFilter,
                }}
              >
                <MorphLayer file="08_wing_R_base.png" whiteMode={whiteMode} />
                <MorphLayer file="09_wing_R_upper.png" whiteMode={whiteMode} />
                <MorphLayer file="10_wing_R_middle.png" whiteMode={whiteMode} />
                <MorphLayer file="11_wing_R_primary.png" whiteMode={whiteMode} />
                <MorphLayer file="12_wing_R_detail.png" whiteMode={whiteMode} />
              </div>
            ) : (
              <div
                style={{
                  ...layerStyle,
                  transformOrigin: "50.0% 33.5%",
                  transform: `scaleX(-1)`,
                }}
              >
                <div
                  style={{
                    ...layerStyle,
                    transformOrigin: "45.8% 33.5%",
                    transform: `translateY(${wingDropY.toFixed(1)}px) rotate(${(
                      wingLDeg * 0.96 +
                      1.2
                    ).toFixed(2)}deg) scale(${(wingScaleX * 1.02).toFixed(3)}, ${(
                      wingScaleY * 1.02
                    ).toFixed(3)})`,
                    filter: wingFilter,
                  }}
                >
                  <MorphLayer file="03_wing_L_base.png" whiteMode={whiteMode} />
                  <MorphLayer file="04_wing_L_upper.png" whiteMode={whiteMode} />
                  <MorphLayer file="05_wing_L_middle.png" whiteMode={whiteMode} />
                  <MorphLayer file="06_wing_L_primary.png" whiteMode={whiteMode} />
                  <MorphLayer file="07_wing_L_detail.png" whiteMode={whiteMode} />
                </div>
              </div>
            )}
          </div>
        )}

        {/* 後ろ髪 */}
        <LayerImg
          src={pickL("23_hair_back.png", hd)}
          origin="50.0% 20.0%"
          transform={`rotate(${hairSway1.toFixed(2)}deg)`}
          filter={hairFilter}
        />

        {/* 脚・ドレス */}
        <LayerImg src={L("19_leg.png")} filter={skinFilter} />
        <MorphLayer file="16_dress_lower.png" whiteMode={whiteMode} />
        <MorphLayer
          file="17_dress_fabric_L.png"
          whiteMode={whiteMode}
          origin="45.0% 43.0%"
          transform={`rotate(${dressSwayL.toFixed(2)}deg)`}
        />
        <MorphLayer
          file="18_dress_fabric_R.png"
          whiteMode={whiteMode}
          origin="55.0% 43.0%"
          transform={`rotate(${dressSwayR.toFixed(2)}deg)`}
        />

        {/* 胴体・左右の腕（白磁の肌トーン補正適用） */}
        <MorphLayer file="13_body.png" whiteMode={whiteMode} hd={hd} filter={skinFilter} />
        <LayerImg src={pickL("14_arm_L.png", hd)} filter={skinFilter} />
        <LayerImg src={pickL("15_arm_R.png", hd)} filter={skinFilter} />

        {/* 頭・表情（白磁の肌トーン補正適用） */}
        <LayerImg src={pickL("20_head.png", hd)} filter={skinFilter} />
        {/* サビで白く開く目：2048px元絵の瞳内部のみをピクセル精度でマット白目化（SVG線なし・拡大しても自然） */}
        {eyeGlowAlpha > 0.01 && (
          <LayerImg
            src={pickL("20_head_white_eyes.png", hd)}
            opacity={eyeGlowAlpha}
            filter={skinFilter}
          />
        )}
        <LayerImg src={pickL("21_eyes_closed.png", hd)} opacity={eyesClosed} filter={skinFilter} />

        {/* 前髪・サイド髪・後れ毛 */}
        <LayerImg
          src={pickL("24_hair_front_L.png", hd)}
          origin="49.5% 19.5%"
          transform={`rotate(${(hairSway1 * 0.7).toFixed(2)}deg)`}
          filter={hairFilter}
        />
        <LayerImg
          src={pickL("25_hair_front_R.png", hd)}
          origin="50.5% 19.5%"
          transform={`rotate(${(hairSway2 * 0.7).toFixed(2)}deg)`}
          filter={hairFilter}
        />
        <LayerImg
          src={pickL("26_hair_side_L.png", hd)}
          origin="47.0% 20.0%"
          transform={`rotate(${hairSway1.toFixed(2)}deg)`}
          filter={hairFilter}
        />
        <LayerImg
          src={pickL("27_hair_side_R.png", hd)}
          origin="53.0% 20.0%"
          transform={`rotate(${hairSway2.toFixed(2)}deg)`}
          filter={hairFilter}
        />
        <LayerImg
          src={pickL("28_hair_strands.png", hd)}
          origin="50.0% 19.5%"
          transform={`rotate(${hairStrands.toFixed(2)}deg)`}
          filter={hairFilter}
        />

        {/* 前面シールド翼（ラスサビ直前に黒い翼が顔と体の前へ閉じて覆い隠す！） */}
        {wingShield > 0.01 && (
          <div
            style={{
              ...layerStyle,
              opacity: Math.min(1, wingShield * 1.4),
              filter: "drop-shadow(0 12px 26px rgba(0, 0, 0, 0.85))",
            }}
          >
            {/* 左翼を中央・上方へ回り込ませて顔と体を覆う */}
            <div
              style={{
                ...layerStyle,
                transformOrigin: "45.8% 33.5%",
                transform: `translate(${shieldShiftX.toFixed(1)}px, ${(
                  shieldLiftY - size * 0.03 * wingShield
                ).toFixed(1)}px) rotate(${shieldLDeg.toFixed(2)}deg) scale(${shieldScaleX.toFixed(
                  3
                )}, ${shieldScaleY.toFixed(3)})`,
              }}
            >
              <LayerImg src={L("03_wing_L_base.png")} />
              <LayerImg src={L("04_wing_L_upper.png")} />
              <LayerImg src={L("05_wing_L_middle.png")} />
              <LayerImg src={L("06_wing_L_primary.png")} />
              <LayerImg src={L("07_wing_L_detail.png")} />
            </div>

            {/* 右翼を中央へ抱え込んで顔まで完全に覆い隠す */}
            <div
              style={{
                ...layerStyle,
                transformOrigin: "54.2% 33.5%",
                transform: `translate(${(-shieldShiftX * 1.15).toFixed(1)}px, ${shieldLiftY.toFixed(
                  1
                )}px) rotate(${shieldRDeg.toFixed(2)}deg) scale(${shieldScaleX.toFixed(
                  3
                )}, ${shieldScaleY.toFixed(3)})`,
              }}
            >
              <LayerImg src={L("08_wing_R_base.png")} />
              <LayerImg src={L("09_wing_R_upper.png")} />
              <LayerImg src={L("10_wing_R_middle.png")} />
              <LayerImg src={L("11_wing_R_primary.png")} />
              <LayerImg src={L("12_wing_R_detail.png")} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
