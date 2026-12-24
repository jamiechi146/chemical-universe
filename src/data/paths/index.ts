// Learning paths of every subject. A subject without a file here has no paths yet.
import type { LearningPath } from './types.ts';
import { PATHS as ORGANIC } from './organic.ts';
import { PATHS as INORGANIC } from './inorganic.ts';

export const PATHS: LearningPath[] = [...ORGANIC, ...INORGANIC];
