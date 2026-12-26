import { registerRoot } from 'remotion';
import { KotonohaShortPackCompositions } from './ShortsPack';

// Render the same six Studio compositions without loading unrelated MVs and their web fonts.
registerRoot(KotonohaShortPackCompositions);
