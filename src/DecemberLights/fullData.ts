import { getInputProps } from "remotion";

// December Lights — フル尺MV（4:49.6）と縦ショート3本の共通データ
// 時刻はすべて曲全体の秒数 songSec に統一する（mv/December Lights/フル尺構成表.md v2 準拠）

export const FPS = 30;
export const FULL_W = 1920;
export const FULL_H = 1080;
export const SHORT_W = 1080;
export const SHORT_H = 1920;
export const SONG_SEC = 289.6;
export const FULL_FRAMES = Math.round(SONG_SEC * FPS); // 8688

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smoothstep = (e0: number, e1: number, x: number): number => {
  const t = clamp01((x - e0) / Math.max(1e-6, e1 - e0));
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t: number): number => {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};
export const easeOut = (t: number, p = 2.4): number => 1 - Math.pow(1 - clamp01(t), p);

export const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* ------------------------------------------------------------------ */
/* 拍パルス：実測アンカーごとに位相をリセット（4分50秒のズレ蓄積を防ぐ）  */
/* ------------------------------------------------------------------ */
export const BPM = 100.4;
export const BEAT = 60 / BPM;
export const BEAT_ANCHORS = [11.2, 79.0, 153.98, 224.0] as const;

const anchorFor = (songSec: number): number => {
  let a: number = BEAT_ANCHORS[0];
  for (const x of BEAT_ANCHORS) if (songSec >= x - BEAT * 0.5) a = x;
  return a;
};

/** 0..1。拍頭で鋭く立ち上がって減衰する */
export const beatPulse = (songSec: number): number => {
  const a = anchorFor(songSec);
  const phase = (((songSec - a) % BEAT) + BEAT) % BEAT;
  return Math.pow(1 - phase / BEAT, 3.2);
};

/* ------------------------------------------------------------------ */
/* セクション                                                           */
/* ------------------------------------------------------------------ */
export type SectionId =
  | "intro"
  | "verse1"
  | "pre1"
  | "chorus1"
  | "verse2"
  | "pre2"
  | "chorus2"
  | "bridgeA"
  | "bridgeB"
  | "final"
  | "outro";

export const SECTIONS: { id: SectionId; start: number; end: number }[] = [
  { id: "intro", start: 0, end: 20.0 },
  { id: "verse1", start: 20.0, end: 58.98 },
  { id: "pre1", start: 58.98, end: 79.0 },
  { id: "chorus1", start: 79.0, end: 116.98 },
  { id: "verse2", start: 116.98, end: 135.98 },
  { id: "pre2", start: 135.98, end: 153.98 },
  { id: "chorus2", start: 153.98, end: 192.0 },
  { id: "bridgeA", start: 192.0, end: 200.98 },
  { id: "bridgeB", start: 200.98, end: 233.5 },
  { id: "final", start: 233.5, end: 257.0 },
  { id: "outro", start: 257.0, end: SONG_SEC },
];

export const sectionAt = (t: number): SectionId => {
  for (const s of SECTIONS) if (t >= s.start && t < s.end) return s.id;
  return "outro";
};
export const isChorus = (t: number): boolean => {
  const s = sectionAt(t);
  return s === "chorus1" || s === "chorus2" || s === "final";
};

/** 爆発ポイント（ゴールドフラッシュ） */
export const DROPS = [79.0, 153.98, 234.1] as const;

/* ------------------------------------------------------------------ */
/* Bridge 後半のタイムライン（A → B → 3:53.5 Hold on で一気に点灯）      */
/*   ※ 波形実測：233.40s (-24.16dB ブレイク) → 233.50s (-17.22dB 爆発)  */
/*   200.98〜209.5  涙の顔クローズアップ＆開眼                           */
/*   209.5〜214.55  背景を落とし、女の子だけ残して完全な真っ黒（A）へ     */
/*   214.55〜224.0  パターンA（完全な真っ黒）で静寂ホールド               */
/*   224.0〜227.0   A → B：暗闇の中から女の子がうっすら浮かび上がる      */
/*   227.0〜231.6   パターンB（黒の中にうっすら女の子）をホールド         */
/*   231.6〜233.5   3:53.5 Hold on 直前からチカチカ点灯開始              */
/*   233.5          Hold に合わせて奥→手前へ一気に全点灯＆純白フラッシュ  */
/*   234.1          ラスサビ解放（kf_final_run_now）                     */
/* ------------------------------------------------------------------ */
/** 顔の超クローズアップの入り */
export const BRIDGE_FACE_START = 200.98;
/** 顔拡大（ズーム 1.0→1.12）が従来どおり終点に着く時刻。以降はごくゆっくり惰性で寄る */
export const BRIDGE_FACE_ZOOM_END = 209.5;
/** 女の子のまわり（背景の玉ボケ・髪の外側）から暗くなり始める */
export const BRIDGE_BG_DARK_START = 209.5;
export const BRIDGE_BG_DARK_END = 212.6;
/** 女の子そのものが暗くなり始める */
export const BRIDGE_GIRL_DIM_START = 211.6;
/** 静寂ホールド開始（パターンA：完全な真っ黒へ落ち切る） */
export const BRIDGE_HOLD_START = 214.55;
/** A → B へ浮かび上がり始める時刻（3:44.0） */
export const BRIDGE_B_RISE_START = 224.0;
/** パターンB（うっすら見える）に到達する時刻（3:47.0） */
export const BRIDGE_B_RISE_END = 227.0;
/** 再点灯の開始（3:51.6：3:53.5 Hold on の直前からチカチカが灯り始める） */
export const BRIDGE_RELIGHT_START = 231.6;
/** Hold 直前のフィル（チカチカが一番密になる） */
export const BRIDGE_PICKUP = 232.8;
/** Hold on, December lights の「Hold」実測ピーク（3:53.5）。奥→手前の光の奔流＆純白フラッシュ */
export const BRIDGE_SLAM = 233.5;
/** 1拍後（234.1）にラスサビの絵へフラッシュで切り替える */
export const BRIDGE_WAVE_END = 234.1;

