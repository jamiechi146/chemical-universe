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
  // redox reactions of the main-group elements
  'main-group-redox/sodium-water': [M(8, '8.3.2 Chemical Properties'), paper('10.1038/nchem.2161', 'P. E. Mason, F. Uhlig, V. Vaněk, T. Buttersack, S. Bauerecker, P. Jungwirth', 'Nat. Chem.', 2015, '7', '250–254')],
  'main-group-redox/solvated-electron': [M(8, '8.3.2 Chemical Properties')],
  'main-group-redox/halogen-displacement': [B(4, 'Exercises: Oxidation–Reduction Reactions (Cl₂ + NaBr)')],
  'main-group-redox/triiodide': [M(6, '6.4.2 Spectroscopic Support for Frontier Orbital Interactions')],
  'main-group-redox/chlorine-hydrolysis': [B(7, '7.8 Trends for Selected Nonmetals'), M(8, '8.9.1 The Elements'), paper('10.1021/ic00084a014', 'T. X. Wang, D. W. Margerum', 'Inorg. Chem.', 1994, '33', '1050–1055')],
  'main-group-redox/hypochlorite-iodide': [paper('10.1021/ic00244a012', 'K. Kumar, R. A. Day, D. W. Margerum', 'Inorg. Chem.', 1986, '25', '4344–4350')],
  'main-group-redox/chloramine': [
    B(22, '22.7 Nitrogen'), paper('10.1021/es0347484', 'Z. Qiang, C. D. Adams', 'Environ. Sci. Technol.', 2004, '38', '1435–1444'),
    paper('10.1021/jp9088657', 'M. S. Rayson, M. Altarawneh, J. C. Mackie, E. M. Kennedy, B. Z. Dlugogorski', 'J. Phys. Chem. A', 2010, '114', '2597–2606'),
  ],
  'main-group-redox/peroxide-iodide': [B(14, '14.7 Catalysis'), paper('10.1039/dt9850002525', 'D. F. Evans, M. W. Upton', 'J. Chem. Soc., Dalton Trans.', 1985, '', '2525–2529')],
  // electron transfer
  'electron-transfer/inner-sphere': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions')],
};
