// Learning paths (content, CC BY 4.0), docs/proposals/learning-paths.md. A path lists catalogue codes by stage; the
// order inside a stage and the reasons shown for each item are computed from the prerequisites (src/paths.ts).
import type { Level } from '../organic/catalog-types.ts';

export interface Stage {
  title: string;
  /** what is learnt here and why it comes at this point (one or two sentences) */
  why: string;
  items: string[];
}

export interface LearningPath {
  id: string;
  subject: string;
  level: Level;
  zh: string;
  en: string;
  desc: string;
  /** a draft is shown as such until the maintainer approves it */
  status: 'draft' | 'approved';
  stages: Stage[];
}
