export type KotonohaSectionId =
  | 'intro_koto'
  | 'intro_vocal'
  | 'instrumental_1'
  | 'verse_1'
  | 'pre_chorus_1'
  | 'silence_1'
  | 'chorus_1'
  | 'post_chorus'
  | 'verse_2'
  | 'pre_chorus_2'
  | 'silence_2'
  | 'chorus_2'
  | 'instrumental_break'
  | 'breakdown'
  | 'bridge'
  | 'silence_3'
  | 'final_chorus'
  | 'extended_final_chorus'
  | 'outro';

export type LyricStyle =
  | 'whisper_vertical'
  | 'verse_restrained'
  | 'pre_hypnotic'
  | 'chorus_release'
  | 'english_echo'
  | 'breakdown_glitch'
  | 'bridge_fragile'
  | 'climax_blaze'
  | 'outro_solitary';

export interface KotonohaLyricLine {
  id: string;
  /** Start time in seconds */
  start: number;
  /** End time in seconds */
  end: number;
  /** Display text (Japanese or English) */
  text: string;
  section: KotonohaSectionId;
  style: LyricStyle;
  /** Optional emphasis words inside the line */
  accent?: string;
  /** Preferred layout orientation */
  orientation?: 'vertical' | 'horizontal';
  /** Optional custom anchor position */
  position?: 'left' | 'right' | 'center' | 'lower' | 'upper';
}

export interface KotonohaSectionTiming {
  id: KotonohaSectionId;
  start: number;
  end: number;
  label: string;
}

export interface LyricLayerProps {
  /** Current playback time in seconds (frame / fps) */
  timeSec: number;
  /** Current section id */
  section: KotonohaSectionId;
  /** Emotional / fire intensity 0..1 */
  intensity: number;
}
