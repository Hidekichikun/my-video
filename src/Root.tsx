import "./index.css";
import { Composition, Folder } from "remotion";

// ---- MV（六ツ扉ほか・2026年〜） ----
import { EnshuLoveCompositions } from "./EnshuLove/Compositions";
import { CosineCompositions } from "./Cosine/Compositions";
import { SineCompositions } from "./Sine/Compositions";
import { SquaredCompositions } from "./Squared/Compositions";
import { GyudonCompositions } from "./Gyudon/Compositions";
import { ForwardGlow } from "./ForwardGlow";
import { ForwardGlowV2 } from "./ForwardGlowV2";
import { ICloseMyMind } from "./ICloseMyMind";
import { ICloseMyMindLyric } from "./ICloseMyMind/LyricV3";
import { FireInMySensesLyric } from "./FireInMySenses/LyricMV";
import { JiGaMe } from "./JiGaMe";
import { IllFindYouAgain, ILL_FIND_YOU_AGAIN_DURATION } from "./IllFindYouAgain";
import { CircleZero, CIRCLE_ZERO_DURATION } from "./CircleZero";
import { CircleZeroShort, SHORT_CUTS as CZ_SHORT_CUTS, shortFrames as czShortFrames } from "./CircleZero/Short";
import { CircleZeroTypeShort, TYPE_CUTS as CZ_TYPE_CUTS, typeFrames as czTypeFrames } from "./CircleZero/ShortType";
import { CircleZeroIllustShort, ILLUST_CUTS_PROPS as CZ_IL_CUTS, illustFrames as czIlFrames } from "./CircleZero/ShortIllust";
import { LumiaSlideOperation } from "./LumiaBeginningSea";
import { SekaiMadaTochu, SEKAI_DURATION } from "./SekaiMadaTochu";
import { SekaiMadaTochuHeartFull, HEART_FULL_DURATION } from "./SekaiMadaTochuHeartFull";
import { SekaiEyeShort, SEKAI_EYE_SHORT, sekaiEyeShortFrames } from "./SekaiMadaTochu/EyeShort";
import { Shiro, SHIRO_DURATION } from "./Shiro";
import { ShiroShort, SHIRO_SHORT_CUTS, shiroShortFrames } from "./Shiro/Short";
import { DecemberLightsProto, DECEMBER_LIGHTS_PROTO_DURATION } from "./DecemberLights";
import { DecemberLightsFull } from "./DecemberLights/FullMV";
import { DecemberLightsShortV } from "./DecemberLights/Short";
import { FULL_FRAMES as DL_FULL_FRAMES, SHORTS as DL_SHORTS, shortFrames as dlShortFrames } from "./DecemberLights/fullData";
import { ImNotThatStrong, IM_NOT_THAT_STRONG_DURATION } from "./ImNotThatStrong";
import { ImNotThatStrongFlow, IM_NOT_THAT_STRONG_FLOW_DURATION } from "./ImNotThatStrongFlow";
import { Kotonoha, KOTONOHA_MV_DURATION, KOTONOHA_MV_FPS } from "./Kotonoha";
import { KotonohaShort, KOTONOHA_SHORT_DURATION } from "./Kotonoha/Short";
import { KotonohaShortPackCompositions } from "./Kotonoha/ShortsPack";
import { DuetaShort, DUETA_SHORT_FRAMES } from "./Dueta/Short";
import { NijuMensoFullCompositions } from "./NijuMenso/FullMV";
import { Lumia, LUMIA_DURATION } from "./Lumia";

// ---- 社畜シリーズ（ドット絵MV） ----
import { ShachoChikyu, SHACHO_CHIKYU_DURATION } from "./ShachoChikyu";
import { KachoKaisha, KACHO_KAISHA_DURATION } from "./KachoKaisha";
import { ShachikuWelcome, SHACHIKU_WELCOME_DURATION } from "./ShachikuWelcome";
import { BuchoChijo, BUCHO_CHIJO_DURATION } from "./BuchoChijo";
import { KeitoraOjisan, KEITORA_OJISAN_DURATION } from "./KeitoraOjisan";