/**
 * 静寂ホールド中の女の子の見え方。
 *   "AB" = まず完全な黒（A）に落ちてから、222.5〜225.5 でうっすら女の子（B）が浮かび上がる（デフォルト）
 *   "A"  = ずっとほぼ完全な黒画面（女の子 0）
 *   "B"  = ずっとほぼ黒の中に女の子だけ薄暗くうっすら見える（BRIDGE_HOLD_GIRL_OPACITY_B）
 */
export type BridgeHoldMode = "AB" | "A" | "B";
export const BRIDGE_HOLD_MODE: BridgeHoldMode = "AB";
/** パターンB の女の子の明るさ（0..1） */
export const BRIDGE_HOLD_GIRL_OPACITY_B = 0.14;

let holdModeCache: BridgeHoldMode | null = null;
export const bridgeHoldMode = (): BridgeHoldMode => {
  if (holdModeCache) return holdModeCache;
  let m: BridgeHoldMode = BRIDGE_HOLD_MODE;
  try {
    const ip = getInputProps() as { bridgeHold?: unknown };
    if (ip && (ip.bridgeHold === "AB" || ip.bridgeHold === "A" || ip.bridgeHold === "B")) m = ip.bridgeHold;
  } catch {
    // 入力プロップが読めない環境では定数どおり
  }
  holdModeCache = m;
  return m;
};
/** 静寂ホールド中の女の子の不透明度（A = 0 / B = 0.14） */
export const bridgeHoldGirlOpacity = (): number => (bridgeHoldMode() === "A" ? 0 : BRIDGE_HOLD_GIRL_OPACITY_B);

/** 女の子のまわりを落とす量（0..1）：顔だけをスポットのように残す */
export const bridgeBgDarkAt = (t: number): number => smoothstep(BRIDGE_BG_DARK_START, BRIDGE_BG_DARK_END, t);

/** 女の子そのものの明るさ（"AB" のときは 1 → 0(A) → 0.14(B) へじわっと浮かび上がる） */
export const bridgeGirlLevelAt = (t: number): number => {
  const mode = bridgeHoldMode();
  if (mode === "AB") {
    const toA = lerp(1, 0, smoothstep(BRIDGE_GIRL_DIM_START, BRIDGE_HOLD_START, t));
    if (t < BRIDGE_B_RISE_START) return toA;
    return lerp(0, BRIDGE_HOLD_GIRL_OPACITY_B, smoothstep(BRIDGE_B_RISE_START, BRIDGE_B_RISE_END, t));
  }
  return lerp(1, bridgeHoldGirlOpacity(), smoothstep(BRIDGE_GIRL_DIM_START, BRIDGE_HOLD_START, t));
};

/** 画面全体の「暗さ」（0..1）：粉雪・前景ボケを静寂ホールド中だけ沈める */
export const bridgeDarkAt = (t: number): number => {
  if (t < BRIDGE_GIRL_DIM_START || t > BRIDGE_SLAM) return 0;
  return smoothstep(BRIDGE_GIRL_DIM_START, BRIDGE_HOLD_START, t) * (1 - smoothstep(BRIDGE_RELIGHT_START, BRIDGE_SLAM, t));
};

/* ------------------------------------------------------------------ */
/* 歌詞（lyrics/December Lights.lrc 全57行）                            */
/* ------------------------------------------------------------------ */
const LRC = `[00:20.00]並木道に 灯る光
[00:25.00]吐いた息が 白く弾ける
[00:29.98]ショーウィンドウ 映る街は
[00:35.00]少し早い 十二月の色
[00:39.98]すれ違う 笑い声に
[00:44.50]コートの襟 深く立てた
[00:48.98]冷たい風 頬をかすめ
[00:54.00]不意に胸が 鳴り出したんだ
[00:58.98]眩しいほど キラキラした
[01:04.00]この景色の すぐ裏側に
[01:08.98]忘れたはずの 季節がまだ
[01:13.50]手を振ってる 気がした
[01:17.98]Shine on, December lights, take me back tonight
[01:23.00]凍えた指先 温めながら
[01:27.98]理由もなく 走った夜を
[01:32.50]覚えてるよ 今もずっと
[01:36.98]Hold on, December lights, never fade away
[01:41.50]キラキラ揺れる 街の向こうで
[01:45.98]あの頃の声が 響いている
[01:51.50]色褪せない 冬の光
[01:56.98]信号待ち 見上げた空
[01:59.00]飾られた星 瞬いてる
[02:00.98]変わったのは 街の速さ
[02:03.50]変わらないのは この冬の匂い
[02:05.98]ポケットの中 握る手には
[02:08.50]昔よりも 少しの余裕
[02:10.98]それでもまだ この季節は
[02:13.50]心の奥 ほどいてしまう
[02:15.98]人波の中 立ち止まれば
[02:21.00]ガラス越しに 滲むイルミネーション
[02:25.98]遠く離れた あの日々がほら
[02:30.00]すぐ隣で 笑ってる
[02:33.98]Shine on, December lights, take me back tonight
[02:39.00]凍えた指先 温めながら
[02:43.98]理由もなく 走った夜を
[02:48.50]覚えてるよ 今もずっと
[02:52.98]Hold on, December lights, never fade away
[02:57.50]キラキラ揺れる 街の向こうで
[03:01.98]あの頃の声が 響いている
[03:07.00]色褪せない 冬の光
[03:11.98]時間は止まらない
[03:16.50]街はまた 次の冬へ
[03:20.98]それでも 消えない光がある
[03:23.50]胸の奥 ずっと温かく
[03:25.98]今夜また 駆け出せるように
[03:32.98]Shine on, December lights, burning bright tonight
[03:38.00]凍えた指先 温めながら
[03:42.50]理由もなく 走った夜を
[03:46.50]抱きしめてる 今もずっと
[03:51.00]Hold on, December lights, never fade away
[03:55.50]キラキラ揺れる 街の真ん中で
[04:00.98]あの頃の光 重なっていく
[04:06.00]どこまでも 澄んだ空へ
[04:10.98]色褪せない 十二月の光
[04:19.98]Shine on, December lights...
[04:29.98]白い息が 光に溶ける
[04:36.00]またこの冬を 歩いていく`;

