// Book register for sources (approved 2026-11-27, docs/proposals/reaction-sources.md). Tables of contents are
// filled from the books themselves (PDFs or contents pages provided by the maintainer); until then they are empty
// and no chapter reference can be marked "checked".
import type { Book } from './types.ts';

export const BOOKS: Book[] = [
  { id: 'clayden-2e', authors: 'J. Clayden, N. Greeves, S. Warren', title: 'Organic Chemistry', edition: '2nd ed.', publisher: 'Oxford University Press', year: 2012, toc: [] },
  { id: 'march-8e', authors: 'M. B. Smith', title: "March's Advanced Organic Chemistry: Reactions, Mechanisms, and Structure", edition: '8th ed.', publisher: 'Wiley', year: 2020, toc: [] },
  { id: 'anslyn-dougherty', authors: 'E. V. Anslyn, D. A. Dougherty', title: 'Modern Physical Organic Chemistry', edition: '1st ed.', publisher: 'University Science Books', year: 2006, toc: [] },
  { id: 'hartwig-otmc', authors: 'J. F. Hartwig', title: 'Organotransition Metal Chemistry: From Bonding to Catalysis', edition: '1st ed.', publisher: 'University Science Books', year: 2010, toc: [] },
  { id: 'kurti-czako', authors: 'L. Kürti, B. Czakó', title: 'Strategic Applications of Named Reactions in Organic Synthesis', edition: '1st ed.', publisher: 'Elsevier Academic Press', year: 2005, toc: [] },
];
