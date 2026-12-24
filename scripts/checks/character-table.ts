// Checks for the visualization type "character-table" (and src/knowledge/characters.ts): great orthogonality theorem,
// sum of squared dimensions, homomorphism, printed tables, reduction coefficients, SALCs, selection-rule integrals.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { characters, charGroup, charMol, reduce, sumText, vibrations } from '../../src/knowledge/characters.ts';
import { basisOf, checkCharData, checkGroups, comboText } from '../../src/knowledge/chartable.ts';
import { salcs } from '../../src/knowledge/characters.ts';

export default function check(items: [string, Knowledge][]): string[] {
  const out = checkGroups();
  // textbook results: Miessler 4.4.2 (H2O, XeF4), 5.4.4 (NH3), 5.4.6 (BF3)
  const eq = (what: string, got: string, want: string) => { if (got !== want) out.push(`character-table: ${what} 得 ${got}，教材为 ${want}`); };
  const red = (mol: string, b: 's' | 'pz' | 'pt' | 'all') => { const m = charMol(mol), g = charGroup(m.group); return sumText(g, reduce(g, characters(g, basisOf(m, b).D)).map((r) => r.n)); };
  eq('H2O 的 3N 表示', red('h2o', 'all'), '3A_{1} + A_{2} + 3B_{1} + 2B_{2}');
  eq('XeF4 的 3N 表示', red('xef4', 'all'), 'A_{1g} + A_{2g} + B_{1g} + B_{2g} + E_{g} + 2A_{2u} + B_{2u} + 3E_{u}');
  eq('NH3 的三个 H 1s', red('nh3', 's'), 'A_{1} + E');
  eq('BF3 的三个 F 2pz', red('bf3', 'pz'), 'A_{2}″ + E″');
  const x = charMol('xef4'), gx = charGroup('D4h');
  eq('XeF4 的振动', sumText(gx, vibrations(gx, x.atoms).vib), 'A_{1g} + B_{1g} + B_{2g} + A_{2u} + B_{2u} + 2E_{u}');
  const n = charMol('nh3'), b = basisOf(n, 's');
  const e = comboText(salcs(charGroup('C3v'), b.D, 2)[0][0], b.names);
  eq('NH3 的 E 组合', `${e.norm} ${e.sum}`, '1/√6 2φ_{1} − φ_{2} − φ_{3}');
  for (const [w, k] of items) out.push(...checkCharData(k.data).map((p) => `${w}: ${p}`));
  return out;
}