export interface Lyric {
  sec: number; // 歌い出し（曲全体の秒）
  showAt: number; // 表示開始（5フレーム先出し）
  hideAt: number; // フェードアウト完了（次行の表示開始より前）
  text: string;
  english: boolean;
}

export const LEAD_SEC = 5 / FPS;
export const LYRIC_FADE_IN = 0.22;
export const LYRIC_FADE_OUT = 0.3;
const LYRIC_MAX_HOLD = 7.4;

export const LYRICS: Lyric[] = (() => {
  const raw = LRC.split("\n")
    .map((l) => /^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(l.trim()))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({ sec: Number(m[1]) * 60 + Number(m[2]), text: m[3].trim() }));
  return raw.map((r, i) => {
    const showAt = r.sec - LEAD_SEC;
    const nextShow = i + 1 < raw.length ? raw[i + 1].sec - LEAD_SEC : SONG_SEC;
    const hideAt = Math.min(nextShow - 0.06, r.sec + LYRIC_MAX_HOLD, i === raw.length - 1 ? 283.4 : 1e9);
    return { sec: r.sec, showAt, hideAt, text: r.text, english: /^[A-Za-z]/.test(r.text) };
  });
})();

export const lyricAt = (t: number): { lyric: Lyric; opacity: number; enter: number } | null => {
  for (const l of LYRICS) {
    if (t >= l.showAt && t < l.hideAt) {
      const enter = clamp01((t - l.showAt) / LYRIC_FADE_IN);
      const exit = clamp01((l.hideAt - t) / LYRIC_FADE_OUT);
      return { lyric: l, opacity: Math.min(enter, exit), enter };
    }
  }
  return null;
};

/* ------------------------------------------------------------------ */
/* カット表（完全2Dアニメ統一版 v7：全47種＋涙3コマ・重複ゼロ構成）        */
/* ------------------------------------------------------------------ */
export type KfKey =
  | "kv_main_avenue"
  | "kf_bridge_cry_closed"
  | "kf_fingertips"
  | "kf_window_reflection"
  | "kf_memory_run"
  | "kf_memory_smile"
  | "kf_outro_walk"
  | "kf_v1_walk"
  | "kf_v1_collar"
  | "kf_v2_crosswalk"
  | "kf_chorus_sky_smile"
  | "kf_chorus_turn"
  | "kf_empty_avenue"
  | "kf_empty_avenue_dark"
  | "kf_empty_avenue_bright"
  | "kf_sky_starry_tower"
  | "kf_crowd_passing"
  | "kf_pocket_hand"
  | "kf_avenue_high_angle"
  | "kf_final_run_now"
  | "kf_memory_wave"
  | "kf_c1_fingertips_side"
  | "kf_v1_breath_close"
  | "kf_v1_chest_heart"
  | "kf_c1_avenue_spin"
  | "kf_c1_memory_laugh"
  | "kf_v2_sky_stars"
  | "kf_v2_heart_soften"
  | "kf_p2_glass_blur"
  | "kf_c2_memory_sprint"
  | "kf_c2_street_glow"
  | "kf_final_fingertips_glow"
  | "kf_final_embrace_sky"
  | "kf_final_center_lights"
  | "kf_outro_back_fade"
  | "kf_c1_voice_sky"
  | "kf_v2_city_speed"
  | "kf_p2_stand_still"
  | "kf_p2_look_back_glow"
  | "kf_c2_remember_smile"
  | "kf_c2_hold_on_lights"
  | "kf_c2_memory_distant"
  | "kf_c2_memory_snow_catch"
  | "kf_c2_winter_light"
  | "kf_final_memory_run_front"
  | "kf_final_clear_sky"
  | "kf_outro_breath_sky";

