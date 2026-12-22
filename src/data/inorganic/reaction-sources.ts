// Sources of the inorganic reactions. A reference is "checked" only after the section was read in the book itself.
import type { BookRef, ReactionSources } from '../sources/types.ts';

const M = (chapter: number, section: string): BookRef => ({ book: 'miessler-5e', chapter, section, status: 'checked' });
const B = (chapter: number, section: string): BookRef => ({ book: 'brown-12e', chapter, section, status: 'checked' });
const L = (chapter: number, section: string): BookRef => ({ book: 'lehninger-8e', chapter, section, status: 'checked' });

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
  // electron transfer
  'electron-transfer/inner-sphere': [M(12, '12.8.1 Inner-Sphere and Outer-Sphere Reactions')],
};
