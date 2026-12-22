export interface ModuleMeta {
  id: string;
  zh: string;
}

export interface CatalogEntry {
  /** e.g. S01 */
  code: string;
  id: string;
  module: string;
  /** full display name "中文（English）" */
  name: string;
  substrate: string;
  /** modules that show a cross-link to this reaction */
  crossLinks: string[];
  disputed: 'no' | 'yes' | 'partial';
  disputeNote: string;
  /** earliest level at which the item appears */
  level?: Level;
  /** knowledge items: visualization type */
  viz?: string;
  /** knowledge items: textbook chapters (as written in the catalogue) */
  chapters?: string;
  /** codes of the items needed directly before this one, e.g. OG-K02, S01 */
  prerequisites?: string[];
  /** knowledge items: cross-links as written in the catalogue, e.g. organic/S01 */
  links?: string[];
}

export type Level = 'high-school' | 'undergraduate' | 'graduate' | 'doctoral';
export const LEVELS: Level[] = ['high-school', 'undergraduate', 'graduate', 'doctoral'];
/** catalogue column text (Chinese) -> level id */
export const LEVEL_ZH: Record<string, Level> = { 高中: 'high-school', 大学: 'undergraduate', 研究生: 'graduate', 博士: 'doctoral' };