/** 顔・注視点の位置（画像に対する比率 x, y）と縦ショートでの拡大率（1 = 画面の高さぴったり） */
export const KF_FACE: Record<KfKey, { x: number; y: number; vz: number }> = {
  kv_main_avenue: { x: 0.5, y: 0.13, vz: 1.0 },
  kf_bridge_cry_closed: { x: 0.506, y: 0.47, vz: 0.6 },
  kf_fingertips: { x: 0.42, y: 0.42, vz: 0.7 },
  kf_window_reflection: { x: 0.52, y: 0.3, vz: 0.98 },
  kf_memory_run: { x: 0.51, y: 0.07, vz: 1.0 },
  kf_memory_smile: { x: 0.54, y: 0.3, vz: 0.98 },
  kf_outro_walk: { x: 0.46, y: 0.12, vz: 1.0 },
  kf_v1_walk: { x: 0.45, y: 0.2, vz: 1.0 },
  kf_v1_collar: { x: 0.56, y: 0.33, vz: 0.94 },
  kf_v2_crosswalk: { x: 0.37, y: 0.22, vz: 1.0 },
  kf_chorus_sky_smile: { x: 0.46, y: 0.35, vz: 0.96 },
  kf_chorus_turn: { x: 0.47, y: 0.18, vz: 1.0 },
  kf_empty_avenue: { x: 0.52, y: 0.42, vz: 1.0 },
  kf_empty_avenue_dark: { x: 0.52, y: 0.42, vz: 1.0 },
  kf_empty_avenue_bright: { x: 0.52, y: 0.42, vz: 1.0 },
  kf_sky_starry_tower: { x: 0.5, y: 0.45, vz: 1.0 },
  kf_crowd_passing: { x: 0.5, y: 0.24, vz: 1.0 },
  kf_pocket_hand: { x: 0.48, y: 0.52, vz: 1.0 },
  kf_avenue_high_angle: { x: 0.54, y: 0.44, vz: 1.0 },
  kf_final_run_now: { x: 0.5, y: 0.22, vz: 1.0 },
  kf_memory_wave: { x: 0.5, y: 0.24, vz: 1.0 },
  kf_c1_fingertips_side: { x: 0.48, y: 0.28, vz: 0.96 },
  kf_v1_breath_close: { x: 0.42, y: 0.32, vz: 0.92 },
  kf_v1_chest_heart: { x: 0.5, y: 0.32, vz: 0.95 },
  kf_c1_avenue_spin: { x: 0.47, y: 0.18, vz: 1.0 },
  kf_c1_memory_laugh: { x: 0.54, y: 0.32, vz: 0.95 },
  kf_v2_sky_stars: { x: 0.5, y: 0.4, vz: 1.0 },
  kf_v2_heart_soften: { x: 0.5, y: 0.4, vz: 0.85 },
  kf_p2_glass_blur: { x: 0.38, y: 0.3, vz: 0.96 },
  kf_c2_memory_sprint: { x: 0.58, y: 0.22, vz: 1.0 },
  kf_c2_street_glow: { x: 0.28, y: 0.2, vz: 1.0 },
  kf_final_fingertips_glow: { x: 0.5, y: 0.3, vz: 0.94 },
  kf_final_embrace_sky: { x: 0.48, y: 0.26, vz: 0.96 },
  kf_final_center_lights: { x: 0.5, y: 0.28, vz: 1.0 },
  kf_outro_back_fade: { x: 0.5, y: 0.48, vz: 1.0 },
  kf_c1_voice_sky: { x: 0.34, y: 0.28, vz: 0.98 },
  kf_v2_city_speed: { x: 0.56, y: 0.42, vz: 1.0 },
  kf_p2_stand_still: { x: 0.5, y: 0.2, vz: 1.0 },
  kf_p2_look_back_glow: { x: 0.56, y: 0.36, vz: 0.9 },
  kf_c2_remember_smile: { x: 0.5, y: 0.32, vz: 0.94 },
  kf_c2_hold_on_lights: { x: 0.54, y: 0.18, vz: 1.0 },
  kf_c2_memory_distant: { x: 0.5, y: 0.24, vz: 1.0 },
  kf_c2_memory_snow_catch: { x: 0.46, y: 0.3, vz: 0.96 },
  kf_c2_winter_light: { x: 0.65, y: 0.48, vz: 1.0 },
  kf_final_memory_run_front: { x: 0.52, y: 0.24, vz: 1.0 },
  kf_final_clear_sky: { x: 0.34, y: 0.34, vz: 0.98 },
  kf_outro_breath_sky: { x: 0.36, y: 0.28, vz: 0.96 },
};

export type CamMode =
  | "introStill"
  | "introGlide"
  | "treeDrift"
  | "heartDolly"
  | "avenueLowGlide"
  | "explosionCrane"
  | "skyMax"
  | "skyTower"
  | "overheadA"
  | "cityCrane"
  | "bridgeTimelapse"
  | "longCrane"
  | "outroPullBack"
  | "endSky";

/** 入りのトランジション */
export type TransIn = "cut" | "dissolve" | "dip" | "flash" | "leak" | "wipe" | "dark";

export interface Shot3D {
  kind: "3d";
  start: number;
  end: number;
  cam: CamMode;
  inT: TransIn;
}

export interface BreathSpec {
  /** 口元の位置（画像に対する比率 0..1） */
  x: number;
  y: number;
  /** 吹き出す向き（1 = 右上, -1 = 左上） */
  dir?: 1 | -1;
  /** サイズ倍率 */
  scale?: number;
}

export interface DoubleExposeSpec {
  kf: KfKey;
  /** 最大重畳不透明度（0..1） */
  opacity: number;
  zoom?: [number, number];
}

export interface Shot2D {
  kind: "2d";
  start: number;
  end: number;
  kf: KfKey;
  inT: TransIn;
  /** ズーム倍率（開始→終了） */
  zoom: [number, number];
  /** パン（画面幅/高さに対する %、開始→終了） */
  panX: [number, number];
  panY: [number, number];
  /** ごくわずかなカメラ傾き（度、開始→終了） */
  rot?: [number, number];
  /** ピント送り（ボケ→合焦）の秒数。省略時は入りに合わせて自動 */
  focusPull?: number;
  /** 回想カット（温かいフィルム色調・フリッカー・光漏れ） */
  memory?: boolean;
  /** 終わりに金色の光粒へ溶ける */
  dissolveToGold?: boolean;
  /** ガラス越しの滲み */
  haze?: boolean;
  /** Bridge後半の涙3コマ連作＋瞳の輝き（女の子だけ残して暗く落とす演出もここ） */
  blink?: boolean;
  /** ズーム・パンが終点に着くまでの秒数（省略時はカットの尺）。以降はごくゆっくり惰性で進む */
  moveDur?: number;
  /** 口元から立ち上るアニメーション白い息 */
  breath?: BreathSpec;
  /** イルミネーション・星のキラキラ光条強度（0..1） */
  twinkle?: number;
  /** 手持ちカメラ呼吸・疾走微揺れ（0..1） */
  shake?: number;
  /** Bridge専用：奥からの消灯("fadeOut")／手前から奥への純白連続点灯("waveOn") */
  bridgeWave?: "fadeOut" | "waveOn";
  /** Intro前半：静寂の暗闇並木道 */
  introQuiet?: boolean;
  /** Intro後半：0:11.2ギター爆発で光が一斉に溢れる演出 */
  introBurst?: boolean;
  /** 過去と現在が重なる二重露光 */
  doubleExpose?: DoubleExposeSpec;
}

export type Shot = Shot3D | Shot2D;

type Shot2DIn = Omit<Shot2D, "kind" | "end">;
const s2 = (o: Shot2DIn) => ({ kind: "2d" as const, ...o });

