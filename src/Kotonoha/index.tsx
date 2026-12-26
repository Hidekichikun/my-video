import React from 'react';
import { AbsoluteFill, Audio, useCurrentFrame, useVideoConfig } from 'remotion';
import { KOTONOHA_ASSETS, KOTONOHA_SONG_LEN } from './assets';
import { Awakening, awakeningCovers } from './Awakening';
import { KotonohaEffects, pictureOpacity } from './Effects';
import { LyricLayer } from './LyricLayer';
import { getIntensityAt, getSectionAt } from './lyricsData';
import { VisualStage } from './VisualStage';

export { KOTONOHA_MV_DURATION, KOTONOHA_MV_FPS } from './assets';

// Each character is one 500 ms RMS bucket from kotonoha_energy.json,
// quantized to round(rms * 250) in base 36. Sample at the bucket centres.
const envelope = Array.from(
  'mmmldaeddca8bccdbdeefecddegfhhe566eqnoopooonnnononoomlmmnmmlmmmmmnnononomnnnnlno' +
    'noommonlkjjjikkiihjjjjkjjiihhjihiijgiijnkljljljnllljlnllnmmlllmmmnnllmlnmomjighj' +
    'igikjgghjjjfehonnmmmnmnlnnmmlmmnnnmnlnlllmmlmmlkmnmknlmmlllnmlmlmnnnlnkolllmnnmm' +
    'lmnolj86765ipmg7878ppnnmonnommnooooopnjjijjijjhijjjihjkjihjikjjiijijikknkjkkkkkk' +
    'kkjllllmlkjijjjijjlkijklmjilpnpmonpnqnqpmpppppnqnpproqnsnnnonnnpononnnplnpnnmoop' +
    'npmonqnqnpoooppqpsxtrspppqupjikijlotomonnootqooonpporpqrmhhjrqrqtqrqpqopptpa43rr' +
    'pqqpoqppononqprppoqpomqoopoqorrpqg8766385654343485745356888aa9933413375536bac9co' +
    'rqsrqqrprsqqpprsqprqtrorqrpqprspqqopqpnoppoqoppstqppoqpkdgmtrrrqpqqqrqsssnqsroqp' +
    'qopoqppossqrsppqqrqnpqnppsstuuligdfcccddedccb898487cb959aaeba796763694453uuwvuvw' +
    'wuuuwvwwvuxxywwxvuwsqrp9464rwwxwvwyvwxyxxxyywuq200',
  (c) => parseInt(c, 36) / 34,
);

const energyAt = (time: number) => {
  const pos = Math.max(0, time * 2 - 0.5);
  const i = Math.floor(pos);
  const f = pos - i;
  const a = envelope[i] ?? 0;
  return a + ((envelope[i + 1] ?? 0) - a) * f * f * (3 - 2 * f);
};

const volumeAt = (time: number) =>
  Math.max(0, Math.min(1, (KOTONOHA_SONG_LEN - time) / 1.5));

export const Kotonoha: React.FC = () => {
  const { fps } = useVideoConfig();
  const timeSec = useCurrentFrame() / fps;
  const section = getSectionAt(timeSec);
  const intensity = getIntensityAt(timeSec);
  const props = { timeSec, section, intensity, audioEnergy: energyAt(timeSec) };
  return (
    <AbsoluteFill style={{ backgroundColor: 'black', overflow: 'hidden' }}>
      <Audio src={KOTONOHA_ASSETS.audio} volume={(f) => volumeAt(f / fps)} />
      <AbsoluteFill style={{ opacity: pictureOpacity(timeSec, section) }}>
        {!awakeningCovers(timeSec) && <VisualStage {...props} awakening />}
        <Awakening t={timeSec} audioEnergy={props.audioEnergy} />
        <KotonohaEffects {...props} />
        <LyricLayer timeSec={timeSec} section={section} intensity={intensity} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