// ---- 解説動画（急に詳しくなりたいチャンネル） ----
import { KamakuraPrevis } from "./KamakuraPrevis";
import { KamakuraFull } from "./KamakuraPrevis/Full";
import { PyramidPrevis, PYRAMID_PREVIS_DURATION } from "./PyramidPrevis";
import { PyramidChapter, PyramidFull, PYRAMID_CHAPTERS, PYRAMID_FULL_DURATION } from "./PyramidFull";
import { Pyramid2Chapter, Pyramid2Full, PYRAMID2_CHAPTERS, PYRAMID2_FULL_DURATION } from "./Pyramid2Full";
import { MathGachaChapter, MathGachaFull, MATHGACHA_CHAPTERS, MATHGACHA_FULL_DURATION } from "./MathGachaFull";
import { AirconChapter, AirconFull, Aircon_CHAPTERS, Aircon_FULL_DURATION } from "./AirconFull";

// ---- 語り・昔話 ----
import { JigokuEmaki, JIGOKU_EMAKI_DURATION } from "./JigokuEmaki";

// ---- アーカイブ（2025年〜2026年初めのリリックMV） ----
import { LyricVideo } from "./LyricVideo";
import { GlitchCandy } from "./GlitchCandy";
import { WorldHateProtocol } from "./WorldHateProtocol";
import { Chikichihi } from "./Chikichihi";
import { Freedom } from "./Freedom";
import { OhanaBatake } from "./OhanaBatake";
import { Dokkoisho } from "./Dokkoisho";
import { Poppo } from "./Poppo";
import { Seasons } from "./Seasons";
import { Setsubunn } from "./Setsubunn";
import { MahouShojoTanabe } from "./MahouShojoTanabe";
import { NichijoTakagi } from "./NichijoTakagi";
import { HarakataNabe } from "./HarakataNabe";

