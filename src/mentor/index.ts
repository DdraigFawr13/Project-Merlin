// Mentor v1 (P1.S4): one line per cast naming the largest fault, and a replay that overlays the
// trace on the ideal. Describes results only; never changes a grade or a fault (GAME-03).
import mentorData from '../data/mentor.json';
import { parseMentorData } from './say.ts';

export { say, lineKey, parseMentorData, faultName } from './say.ts';
export { buildReplay, drawnUpTo, pathData, smoothPath } from './replay.ts';
export { buildGuide, markAt } from './guide.ts';
export type { GuideMark, GuideStroke } from './guide.ts';
export type * from './types.ts';
export type { Replay, ReplayStroke, IdealStroke, InkMark } from './replay.ts';

/** Maren's lines, checked at load. */
export const defaultMentor = parseMentorData(mentorData);
