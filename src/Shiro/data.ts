export type LyricKind =
  | 'whisper'   // イントロ・アウトロの英語ささやき
  | 'verse'     // Aメロ（繊細・左寄せまたは下部）
  | 'pre'       // Bメロ（緊張感・中央寄り）
  | 'whiteout'  // サビ頭「... WHITEOUT」（大タイポ＋フラッシュ）
  | 'chorus'    // サビ本文（力強く・明朝）
  | 'solo'      // 「これは僕の『白』」「それは僕の『白』」（静寂・中央大きく）
  | 'bridge'    // ブリッジ（グリッチ・ノイズ混じり）
  | 'outro';    // アウトロ（余韻・淡く）

export interface LyricLine {
  start: number;
  end: number;
  text: string;
  kind: LyricKind;
  /** 強調したいキーワード（赤やシアン、あるいは強い白発光で抜く） */
  accent?: string;
}

export const FPS = 30;
export const SONG_LEN = 286.16;
export const SHIRO_DURATION = Math.ceil((SONG_LEN + 2.5) * FPS);

/** 曲の主要セクション時刻（秒） */
export const T = {
  introEnd: 26.5,
  v1: 26.94,
  pre1: 54.42,
  stop1: 67.45,
  ch1: 68.0,
  ch1Hit2: 80.8,
  post1: 92.62,
  v2: 107.72,
  radius2km: 111.16,
  pre2: 134.42,
  stop2: 148.75,
  ch2: 149.5,
  ch2Hit2: 161.6,
  post2: 173.6,
  breakdown: 177.0,
  bridge: 188.92,
  stop3: 215.25,
  finalCh: 216.0,
  finalHit2: 227.58,
  post3: 246.44,
  outro: 254.06,
  distZero: 261.14,
  endTitle: 274.5,
  fadeOut: 283.5,
} as const;

