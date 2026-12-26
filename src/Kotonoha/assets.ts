import { staticFile } from 'remotion';

/** 演出の打点・ショートの基準にしているコマ数 */
export const KOTONOHA_FPS = 30;
/** 本編MVの書き出しのコマ数 */
export const KOTONOHA_MV_FPS = 60;
/** Temporary audio (Kotonoha_koto_WAVmix.wav) measured duration: 384.85s + 2.15s tail = 387s */
export const KOTONOHA_SONG_LEN = 384.85;
export const KOTONOHA_DURATION = Math.ceil((KOTONOHA_SONG_LEN + 2.15) * KOTONOHA_FPS);
export const KOTONOHA_MV_DURATION = Math.ceil((KOTONOHA_SONG_LEN + 2.15) * KOTONOHA_MV_FPS);

export const KOTONOHA_ASSETS = {
  /** Swap this single file when the mastered WAV is ready */
  audio: staticFile('kotonoha/audio.wav'),

  /** Princess indoor 8-layer parallax stack */
  layers: {
    background: staticFile('kotonoha/layers/01_background.jpeg'),
    bodyKimono: staticFile('kotonoha/layers/02_body_kimono.png'),
    handsPrayer: staticFile('kotonoha/layers/03_hands_prayer.png'),
    hairBack: staticFile('kotonoha/layers/04_hair_back.png'),
    faceNeck: staticFile('kotonoha/layers/05_face_neck.png'),
    faceNeckWithHair: staticFile('kotonoha/layers/05_face_neck_with_hair.png'),
    hairFrontLeft: staticFile('kotonoha/layers/06_hair_front_left.png'),
    hairFrontRight: staticFile('kotonoha/layers/07_hair_front_right.png'),
  },

  /** Moonlit palace exterior 7-layer parallax stack */
  exterior: {
    sky: staticFile('kotonoha/exterior/01_sky.jpeg'),
    moon: staticFile('kotonoha/exterior/02_moon.png'),
    clouds: staticFile('kotonoha/exterior/03_clouds.png'),
    mountains: staticFile('kotonoha/exterior/04_mountains.png'),
    mist: staticFile('kotonoha/exterior/05_mist.png'),
    building: staticFile('kotonoha/exterior/06_building.png'),
    windowLight: staticFile('kotonoha/exterior/07_window_light.png'),
  },

  /** Curated key visuals + new pure-black studio masks */
  stills: {
    himeOpen: staticFile('kotonoha/stills/01_hime_open.png'),
    himeClosed: staticFile('kotonoha/stills/02_hime_closed.png'),
    himeRelease: staticFile('kotonoha/stills/03_hime_release.png'),
    himeCloseup: staticFile('kotonoha/stills/04_hime_closeup.png'),
    koomoteBlack: staticFile('kotonoha/stills/05_koomote_black.png'),
    hannyaBlack: staticFile('kotonoha/stills/06_hannya_black.png'),
    fallenMasks: staticFile('kotonoha/stills/07_fallen_masks.webp'),
    bgIndoor: staticFile('kotonoha/stills/08_bg_indoor.png'),
    bgMoon: staticFile('kotonoha/stills/09_bg_moon.webp'),
    fireBlack: staticFile('kotonoha/stills/10_fire_black.png'),
    sakuraNightA: staticFile('kotonoha/stills/11_sakura_night_a.png'),
    sakuraNightB: staticFile('kotonoha/stills/12_sakura_night_b.png'),
    emptyHallSpring: staticFile('kotonoha/stills/13_empty_hall_spring.png'),
    motoeWide: staticFile('kotonoha/stills/14_motoe_wide.png'),
    fallenMasksEmber: staticFile('kotonoha/stills/15_fallen_masks_ember.png'),
    hannyaTemple: staticFile('kotonoha/stills/16_hannya_temple.png'),
    hallAllAsh: staticFile('kotonoha/stills/17_hall_all_ash.jpg'),
    koomoteBack: staticFile('kotonoha/stills/18_koomote_back.jpg'),
    himeBack: staticFile('kotonoha/stills/19_hime_back.jpg'),
    /** 15 から古い般若を消した背景（scripts/kotonoha_flow_assets.py） */
    fallenPlate: staticFile('kotonoha/stills/20_fallen_plate.jpg'),
  },

  /** Transparent / cutout masks for placing on the 8-layer Princess (between faceNeck and front hair) */
  masks: {
    koomoteWood: staticFile('kotonoha/masks/koomote_wood.png'),
    /** 切り抜きのゴミと顎の欠けを直した版（scripts/kotonoha_flow_assets.py） */
    hannyaWood: staticFile('kotonoha/masks/hannya_clean.png'),
    /** 姫がかぶる小面。前髪で半分隠れる眉を消してある */
    koomoteWorn: staticFile('kotonoha/masks/koomote_worn.png'),
    /** 割れきった小面と、ひびの広がりの地図（scripts/kotonoha_cracks.py） */
    koomoteCracked: staticFile('kotonoha/masks/koomote_cracked.png'),
    crackMap: staticFile('kotonoha/masks/crack_map.png'),
    koomoteBack: staticFile('kotonoha/masks/koomote_back.png'),
    himeBack: staticFile('kotonoha/masks/hime_back.png'),
    /** 木目のノイズ（毎コマ計算すると重いので焼き込んだもの） */
    koomoteGrain: staticFile('kotonoha/masks/grain_koomote.png'),
    hannyaGrain: staticFile('kotonoha/masks/grain_hannya.png'),
    hannyaTempleCutout: staticFile('kotonoha/masks/hannya_temple_cutout.png'),
    koomoteIntact: staticFile('kotonoha/masks/koomote_intact.png'),
    koomoteNoTear: staticFile('kotonoha/masks/koomote_notear.png'),
    koomoteTear: staticFile('kotonoha/masks/koomote_tear.png'),
    hannyaNoTear: staticFile('kotonoha/masks/hannya_notear.png'),
    hannyaTear: staticFile('kotonoha/masks/hannya_tear.png'),
  },

  /** Video overlays & motion plates (8s loops) */
  video: {
    smooth: staticFile('kotonoha/video/smooth.mp4'),
    fire: staticFile('kotonoha/video/fire.mp4'),
    embers: staticFile('kotonoha/video/embers.mp4'),
    maskWeathering: staticFile('kotonoha/video/mask_weathering.mp4'),
    himeTearCloseup: staticFile('kotonoha/video/hime_tear_closeup.mp4'),
    outroMaskTear: staticFile('kotonoha/video/outro_mask_tear.mp4'),
    /** 本編の再生速度に合わせて60fpsへ補間した版（等速で再生する。scripts/kotonoha_retime.py） */
    maskWeathering60: staticFile('kotonoha/video/mask_weathering_60.mp4'),
    himeTearCloseup60: staticFile('kotonoha/video/hime_tear_closeup_60.mp4'),
    outroMaskTear60: staticFile('kotonoha/video/outro_mask_tear_60.mp4'),
  },

  /** Local fonts in public/fonts/ */
  fonts: {
    shipporiMedium: staticFile('fonts/ShipporiMincho-Medium.ttf'),
    shipporiSemiBold: staticFile('fonts/ShipporiMincho-SemiBold.ttf'),
    genkaiMincho: staticFile('fonts/GenkaiMincho.ttf'),
    glitchMincho: staticFile('fonts/ToroNoGlitchMinchoH3.otf'),
    cormorantItalic: staticFile('fonts/CormorantGaramond-Italic-VF.ttf'),
  },
} as const;