const RAW_SHOTS: Array<Omit<Shot2D, "end">> = [
  // 1 Intro（0:00〜0:20）：静かな消灯並木道 → 0:11.2ギター爆発でイルミネーションが一斉に目覚める
  s2({ start: 0, kf: "kf_empty_avenue_dark", inT: "cut", zoom: [1.02, 1.09], panX: [0, 0], panY: [1.2, -0.4], focusPull: 2.0, introQuiet: true, twinkle: 0.2 }),
  s2({ start: 11.2, kf: "kf_empty_avenue", inT: "flash", zoom: [1.08, 1.24], panX: [0, 0], panY: [0.5, -1.5], focusPull: 0.4, introBurst: true, twinkle: 0.95, shake: 0.3 }),

  // 2 Verse 1（0:20〜0:59）：全6カットすべて専用の新規・既存2D原画
  s2({ start: 20.0, kf: "kf_v1_walk", inT: "dip", zoom: [1.08, 1.02], panX: [1.2, -0.8], panY: [3.2, 2.8], focusPull: 1.3, breath: { x: 0.51, y: 0.21, dir: 1 }, twinkle: 0.5 }),
  s2({ start: 25.0, kf: "kf_v1_breath_close", inT: "dissolve", zoom: [1.03, 1.12], panX: [-0.6, 0.8], panY: [0.4, -0.4], focusPull: 1.0, breath: { x: 0.47, y: 0.42, dir: 1, scale: 1.1 }, twinkle: 0.55 }),
  s2({ start: 29.98, kf: "kf_window_reflection", inT: "dissolve", zoom: [1.05, 1.14], panX: [1.2, -1.0], panY: [0.2, -0.6], focusPull: 1.2, twinkle: 0.55 }),
  s2({ start: 39.98, kf: "kf_crowd_passing", inT: "dissolve", zoom: [1.03, 1.11], panX: [-0.8, 0.8], panY: [2.0, 1.0], focusPull: 1.0, twinkle: 0.45 }),
  s2({ start: 44.5, kf: "kf_v1_collar", inT: "dissolve", zoom: [1.03, 1.14], panX: [-0.6, 0.6], panY: [0.6, -0.2], focusPull: 1.2, breath: { x: 0.62, y: 0.42, dir: 1 }, twinkle: 0.5 }),
  s2({ start: 53.8, kf: "kf_v1_chest_heart", inT: "dissolve", zoom: [1.02, 1.12], panX: [0.4, -0.4], panY: [0.5, -0.3], focusPull: 0.9, twinkle: 0.65 }),

  // 3 Pre-Chorus 1（0:59〜1:19）：眩しい景色の裏側で、忘れたはずの季節が手を振る
  s2({ start: 58.98, kf: "kf_avenue_high_angle", inT: "dip", zoom: [1.02, 1.16], panX: [-0.6, 0.6], panY: [2.0, -1.0], focusPull: 1.2, twinkle: 0.85 }),
  s2({ start: 68.9, kf: "kf_memory_wave", inT: "leak", zoom: [1.04, 1.14], panX: [-0.6, 0.6], panY: [2.0, 0.8], memory: true, twinkle: 0.75 }),
  s2({ start: 74.5, kf: "kf_chorus_turn", inT: "dissolve", zoom: [1.02, 1.12], panX: [0.6, -0.5], panY: [3.5, 2.2], rot: [0.3, -0.3], twinkle: 0.7 }),

  // 4 Chorus 1（1:19〜1:57）：1番サビ専用カットの連打
  s2({ start: 79.0, kf: "kv_main_avenue", inT: "flash", zoom: [1.02, 1.14], panX: [0, 0], panY: [3.0, 1.0], twinkle: 1.0, shake: 0.3 }),
  s2({ start: 83.0, kf: "kf_c1_fingertips_side", inT: "flash", zoom: [1.03, 1.12], panX: [-0.6, 0.6], panY: [0.6, -0.4], breath: { x: 0.55, y: 0.34, dir: 1, scale: 1.05 }, twinkle: 0.75 }),
  s2({ start: 87.98, kf: "kf_memory_run", inT: "leak", zoom: [1.08, 1.02], panX: [-1.6, 1.4], panY: [5.5, 4.5], memory: true, twinkle: 0.85, shake: 0.4 }),
  s2({ start: 92.5, kf: "kf_chorus_sky_smile", inT: "dissolve", zoom: [1.02, 1.12], panX: [0.4, -0.6], panY: [1.0, -0.4], focusPull: 0.9, breath: { x: 0.51, y: 0.4, dir: 1 }, twinkle: 0.9 }),
  s2({ start: 96.98, kf: "kf_c1_avenue_spin", inT: "flash", zoom: [1.02, 1.14], panX: [-0.5, 0.5], panY: [2.5, 0.5], rot: [-0.4, 0.4], twinkle: 1.0, shake: 0.4 }),
  s2({ start: 101.5, kf: "kf_c1_memory_laugh", inT: "leak", zoom: [1.03, 1.12], panX: [-0.6, 0.6], panY: [0.4, -0.2], memory: true, twinkle: 0.9 }),
  s2({ start: 105.98, kf: "kf_c1_voice_sky", inT: "flash", zoom: [1.03, 1.13], panX: [-0.6, 0.6], panY: [0.8, -0.6], breath: { x: 0.41, y: 0.3, dir: 1 }, twinkle: 1.0 }),
  s2({ start: 111.5, kf: "kf_v2_sky_stars", inT: "dissolve", zoom: [1.02, 1.12], panX: [-0.6, 0.6], panY: [1.2, -1.2], twinkle: 0.95 }),

  // 5 Verse 2（1:57〜2:16）：信号待ち、街の速さ、ポケットの余裕、ほどける心
  s2({ start: 116.98, kf: "kf_v2_crosswalk", inT: "dissolve", zoom: [1.03, 1.12], panX: [1.0, -0.6], panY: [2.5, 0.8], focusPull: 1.1, breath: { x: 0.4, y: 0.24, dir: 1 }, twinkle: 0.8 }),
  s2({ start: 121.0, kf: "kf_v2_city_speed", inT: "dip", zoom: [1.03, 1.14], panX: [0.8, -0.8], panY: [1.2, -0.8], focusPull: 0.8, twinkle: 0.8 }),
  s2({ start: 125.98, kf: "kf_pocket_hand", inT: "dissolve", zoom: [1.03, 1.12], panX: [-0.6, 0.6], panY: [0.6, -0.4], focusPull: 1.0, twinkle: 0.6 }),
  s2({ start: 130.98, kf: "kf_v2_heart_soften", inT: "dissolve", zoom: [1.02, 1.11], panX: [0.4, -0.4], panY: [0.4, -0.3], focusPull: 1.0, twinkle: 0.7 }),

  // 6 Pre-Chorus 2（2:16〜2:34）：人波の中でピタッと立ち止まり、曇りガラス、隣で笑うあの日々、振り向き
  s2({ start: 135.98, kf: "kf_p2_stand_still", inT: "dissolve", zoom: [1.02, 1.12], panX: [0, 0], panY: [1.8, 0.6], focusPull: 1.1, twinkle: 0.65 }),
  s2({ start: 141.0, kf: "kf_p2_glass_blur", inT: "dissolve", zoom: [1.03, 1.13], panX: [-0.8, 0.8], panY: [0.2, -0.4], focusPull: 1.2, haze: true, twinkle: 0.75 }),
  s2({ start: 145.98, kf: "kf_memory_smile", inT: "leak", zoom: [1.03, 1.13], panX: [0.6, -0.8], panY: [0, 0.4], memory: true, twinkle: 0.85 }),
  s2({ start: 150.5, kf: "kf_p2_look_back_glow", inT: "dissolve", zoom: [1.02, 1.12], panX: [-0.4, 0.4], panY: [0.4, -0.2], twinkle: 0.85 }),

  // 7 Chorus 2（2:34〜3:12）：1番と重複ゼロの専用カット連打
  s2({ start: 153.98, kf: "kf_c2_street_glow", inT: "flash", zoom: [1.03, 1.14], panX: [-1.0, 1.0], panY: [2.0, 0.5], twinkle: 1.0, shake: 0.35 }),
  s2({ start: 159.0, kf: "kf_fingertips", inT: "flash", zoom: [1.04, 1.13], panX: [0.6, -0.6], panY: [0.3, -0.3], breath: { x: 0.52, y: 0.64, dir: 1, scale: 1.15 }, twinkle: 0.8 }),
  s2({ start: 163.98, kf: "kf_c2_memory_sprint", inT: "leak", zoom: [1.03, 1.11], panX: [-1.8, 1.8], panY: [1.5, 1.0], memory: true, twinkle: 0.9, shake: 0.45 }),
  s2({ start: 168.5, kf: "kf_c2_remember_smile", inT: "flash", zoom: [1.02, 1.12], panX: [-0.4, 0.4], panY: [0.4, -0.3], twinkle: 0.85 }),
  s2({ start: 172.98, kf: "kf_c2_hold_on_lights", inT: "flash", zoom: [1.02, 1.15], panX: [-0.6, 0.6], panY: [1.5, -0.5], rot: [0.4, -0.4], twinkle: 1.0, shake: 0.45 }),
  s2({ start: 177.5, kf: "kf_c2_memory_distant", inT: "leak", zoom: [1.03, 1.13], panX: [0, 0], panY: [1.8, 0.6], memory: true, twinkle: 0.9 }),
  s2({ start: 181.98, kf: "kf_c2_memory_snow_catch", inT: "leak", zoom: [1.03, 1.12], panX: [-0.6, 0.6], panY: [0.4, -0.3], memory: true, twinkle: 0.9 }),
  s2({ start: 187.0, kf: "kf_c2_winter_light", inT: "dissolve", zoom: [1.02, 1.12], panX: [0.6, -0.6], panY: [0.8, -0.8], twinkle: 0.9 }),

  // 8 Bridge（3:12〜3:44.6）：タイミングは上の BRIDGE_* 定数（波形実測）
  //   8a (192.0〜200.98)   奥から手前へ消灯し完全な暗闇へ（雪も止まる）
  //   8b (200.98〜222.4)   涙の正面クローズアップ。209.5 まで従来どおり顔拡大 →
  //                        209.5〜214.55 女の子だけ残して暗く落とす → 214.55〜222.4 静寂ホールド（発光なし）
  //   8c (222.4〜224.6)    チカチカ灯り出す → 224.0 楽器隊の入りで奥から手前へ一気に光が広がる → 224.6 ラスサビへ
  s2({ start: 192.0, kf: "kf_empty_avenue", inT: "dissolve", zoom: [1.0, 1.0], panX: [0, 0], panY: [0, 0], bridgeWave: "fadeOut" }),
  s2({ start: BRIDGE_FACE_START, kf: "kf_bridge_cry_closed", inT: "dark", zoom: [1.0, 1.12], panX: [0, 0], panY: [0.6, -0.3], blink: true, moveDur: BRIDGE_FACE_ZOOM_END - BRIDGE_FACE_START }),
  s2({ start: BRIDGE_RELIGHT_START, kf: "kf_empty_avenue_dark", inT: "dissolve", zoom: [1.0, 1.0], panX: [0, 0], panY: [0, 0], bridgeWave: "waveOn" }),

  // 9 Final Chorus（3:54.1〜4:17）：3:53.5 Hold on 点灯爆発からラスサビ感動クライマックス連打
  s2({ start: BRIDGE_WAVE_END, kf: "kf_final_run_now", inT: "flash", zoom: [1.02, 1.15], panX: [0, 0], panY: [2.4, 0.4], rot: [-0.5, 0.5], twinkle: 1.0, shake: 0.55 }),
  s2({ start: 236.8, kf: "kf_final_center_lights", inT: "flash", zoom: [1.02, 1.14], panX: [0, 0], panY: [2.0, -0.6], twinkle: 1.0, shake: 0.4 }),
  s2({ start: 239.0, kf: "kf_final_embrace_sky", inT: "flash", zoom: [1.02, 1.12], panX: [0.4, -0.4], panY: [0.8, -0.4], twinkle: 1.0 }),
  s2({
    start: 240.98,
    kf: "kf_chorus_sky_smile",
    inT: "leak",
    zoom: [1.03, 1.15],
    panX: [-0.5, 0.5],
    panY: [0.4, -0.6],
    doubleExpose: { kf: "kf_memory_smile", opacity: 0.52, zoom: [1.06, 1.18] },
    dissolveToGold: true,
    twinkle: 1.0,
  }),
  s2({ start: 246.0, kf: "kf_final_clear_sky", inT: "flash", zoom: [1.02, 1.14], panX: [-0.6, 0.6], panY: [1.2, -1.0], focusPull: 0.7, twinkle: 1.0 }),
  s2({ start: 251.5, kf: "kv_main_avenue", inT: "wipe", zoom: [1.02, 1.12], panX: [0, 0], panY: [3.2, 1.2], twinkle: 1.0 }),

  // 10 Outro（4:17〜4:49.6）：余韻の横顔 → 白い息が光に溶ける → 遠ざかる後ろ姿 → 星空エンドタイトル
  s2({ start: 257.0, kf: "kf_outro_breath_sky", inT: "dissolve", zoom: [1.03, 1.12], panX: [-0.5, 0.5], panY: [0.6, -0.4], focusPull: 1.4, breath: { x: 0.41, y: 0.3, dir: 1 }, twinkle: 0.85 }),
  s2({ start: 264.0, kf: "kf_outro_walk", inT: "dissolve", zoom: [1.03, 1.12], panX: [-1.2, 1.0], panY: [3.2, 1.8], breath: { x: 0.49, y: 0.17, dir: 1, scale: 1.1 }, twinkle: 0.9 }),
  s2({ start: 274.0, kf: "kf_outro_back_fade", inT: "dissolve", zoom: [1.02, 1.12], panX: [0, 0], panY: [1.8, -0.8], focusPull: 1.2, twinkle: 0.9 }),
  s2({ start: 283.4, kf: "kf_sky_starry_tower", inT: "dissolve", zoom: [1.08, 1.02], panX: [0, 0], panY: [3.5, -3.0], focusPull: 1.4, twinkle: 0.95 }),
];