export const LYRICS: LyricLine[] = [
  // Intro
  { start: 7.56, end: 10.4, text: 'Minus one degree...', kind: 'whisper' },
  { start: 10.56, end: 12.9, text: 'Breath turns white...', kind: 'whisper' },
  { start: 13.04, end: 15.8, text: 'Expanding...', kind: 'whisper' },

  // Verse 1
  { start: 26.94, end: 30.8, text: '透明な棘が　頬をなでる', kind: 'verse' },
  { start: 30.94, end: 34.4, text: '視界の隅で　数字が揺れる', kind: 'verse' },
  { start: 34.62, end: 37.1, text: '外気温　マイナス1度', kind: 'verse', accent: 'マイナス1度' },
  { start: 37.2, end: 40.4, text: '吐いた息が　空へ昇る', kind: 'verse' },
  { start: 40.56, end: 44.0, text: '「ありがとう」も　「ごめんね」も', kind: 'verse' },
  { start: 44.16, end: 47.1, text: '口の中で　溶けたのに', kind: 'verse' },
  { start: 47.26, end: 50.4, text: '白い息だけ　勝手に昇って', kind: 'verse' },
  { start: 50.58, end: 54.2, text: '僕の代わりに　空に舞う', kind: 'verse' },

  // Pre-Chorus 1
  { start: 54.42, end: 57.9, text: '耳を澄ませば　何も聞こえない', kind: 'pre' },
  { start: 58.04, end: 61.3, text: '雪が街の　音を食べてく', kind: 'pre' },
  { start: 61.48, end: 64.7, text: '自分の鼓動　だけがうるさい', kind: 'pre' },
  { start: 64.88, end: 67.45, text: 'ねえ　見ないでよ　空なんか', kind: 'pre' },

  // Chorus 1
  { start: 68.0, end: 70.45, text: 'I breathe it out, WHITEOUT', kind: 'whiteout', accent: 'WHITEOUT' },
  { start: 70.55, end: 73.7, text: '吐息ひとつ　またひとつ', kind: 'chorus' },
  { start: 73.8, end: 79.8, text: '言えなかった　言葉の数だけ', kind: 'chorus' },
  { start: 80.8, end: 83.15, text: "Can't let it out, WHITEOUT", kind: 'whiteout', accent: 'WHITEOUT' },
  { start: 83.22, end: 87.7, text: '冷たい空に　重なっていく', kind: 'chorus' },
  { start: 87.88, end: 92.4, text: 'この世界を　塗り替えてく', kind: 'chorus' },

  // Post-Chorus 1
  { start: 92.62, end: 98.5, text: 'これは僕の「白」', kind: 'solo', accent: '「白」' },
  { start: 100.12, end: 105.5, text: 'これは僕の「白」', kind: 'solo', accent: '「白」' },

  // Verse 2
  { start: 107.72, end: 111.0, text: '視界の隅の　数字が増える', kind: 'verse' },
  { start: 111.16, end: 114.4, text: '白の半径　1キロ　2キロ', kind: 'verse', accent: '1キロ　2キロ' },
  { start: 114.58, end: 117.9, text: 'ため息ひとつ　つくたびに', kind: 'verse' },
  { start: 118.04, end: 120.9, text: '街の景色が　霞んでく', kind: 'verse' },
  { start: 121.06, end: 124.3, text: '踏みしめるたび　足元で', kind: 'verse' },
  { start: 124.5, end: 127.3, text: 'きゅっと鳴るのは　僕の声', kind: 'verse' },
  { start: 127.4, end: 131.2, text: '喉の奥では　凍ったままの', kind: 'verse' },
  { start: 131.4, end: 134.2, text: 'あと一文字が　待っている', kind: 'verse' },

  // Pre-Chorus 2
  { start: 134.42, end: 137.9, text: '君が見上げる　滲んだ空', kind: 'pre' },
  { start: 138.06, end: 141.7, text: '「きれいだね」って　小さく笑う', kind: 'pre' },
  { start: 141.88, end: 144.6, text: 'それ　全部　僕なんだよ', kind: 'pre' },
  { start: 144.78, end: 148.6, text: 'なのに唇　動かない', kind: 'pre' },

  // Chorus 2
  { start: 149.1, end: 151.5, text: 'I breathe it out, WHITEOUT', kind: 'whiteout', accent: 'WHITEOUT' },
  { start: 151.6, end: 154.9, text: '吐息ひとつ　またひとつ', kind: 'chorus' },
  { start: 155.0, end: 160.8, text: '言えなかった　言葉の数だけ', kind: 'chorus' },
  { start: 161.6, end: 164.4, text: "Can't let it out, WHITEOUT", kind: 'whiteout', accent: 'WHITEOUT' },
  { start: 164.5, end: 168.1, text: '冷たい空に　重なっていく', kind: 'chorus' },
  { start: 168.2, end: 173.3, text: 'この世界を　塗り替えてく', kind: 'chorus' },

  // Post-Chorus 2
  { start: 173.6, end: 176.9, text: 'これは僕の「白」', kind: 'solo', accent: '「白」' },

  // Bridge
  { start: 188.92, end: 192.4, text: 'ノイズが走る　冬の空', kind: 'bridge' },
  { start: 192.6, end: 195.4, text: 'これは夢か　誰かの記録か', kind: 'bridge' },
  { start: 195.5, end: 198.7, text: 'どっちでもいい　確かめたいのは', kind: 'bridge' },
  { start: 198.88, end: 202.0, text: 'この手の　温度だけ', kind: 'bridge', accent: '温度' },
  { start: 202.12, end: 208.6, text: '息に任せて　ばかりじゃなくて', kind: 'bridge' },
  { start: 208.86, end: 214.6, text: '今度は　僕の声で', kind: 'bridge', accent: '僕の声で' },

  // Final Chorus
  { start: 215.2, end: 218.1, text: 'I sing it out, WHITEOUT', kind: 'whiteout', accent: 'WHITEOUT' },
  { start: 218.22, end: 221.1, text: '僕の声が　空を越える', kind: 'chorus' },
  { start: 221.28, end: 226.8, text: '「ありがとう」　「ごめんね」　「そばにいて」', kind: 'chorus' },
  { start: 227.58, end: 231.3, text: 'I let it out, WHITEOUT', kind: 'whiteout', accent: 'WHITEOUT' },
  { start: 231.52, end: 234.4, text: '白い息が　追いかける', kind: 'chorus' },
  { start: 234.5, end: 237.9, text: '声と白が　重なっていく', kind: 'chorus' },
  { start: 238.04, end: 244.8, text: '君が「きれい」と　笑った空も', kind: 'chorus' },

  // Post-Chorus 3
  { start: 246.44, end: 253.0, text: 'それは僕の「白」', kind: 'solo', accent: '「白」' },

  // Outro
  { start: 254.06, end: 257.6, text: '見上げた空　果てまで白く', kind: 'outro' },
  { start: 257.8, end: 261.0, text: '君の頬に　ひとひら落ちた', kind: 'outro' },
  { start: 261.14, end: 263.8, text: '君までの距離は　ゼロになった', kind: 'outro', accent: 'ゼロ' },
  { start: 263.96, end: 266.9, text: 'これは君の「白」？', kind: 'outro', accent: '「白」' },
  { start: 267.0, end: 270.6, text: 'それとも僕の「白」？', kind: 'outro', accent: '「白」' },
  { start: 270.96, end: 274.2, text: 'Whiteout...', kind: 'whisper' },
];