// Studio のサイドバーは <Folder> 単位でまとまる。Folder 名は英数字とハイフンのみ。
const HD = { fps: 30, width: 1920, height: 1080 } as const;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="MV">
        <EnshuLoveCompositions />
        <Folder name="Cosine"><CosineCompositions /></Folder>
        <Folder name="Sine"><SineCompositions /></Folder>
        <Folder name="Squared"><SquaredCompositions /></Folder>
        <Folder name="Gyudon"><GyudonCompositions /></Folder>

        <Folder name="CircleZero">
          {/* CIRCLE Ø 3:43（曲3:42＋暗転1.5秒） */}
          <Composition id="CircleZero" component={CircleZero} durationInFrames={CIRCLE_ZERO_DURATION} {...HD} />
          {/* ショート（縦・イラスト版）: sabi / sabi15 */}
          {Object.entries(CZ_IL_CUTS).map(([k, p]) => (
            <Composition key={`czil-${k}`} id={`CircleZeroIllustShort-${k}`} component={CircleZeroIllustShort} defaultProps={p} durationInFrames={czIlFrames(p)} fps={30} width={1080} height={1920} />
          ))}
          {/* ショート（縦・タイポグラフィ版）: sabi / sabi15 */}
          {Object.entries(CZ_TYPE_CUTS).map(([k, p]) => (
            <Composition key={`czty-${k}`} id={`CircleZeroTypeShort-${k}`} component={CircleZeroTypeShort} defaultProps={p} durationInFrames={czTypeFrames(p)} fps={30} width={1080} height={1920} />
          ))}
          {/* ショート（縦）: sabi / sabi15 / ending */}
          {Object.entries(CZ_SHORT_CUTS).map(([k, p]) => (
            <Composition key={`cz-${k}`} id={`CircleZeroShort-${k}`} component={CircleZeroShort} defaultProps={p} durationInFrames={czShortFrames(p)} fps={30} width={1080} height={1920} />
          ))}
        </Folder>

        <Composition id="ForwardGlow" component={ForwardGlow} durationInFrames={5400} {...HD} />
        <Composition id="ForwardGlowV2" component={ForwardGlowV2} durationInFrames={5400} {...HD} />
        <Composition id="ICloseMyMind" component={ICloseMyMind} durationInFrames={7245} {...HD} />
        {/* I close my mind v3：1枚絵＋グリッチのリリックMV */}
        <Composition id="ICloseMyMindLyric" component={ICloseMyMindLyric} durationInFrames={7245} {...HD} />
        {/* Fire in my senses：1枚絵＋雪ループ＋火の粉のリリックMV */}
        <Composition id="FireInMySensesLyric" component={FireInMySensesLyric} durationInFrames={6525} {...HD} />
        {/* 4:52 (292s * 30fps) */}
        <Composition id="IllFindYouAgain" component={IllFindYouAgain} durationInFrames={ILL_FIND_YOU_AGAIN_DURATION} {...HD} />
        {/* 3:50 (230s * 30fps), lets the audio finish after the final lyric. */}
        <Composition id="JiGaMe" component={JiGaMe} durationInFrames={6900} {...HD} />
        {/* Title card + scene 1 + scene 2 + end card (33.3s) */}
        <Composition id="Lumia" component={Lumia} durationInFrames={LUMIA_DURATION} {...HD} />
        <Composition id="LumiaSlideOperation" component={LumiaSlideOperation} durationInFrames={2700} {...HD} />

        {/* 世界はまだ途中: Midjourney → Codex → Gemini(Veo) → ここで組み立て */}
        <Composition id="SekaiMadaTochu" component={SekaiMadaTochu} durationInFrames={SEKAI_DURATION} {...HD} />
        {/* 世界はまだ途中（塗り絵→アニメ→リアル＋3D突破 フルMV 16:9） */}
        <Composition id="SekaiMadaTochuHeartFull" component={SekaiMadaTochuHeartFull} durationInFrames={HEART_FULL_DURATION} {...HD} />
        {/* 世界はまだ途中 瞳ショート（縦）: ジャケの瞳の中の景色が変わっていく。Suno 用は silent で */}
        <Composition id="SekaiEyeShort" component={SekaiEyeShort} defaultProps={SEKAI_EYE_SHORT} durationInFrames={sekaiEyeShortFrames(SEKAI_EYE_SHORT)} fps={30} width={1080} height={1920} />
        {/* I'm not that strong（六ツ扉）: 28レイヤー透過パペット＋完全音ハメMV、イラスト切替にグリッチ */}
        <Composition id="ImNotThatStrong" component={ImNotThatStrong} durationInFrames={IM_NOT_THAT_STRONG_DURATION} {...HD} />
        <Composition id="ImNotThatStrongFlow" component={ImNotThatStrongFlow} durationInFrames={IM_NOT_THAT_STRONG_FLOW_DURATION} {...HD} fps={60} />
        {/* 白（六ツ扉）: 3枚のキービジュアル＋雪・HUD・ホワイトアウトのリリックMV */}
        <Composition id="Shiro" component={Shiro} durationInFrames={SHIRO_DURATION} {...HD} />
        {/* 白 先行ショート（縦）: sabi=12/18, front=12/21, verse=12/23, release=12/25 */}
        {Object.entries(SHIRO_SHORT_CUTS).map(([k, p]) => (
          <Composition key={`shiro-${k}`} id={`ShiroShort-${k}`} component={ShiroShort} defaultProps={p} durationInFrames={shiroShortFrames(p)} fps={30} width={1080} height={1920} />
        ))}
        {/* December Lights 3D カメラプロトタイプ（1:11〜1:33 Pre-Chorus→Chorus1） */}
        <Composition id="DecemberLightsProto" component={DecemberLightsProto} durationInFrames={DECEMBER_LIGHTS_PROTO_DURATION} {...HD} />
        <Composition id="DecemberLights" component={DecemberLightsFull} durationInFrames={DL_FULL_FRAMES} {...HD} />
        {DL_SHORTS.map((p) => (
          <Composition key={`dl-${p.id}`} id={`DecemberLightsShort-${p.id}`} component={DecemberLightsShortV} defaultProps={p} durationInFrames={dlShortFrames(p)} fps={30} width={1080} height={1920} />
        ))}
        {/* 言の葉葬: 月夜7層＋姫8層パララックス＋小面・般若マスク＋炎・火の粉のフルMV */}
        <Composition id="Kotonoha" component={Kotonoha} durationInFrames={KOTONOHA_MV_DURATION} {...HD} fps={KOTONOHA_MV_FPS} />
        <Composition id="KotonohaShort" component={KotonohaShort} durationInFrames={KOTONOHA_SHORT_DURATION} fps={30} width={1080} height={1920} />
        <Folder name="KotonohaShorts">
          <KotonohaShortPackCompositions />
        </Folder>
        <Composition id="DuetaShort" component={DuetaShort} durationInFrames={DUETA_SHORT_FRAMES} fps={30} width={1080} height={1920} />
        {/* 二重面相: フルMV 4:18（id は NijuMenso）と、検証プロトタイプ 0:45〜1:19（id は NijuMensoProto） */}
        <NijuMensoFullCompositions />
      </Folder>

      <Folder name="Shachiku-series">
        {/* 社長、ここは地球です 3:37 (217.6s * 30fps) */}
        <Composition id="ShachoChikyu" component={ShachoChikyu} durationInFrames={SHACHO_CHIKYU_DURATION} {...HD} />
        {/* 課長、ここは会社です 5:53（曲5:36＋寸劇12秒＋余白5秒） */}
        <Composition id="KachoKaisha" component={KachoKaisha} durationInFrames={KACHO_KAISHA_DURATION} {...HD} />
        {/* ウェルカム・トゥ・ザ・社畜！ 4:12（曲3:50＋寸劇18秒＋余白4秒） */}
        <Composition id="ShachikuWelcome" component={ShachikuWelcome} durationInFrames={SHACHIKU_WELCOME_DURATION} {...HD} />
        {/* 部長、ここは地上です！ 4:09（曲3:46＋寸劇19.8秒＋余白3秒） */}
        <Composition id="BuchoChijo" component={BuchoChijo} durationInFrames={BUCHO_CHIJO_DURATION} {...HD} />
        {/* 軽トラのおじさん 5:05（曲4:41＋テープストップと寸劇21秒＋余白3秒） */}
        <Composition id="KeitoraOjisan" component={KeitoraOjisan} durationInFrames={KEITORA_OJISAN_DURATION} {...HD} />
      </Folder>

      <Folder name="Explainer">
        <Composition id="KamakuraFull" component={KamakuraFull} durationInFrames={1800} {...HD} />
        <Composition id="KamakuraPrevis" component={KamakuraPrevis} durationInFrames={450} {...HD} />
        {/* 全11章の代表ショットを約2分に縮めたダイジェスト */}
        <Composition id="PyramidPrevis" component={PyramidPrevis} durationInFrames={PYRAMID_PREVIS_DURATION} {...HD} />
        {/* 本編：全11章＋クレジット。尺は音声の長さから決まる */}
        <Composition id="PyramidFull" component={PyramidFull} durationInFrames={PYRAMID_FULL_DURATION} {...HD} />
        <Folder name="Pyramid-chapters">
          {PYRAMID_CHAPTERS.map((c) => (
            <Composition key={c.id} id={`PyramidCh${c.id}`} component={PyramidChapter} defaultProps={{ chapterId: c.id }} durationInFrames={c.durationInFrames} {...HD} />
          ))}
        </Folder>
        <Composition id="Pyramid2Full" component={Pyramid2Full} durationInFrames={PYRAMID2_FULL_DURATION} {...HD} />
        <Folder name="Pyramid2-chapters">
          {PYRAMID2_CHAPTERS.map((c) => (
            <Composition key={c.id} id={`Pyramid2Ch${c.id}`} component={Pyramid2Chapter} defaultProps={{ chapterId: c.id }} durationInFrames={c.durationInFrames} {...HD} />
          ))}
        </Folder>
        {/* 数学講義 シーズン1 #1「1%のガチャ、100回引けば当たる？」。いまは00章と02章だけ組み済み */}
        <Composition id="MathGachaFull" component={MathGachaFull} durationInFrames={MATHGACHA_FULL_DURATION} {...HD} />
        <Folder name="MathGacha-chapters">
          {MATHGACHA_CHAPTERS.map((c) => (
            <Composition key={c.id} id={`MathGachaCh${c.id}`} component={MathGachaChapter} defaultProps={{ chapterId: c.id }} durationInFrames={c.durationInFrames} {...HD} />
          ))}
        </Folder>
        {/* 急に詳しく「エアコンの仕組み」本編：全9章＋クレジット。尺は音声の長さから決まる */}
        <Composition id="AirconFull" component={AirconFull} durationInFrames={Aircon_FULL_DURATION} {...HD} />
        <Folder name="Aircon-chapters">
          {Aircon_CHAPTERS.map((c) => (
            <Composition key={c.id} id={`AirconCh${c.id}`} component={AirconChapter} defaultProps={{ chapterId: c.id }} durationInFrames={c.durationInFrames} {...HD} />
          ))}
        </Folder>
      </Folder>

      <Folder name="Katari">
        <Composition id="JigokuEmaki" component={JigokuEmaki} durationInFrames={JIGOKU_EMAKI_DURATION} {...HD} />
      </Folder>

      <Folder name="Archive-2025">
        {/* 3m 50s * 30fps (230 seconds * 30fps) */}
        <Composition id="FireInMySenses1" component={LyricVideo} durationInFrames={6900} {...HD} />
        <Composition id="GlitchCandy" component={GlitchCandy} durationInFrames={9900} {...HD} />
        {/* 3m25s at 30fps (WORLD_HATE.PROTOCOL - matches audio length) */}
        <Composition id="WorldHateProtocol" component={WorldHateProtocol} durationInFrames={6150} {...HD} />
        {/* ~3m26s track, padded with extra tail for final captions */}
        <Composition id="Chikichihi" component={Chikichihi} durationInFrames={7200} {...HD} />
        {/* ~2m 47s track + short tail */}
        <Composition id="Freedom" component={Freedom} durationInFrames={5100} {...HD} />
        <Composition id="OhanaBatake" component={OhanaBatake} durationInFrames={7200} {...HD} />
        <Composition id="Dokkoisho" component={Dokkoisho} durationInFrames={6600} {...HD} />
        {/* Extend to 3:22. */}
        <Composition id="Poppo1" component={Poppo} durationInFrames={6060} {...HD} />
        {/* Extend to 3:30. */}
        <Composition id="Seasons" component={Seasons} durationInFrames={6300} {...HD} />
        {/* 3:00 (180s * 30fps) */}
        <Composition id="Setsubunn" component={Setsubunn} durationInFrames={5400} {...HD} />
        {/* 3:35 (215s * 30fps) */}
        <Composition id="MahouShojoTanabe" component={MahouShojoTanabe} durationInFrames={6450} {...HD} />
        {/* 3:30 (210s * 30fps) */}
        <Composition id="NichijoTakagi" component={NichijoTakagi} durationInFrames={6300} {...HD} />
        {/* 4:20 (260s * 30fps) */}
        <Composition id="HarakataNabe" component={HarakataNabe} durationInFrames={7800} {...HD} />
      </Folder>
    </>
  );
};