export const SHOTS: Shot[] = RAW_SHOTS.map((s, i) => ({
  ...s,
  end: i + 1 < RAW_SHOTS.length ? RAW_SHOTS[i + 1].start : SONG_SEC,
})) as Shot[];

export const shotIndexAt = (t: number): number => {
  let idx = 0;
  for (let i = 0; i < SHOTS.length; i++) if (t >= SHOTS[i].start) idx = i;
  return idx;
};

/** 入りトランジションの長さ（秒） */
export const transDur = (inT: TransIn): number => {
  switch (inT) {
    case "dissolve":
      return 0.5;
    case "leak":
      return 0.3;
    case "dark":
      return 1.2;
    default:
      return 0;
  }
};

/* ------------------------------------------------------------------ */
/* 色調グレード（キー補間）                                              */
/* ------------------------------------------------------------------ */
export interface Grade {
  sat: number;
  bri: number;
  con: number;
  gray: number;
  /** soft-light で重ねる色（rgb 0..255, a） */
  tint: [number, number, number, number];
  /** screen で重ねる光（rgb, a） */
  glow: [number, number, number, number];
}

const BLUE: Grade = { sat: 0.86, bri: 0.97, con: 1.05, gray: 0, tint: [30, 70, 190, 0.42], glow: [50, 100, 220, 0.07] };
const WARM_MID: Grade = { sat: 1.0, bri: 1.0, con: 1.03, gray: 0, tint: [150, 110, 140, 0.16], glow: [255, 190, 120, 0.04] };
const GOLD: Grade = { sat: 1.08, bri: 1.05, con: 1.05, gray: 0, tint: [255, 180, 90, 0.2], glow: [255, 200, 120, 0.07] };
const HAZE: Grade = { sat: 1.02, bri: 1.02, con: 0.98, gray: 0, tint: [210, 150, 120, 0.16], glow: [255, 210, 160, 0.08] };
const MONO: Grade = { sat: 0.78, bri: 0.96, con: 1.04, gray: 0.18, tint: [40, 65, 130, 0.18], glow: [0, 0, 0, 0] };
const NIGHT: Grade = { sat: 1.0, bri: 1.0, con: 1.03, gray: 0, tint: [70, 90, 160, 0.1], glow: [255, 210, 150, 0.03] };
const WAVE_WHITE: Grade = { sat: 1.02, bri: 1.06, con: 1.04, gray: 0, tint: [220, 232, 255, 0.08], glow: [245, 250, 255, 0.06] };
const FINAL: Grade = { sat: 1.06, bri: 1.1, con: 1.02, gray: 0, tint: [255, 225, 170, 0.2], glow: [255, 240, 210, 0.1] };
const OUTRO: Grade = { sat: 0.98, bri: 1.0, con: 1.02, gray: 0, tint: [120, 120, 180, 0.16], glow: [255, 215, 170, 0.05] };

