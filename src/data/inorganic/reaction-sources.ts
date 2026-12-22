// Sources of the inorganic reactions. A reference is "checked" only after the section was read in the book itself.
import type { BookRef, PaperRef, ReactionSources } from '../sources/types.ts';

const M = (chapter: number, section: string): BookRef => ({ book: 'miessler-5e', chapter, section, status: 'checked' });
const B = (chapter: number, section: string): BookRef => ({ book: 'brown-12e', chapter, section, status: 'checked' });
const L = (chapter: number, section: string): BookRef => ({ book: 'lehninger-8e', chapter, section, status: 'checked' });
const C = (chapter: number, section: string): BookRef => ({ book: 'clayden-2e', chapter, section, status: 'checked' });
/** papers: the DOI record (authors, journal, volume, pages) was read; the full text was not */
const paper = (doi: string, authors: string, journal: string, year: number, volume: string, pages: string): PaperRef => ({ doi, authors, journal, year, volume, pages, status: 'checked' });

export const SOURCES: ReactionSources = {
  // acid–base and adduct formation
  'acid-base/proton-transfer': [B(16, '16.2 Brønsted–Lowry Acids and Bases'), M(6, '6.3 Brønsted–Lowry Concept')],
  'acid-base/grotthuss': [L(2, 'Pure Water Is Slightly Ionized (proton hopping)')],
  'acid-base/lewis-adduct': [M(6, '6.4 Lewis Acid–Base Concept and Frontier Orbitals')],
  'acid-base/aqua-hydrolysis': [M(6, '6.3.9 Brønsted–Lowry Acidity of Aqueous Cations')],
  'acid-base/aluminium-amphoterism': [B(17, '17.5 Factors That Affect Solubility (Amphoterism)')],
  'acid-base/co2-hydration': [B(22, '22.9 Carbon'), L(5, 'Hemoglobin Also Transports H⁺ and CO₂')],
  'acid-base/superacid': [M(6, '6.3.2 Brønsted–Lowry Superacids')],
  'acid-base/flp-hydrogen': [M(6, '6.4.8 Frustrated Lewis Pairs')],
  // substitution and hydrolysis at main-group centres
  'main-group-substitution/boron-hydrolysis': [B(6, 'Sample Integrative Exercise: Putting Concepts Together (BCl₃ + H₂O)'), M(8, '8.5.2 Other Chemistry of the Group 13 Elements')],
  'main-group-substitution/diborane-cleavage': [
    M(8, '8.5.1 The Elements (Bonding in Diborane)'),
    paper('10.1021/ja203648w', 'X. Chen, X. Bao, J.-C. Zhao, S. G. Shore', 'J. Am. Chem. Soc.', 2011, '133', '14172–14175'),
  ],
  'main-group-substitution/silicon-hydrolysis': [
    C(27, 'Silicon and carbon compared'),
    paper('10.1021/jp034618h', 'S. K. Ignatov, P. G. Sennikov, A. G. Razuvaev, L. A. Chuprov, O. Schrems, B. S. Ault', 'J. Phys. Chem. A', 2003, '107', '8705–8713'),
  ],
  'main-group-substitution/pcl3-hydrolysis': [B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi')],
  'main-group-substitution/ncl3-hydrolysis': [paper('10.1021/ic00268a005', 'K. Kumar, R. W. Shinness, D. W. Margerum', 'Inorg. Chem.', 1987, '26', '3430–3434')],
  'main-group-substitution/pcl5-hydrolysis': [B(22, '22.8 The Other Group 5A Elements: P, As, Sb, and Bi')],
  'main-group-substitution/so3-hydration': [M(8, '8.8.1 The Elements'), paper('10.1073/pnas.97.16.8874', 'T. Loerting, K. R. Liedl', 'Proc. Natl. Acad. Sci. U.S.A.', 2000, '97', '8874–8878')],
  'main-group-substitution/sulfur-sulfite': [B(22, '22.6 The Other Group 6A Elements: S, Se, Te, and Po')],
  'main-group-substitution/xenon-fluoride-cation': [M(8, '8.10.2 Chemistry of Group 18 Elements')],
  // electron transfer
  'electron-transfer/inner-sphere': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions')],
};
