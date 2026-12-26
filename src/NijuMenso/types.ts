import type React from 'react';

export type FillProps = { children?: React.ReactNode };
export type CutProps = { t: number };
/** 1カット。from は曲の秒。次のカットの from まで続く */
export type Cut = { from: number; view: React.FC<CutProps>; name: string };