const GRADE_KEYS: [number, Grade][] = [
  [0, BLUE],
  [58.5, BLUE],
  [70, WARM_MID],
  [78.9, WARM_MID],
  [79.0, GOLD],
  [116.6, GOLD],
  [117.4, BLUE],
  [130.8, BLUE],
  [134.5, WARM_MID],
  [136.2, HAZE],
  [153.9, HAZE],
  [153.98, GOLD],
  [191.6, GOLD],
  [193.4, MONO],
  [200.6, MONO],
  [201.6, NIGHT],
  [231.6, NIGHT],
  [234.0, WAVE_WHITE],
  [234.1, FINAL],
  [256.0, FINAL],
  [259.0, OUTRO],
  [SONG_SEC, OUTRO],
];

const mixArr = <T extends number[]>(a: T, b: T, t: number): T => a.map((v, i) => lerp(v, b[i], t)) as T;

export const gradeAt = (t: number): Grade => {
  let i = 0;
  while (i < GRADE_KEYS.length - 2 && t >= GRADE_KEYS[i + 1][0]) i++;
  const [t0, a] = GRADE_KEYS[i];
  const [t1, b] = GRADE_KEYS[i + 1];
  const k = smoothstep(t0, t1, t);
  return {
    sat: lerp(a.sat, b.sat, k),
    bri: lerp(a.bri, b.bri, k),
    con: lerp(a.con, b.con, k),
    gray: lerp(a.gray, b.gray, k),
    tint: mixArr(a.tint, b.tint, k),
    glow: mixArr(a.glow, b.glow, k),
  };
};

