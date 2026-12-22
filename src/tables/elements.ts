// Pure functions of the periodic table: position (period, group, block), electron configurations and unit
// conversion. Used by the page and by scripts/validate.ts.
import type { ElementRow } from '../data/tables/types.ts';

const NOBLE = [2, 10, 18, 36, 54, 86, 118];
export const period = (z: number) => NOBLE.findIndex((n) => z <= n) + 1;
export const isLanthanide = (z: number) => z >= 57 && z <= 71;
export const isActinide = (z: number) => z >= 89 && z <= 103;

/** group 1–18; null for the lanthanides and actinides, whose place in group 3 is disputed */
export function group(z: number): number | null {
  if (z === 1) return 1;
  if (z === 2) return 18;
  if (isLanthanide(z) || isActinide(z)) return null;
  const n = z - NOBLE[period(z) - 2];
  if (n <= 2) return n;
  if (z <= 18) return n + 10;
  if (z <= 54) return n;
  return n - 14;
}

export type Block = 's' | 'p' | 'd' | 'f' | 'd/f';
/** block; La, Lu, Ac, Lr are "d/f" because the two layouts of group 3 disagree about them */
export function block(z: number): Block {
  if (z === 2) return 's';
  if ([57, 71, 89, 103].includes(z)) return 'd/f';
  const g = group(z);
  if (g === null) return 'f';
  return g <= 2 ? 's' : g <= 12 ? 'd' : 'p';
}

/** cell of the 18-column layout with the lanthanides and actinides below (rows 9 and 10) */
export function cell(z: number): { row: number; col: number } {
  if (isLanthanide(z)) return { row: 9, col: z - 57 + 3 };
  if (isActinide(z)) return { row: 10, col: z - 89 + 3 };
  return { row: period(z), col: group(z)! };
}

/** filling order n + l, then n */
const ORDER = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
const CAP: Record<string, number> = { s: 2, p: 6, d: 10, f: 14 };

/** occupation of the first `n` electrons in the simple filling order */
export function aufbau(n: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of ORDER) {
    if (n <= 0) break;
    const k = Math.min(n, CAP[s[1]]);
    out.set(s, k);
    n -= k;
  }
  return out;
}

/** closed cores used by NIST; [Cd], [Hg] are [Kr] / [Xe] plus filled d and s shells */
const CORES: Record<string, number> = { Ne: 10, Ar: 18, Kr: 36, Cd: 48, Xe: 54, Hg: 80, Rn: 86 };

/** occupation of every subshell of a NIST configuration such as "[Ar].3d5.4s" */
export function occupation(conf: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const part of conf.split('.')) {
    const core = part.match(/^\[(\w+)\]$/);
    if (core) {
      if (!(core[1] in CORES)) throw new Error(`unknown core ${part}`);
      for (const [s, k] of aufbau(CORES[core[1]])) out.set(s, k);
      continue;
    }
    const m = part.match(/^(\d[spdf])(\d*)$/);
    if (!m) throw new Error(`cannot read ${part} in ${conf}`);
    out.set(m[1], (out.get(m[1]) ?? 0) + (m[2] ? +m[2] : 1));
  }
  return out;
}

export const electrons = (occ: Map<string, number>) => [...occ.values()].reduce((a, b) => a + b, 0);

/** true when the ground state differs from the simple filling order (Cr, Cu, Pd, La, ...) */
export function isIrregular(z: number, conf: string): boolean {
  const a = occupation(conf);
  const b = aufbau(z);
  return [...new Set([...a.keys(), ...b.keys()])].some((s) => (a.get(s) ?? 0) !== (b.get(s) ?? 0));
}

const coreText = (occ: Iterable<[string, number]>) => [...occ].map(([s, k]) => s + (k > 1 ? k : '')).join('.');
/** the simple filling order written with the same core as `conf` */
export function regularText(z: number, conf: string): string {
  const core = conf.match(/^\[(\w+)\]/);
  if (!core) return coreText(aufbau(z));
  const inner = aufbau(CORES[core[1]]);
  return `[${core[1]}].` + coreText([...aufbau(z)].filter(([s]) => !inner.has(s)).sort(([a], [b]) => +a[0] - +b[0]));
}

/** the same configuration with a noble-gas core: NIST also uses [Cd] and [Hg], which textbooks do not */
export const nobleCore = (conf: string) => conf.replace('[Cd].', '[Kr].4d10.5s2.').replace('[Hg].', '[Xe].4f14.5d10.6s2.');

/** configuration as HTML: noble-gas core, subshell occupations as superscripts */
export const confHtml = (conf: string) => nobleCore(conf).split('.').map((p) => p.replace(/^(\d[spdf])(\d+)$/, '$1<sup>$2</sup>')).join(' ');

/** 1 eV per particle in kJ/mol: e·N_A/1000, both exact in the SI */
export const EV_KJ = (1.602176634e-19 * 6.02214076e23) / 1000;

export type PropId = 'aw' | 'ie';
export interface Prop {
  id: PropId;
  unit: string;
  value: (e: ElementRow) => number | null;
  /** short text for a cell of the table */
  text: (e: ElementRow) => string;
}
export const PROPS: Prop[] = [
  { id: 'aw', unit: '', value: (e) => e.awShort, text: (e) => (e.awShortText ? e.awShortText.split('±')[0].trim() : '') },
  { id: 'ie', unit: 'eV', value: (e) => (e.ie ? +e.ie : null), text: (e) => (e.ie ? (+e.ie).toFixed(Math.min(2, e.ie.split('.')[1]?.length ?? 0)) : '') },
];

/** lower and upper bound of a printed atomic weight: "[a, b]" or "v(u)" with the uncertainty in the last digits */
export function weightRange(aw: string): [number, number] {
  const s = aw.replace(/ /g, '');
  const i = s.match(/^\[([\d.]+),([\d.]+)\]$/);
  if (i) return [+i[1], +i[2]];
  const m = s.match(/^(\d+(?:\.(\d+))?)\((\d+)\)$/);
  if (!m) throw new Error(`cannot read atomic weight ${aw}`);
  const u = +m[3] * 10 ** -(m[2]?.length ?? 0);
  return [+m[1] - u, +m[1] + u];
}
