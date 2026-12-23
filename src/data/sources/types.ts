// Sources of reaction pages (docs/proposals/reaction-sources.md). Books are registered once with their table of
// contents (checked against the book itself); each reaction lists references by book and chapter, or papers with a
// DOI. Nothing here is written from memory: a reference is "checked" only after the chapter was found in the
// registered table of contents (books) or the DOI record was read (papers); otherwise it is "tbd".

export interface Book {
  id: string;
  authors: string;
  title: string;
  edition: string;
  publisher: string;
  year: number;
  /** table of contents (chapter number and title), filled from the book; empty until checked */
  toc: { n: number; title: string }[];
  /** books arranged by entry instead of chapter: the entries used here */
  entries?: string[];
}

export interface BookRef {
  book: string;
  /** left out for books without chapters */
  chapter?: number;
  /** section heading as printed in the book (optional) */
  section?: string;
  status: 'checked' | 'tbd';
}

export interface PaperRef {
  doi: string;
  authors: string;
  journal: string;
  year: number;
  /** empty for journals without volume numbers */
  volume: string;
  pages: string;
  status: 'checked' | 'tbd';
}

export type SourceRef = BookRef | PaperRef;

/** "<module>/<reaction id>" → references */
export type ReactionSources = Record<string, SourceRef[]>;

export const isBookRef = (r: SourceRef): r is BookRef => 'book' in r;