/* ------------------------------------------------------------------ */
/* Bridge 前半：灯りが奥から順番に消える／雪が止まる                      */
/* ------------------------------------------------------------------ */
/** 灯りの消灯境界（z がこれより奥の灯りは消える）。-999 = 全点灯 */
export const lightsThresholdAt = (t: number): number => {
  if (t < 193.5 || t > 216.0) return -999;
  const p = smoothstep(193.5, 200.4, t);
  return lerp(-150, 60, p);
};

/** 雪の速さ（1 = 通常） */
const snowSpeed = (t: number): number => {
  if (t < 193.5 || t > 204) return 1;
  if (t < 199.0) return lerp(1, 0.04, smoothstep(193.5, 199.0, t));
  if (t < 201.2) return 0.04;
  return lerp(0.04, 1, smoothstep(201.2, 204.0, t));
};

let snowTable: Float32Array | null = null;
/** 雪の時計（速さの積分）。順不同レンダーでも決定論的 */
export const snowClock = (t: number): number => {
  if (!snowTable) {
    const n = FULL_FRAMES + 2;
    snowTable = new Float32Array(n);
    let acc = 0;
    for (let i = 0; i < n; i++) {
      snowTable[i] = acc;
      acc += snowSpeed(i / FPS) / FPS;
    }
  }
  const f = Math.max(0, Math.min(snowTable.length - 2, t * FPS));
  const i = Math.floor(f);
  return lerp(snowTable[i], snowTable[i + 1], f - i);
};

/* ------------------------------------------------------------------ */
/* Bridge 後半：涙の超クローズアップ（kf_bridge_cry_closed / half / open） */
/*  3:21〜3:27.5 目を閉じたまま極ゆっくりプッシュイン                      */
/*  Bridge 後半（3:21〜3:36）：しっとり・カクカクなし開眼演出               */
/*  3:27.0〜3:28.8（1.8秒）：静止保持ゼロの連続シームレス・クロスディゾルブ   */
/*  開眼の瞬間に柔らかなレンズのピント送りボケ＋淡い光を合わせてロマンチックに */
/* ------------------------------------------------------------------ */
export type EyeFrame = "open" | "half" | "closed";
export const EYE_FRAMES: EyeFrame[] = ["closed", "half", "open"];

const EYE_OPEN_START = 204.2;
const EYE_OPEN_DUR = 1.8; // 54フレームかけてしっとりと溶けるように開眼

/** 各コマの不透明度（重ね順 closed → half → open。合計 1・カクつきゼロ） */
export const eyeWeightsAt = (t: number): Record<EyeFrame, number> => {
  const w = { closed: 0, half: 0, open: 0 };
  if (t <= EYE_OPEN_START) {
    w.closed = 1;
    return w;
  }
  const u = clamp01((t - EYE_OPEN_START) / EYE_OPEN_DUR);
  if (u >= 1) {
    w.open = 1;
    return w;
  }
  // 滑らかな S 字イージングで closed → half → open を1度も減速させず溶かし込む
  const p = sineEaseD(u);
  const c = 1 - smoothstep(0.0, 0.6, p);
  const o = smoothstep(0.4, 1.0, p);
  w.closed = c;
  w.open = o;
  w.half = Math.max(0, 1 - c - o);
  return w;
};
const sineEaseD = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(u));

/** 開眼時のしっとりピント送りボケ強度（0..1、中間でふわりと滲んで合焦する） */
export const eyeBlurAt = (t: number): number => {
  if (t <= EYE_OPEN_START || t >= EYE_OPEN_START + EYE_OPEN_DUR) return 0;
  const u = (t - EYE_OPEN_START) / EYE_OPEN_DUR;
  return Math.pow(Math.sin(Math.PI * u), 1.4);
};

export const eyeFrameAt = (t: number): EyeFrame => {
  const w = eyeWeightsAt(t);
  return EYE_FRAMES.reduce((a, b) => (w[b] > w[a] ? b : a), "closed" as EyeFrame);
};
/** 瞳が開ききった瞬間 */
export const EYE_OPEN_SEC = EYE_OPEN_START + EYE_OPEN_DUR;

/* ------------------------------------------------------------------ */
/* 縦ショート                                                           */
/* ------------------------------------------------------------------ */
export type ShortDef = {
  id: "intro" | "sabi" | "sabi-notitle" | "bridge" | "outro";
  from: number;
  to: number;
  /** true ならタイトルカードと上のバッジ（December Lights / 六ツ扉）を出さない */
  noTitle?: boolean;
};
export const SHORTS: ShortDef[] = [
  { id: "intro", from: 0.0, to: 39.6, noTitle: true },
  { id: "sabi", from: 76.0, to: 98.0 },
  { id: "sabi-notitle", from: 76.0, to: 98.0, noTitle: true },
  { id: "bridge", from: 210.0, to: 242.0 },
  { id: "outro", from: 257.0, to: SONG_SEC },
];
export const shortFrames = (s: ShortDef) => Math.round((s.to - s.from) * FPS);
