// Wand reader (P4.S2 sample, D-020): the phone swung as a wand, one gesture per word. Standalone
// like the rune reader: it imports only its own folder, the casting types and the wand data.
import wandData from '../../data/wand.json';
import { createWandReader } from './read.ts';
import { parseWandSet } from './set.ts';

export { createWandReader, dtw, resample } from './read.ts';
export { canvasOf, inWorld, pathFromOrientation, tipTracker } from './motion.ts';
export { parseWandSet } from './set.ts';
export type * from './types.ts';

export const defaultWandSet = parseWandSet(wandData);
export const defaultWandReader = createWandReader(defaultWandSet);
