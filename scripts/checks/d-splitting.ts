// Checks of the visualization type "d-splitting": item data, limits of the angular overlap model, electron counts,
// energy zeros and the crossover between high and low spin.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { dLevels } from '../../src/engine/dlevels.ts';
import * as D from '../../src/knowledge/dsplit.ts';

const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const fail = (w: string, m: string) => out.push(`${w}: ${m}`);

  // Miessler, table 10.10 / 10.11: sums of the σ and π factors in the order z², x²−y², xz, yz, xy
  const TABLE: [D.Geometry, number[], number[]][] = [
    ['octahedral', [3, 3, 0, 0, 0], [0, 0, 4, 4, 4]],
    ['tetrahedral', [0, 0, 4 / 3, 4 / 3, 4 / 3], [8 / 3, 8 / 3, 8 / 9, 8 / 9, 8 / 9]],
    ['square-planar', [1, 3, 0, 0, 0], [0, 0, 2, 2, 4]],
    ['square-pyramidal', [2, 3, 0, 0, 0], [0, 0, 3, 3, 4]],
    ['trigonal-bipyramidal', [2.75, 1.125, 0, 0, 1.125], [0, 1.5, 3.5, 3.5, 1.5]],
    ['trigonal-planar', [0.75, 1.125, 0, 0, 1.125], [0, 1.5, 1.5, 1.5, 1.5]],
    ['linear', [2, 0, 0, 0, 0], [0, 0, 2, 2, 0]],
  ];
  for (const [g, s, p] of TABLE) {
    const a = D.levels(D.ligandsOf(g, 1, 0));
    const b = D.levels(D.ligandsOf(g, 0, 1));
    if (a.some((x, i) => !near(x, s[i])) || b.some((x, i) => !near(x, p[i]))) fail('d-splitting', `${g}: σ ${a.map((x) => x.toFixed(3))} / π ${b.map((x) => x.toFixed(3))} differ from the table`);
  }

  const grid = (r: readonly [number, number, number]) => [r[0], (r[0] + r[1]) / 2, r[1]];
  for (const es of grid(D.RANGE.es)) for (const ep of grid(D.RANGE.ep)) for (const q of grid(D.RANGE.q)) for (const g of D.GEOMETRIES) {
    const L = D.ligandsOf(g, es, ep, q);
    const E = D.levels(L);
    const w = `d-splitting ${g} e_σ ${es} e_π ${ep}`;
    if (E.some((x) => !Number.isFinite(x))) fail(w, 'not finite');
    if (D.offDiagonal(L) > 1e-9) fail(w, 'the real d orbitals are not eigenfunctions');
    // the same energies as the reaction pages (full diagonalization)
    const full = dLevels(L).map((x) => x.E).sort((a, b) => a - b);
    if ([...E].sort((a, b) => a - b).some((x, i) => !near(x, full[i], 1e-7))) fail(w, 'differs from dLevels');
    // sum rule: free-ion zero Σ(e_σ + 2e_π), barycentre zero 0
    if (!near(5 * D.mean(E), D.traceOf(L), 1e-8)) fail(w, 'sum of the levels');
    if (Math.abs(E.reduce((a, x) => a + x - D.mean(E), 0)) > 1e-8) fail(w, 'barycentre');
    if (g === 'octahedral' && !near(E[0] - E[2], 3 * es - 4 * ep)) fail(w, 'Δo ≠ 3e_σ − 4e_π');
    if (g === 'tetrahedral' && !near(E[2] - E[0], (4 / 9) * (3 * es - 4 * ep))) fail(w, 'Δt ≠ 4/9 Δo');
    for (let n = 0; n <= 10; n++) for (const P of grid(D.RANGE.P)) {
      const best = D.fillD(E, n, P, 'auto');
      for (const spin of ['auto', 'high', 'low'] as const) {
        const f = D.fillD(E, n, P, spin);
        if (f.occ.reduce((a, x) => a + x, 0) !== n || f.occ.some((x) => x < 0 || x > 2)) fail(w, `d${n} ${spin}: electrons ${f.occ}`);
        if (f.unpaired + 2 * f.pairs !== n) fail(w, `d${n} ${spin}: pairs`);
        if (f.total < best.total - 1e-7) fail(w, `d${n}: "lowest energy" is not the lowest (${spin})`);
      }
      // a full or empty shell gains nothing from the splitting
      if ((n === 0 || n === 10) && Math.abs(D.lfse(E, best)) > 1e-7) fail(w, `d${n}: LFSE not zero`);
    }
  }
  // elongation 1 is the octahedron, and very long axial bonds give the square plane
  const oct = D.levels(D.ligandsOf('octahedral', 7, 1));
  if (D.levels(D.ligandsOf('elongated', 7, 1, 1)).some((x, i) => !near(x, oct[i]))) fail('d-splitting', 'elongated, q = 1');
  const sq = D.levels(D.ligandsOf('square-planar', 7, 1));
  if (D.levels(D.ligandsOf('elongated', 7, 1, 60)).some((x, i) => Math.abs(x - sq[i]) > 1e-6)) fail('d-splitting', 'elongated, long axial bonds');
  // octahedral stabilization energies in units of Δo, and crossover exactly at Δ = P for d4 to d7
  const LFSE: Record<string, number[]> = { high: [0, -0.4, -0.8, -1.2, -0.6, 0, -0.4, -0.8, -1.2, -0.6, 0], low: [0, -0.4, -0.8, -1.2, -1.6, -2, -2.4, -1.8, -1.2, -0.6, 0] };
  const unit = D.levels(D.ligandsOf('octahedral', 1 / 3, 0));
  for (let n = 0; n <= 10; n++) for (const s of ['high', 'low'] as const) if (!near(D.lfse(unit, D.fillD(unit, n, 1, s)), LFSE[s][n])) fail('d-splitting', `d${n} ${s}: LFSE`);
  for (const n of [4, 5, 6, 7]) {
    const at = (d: number) => D.fillD(D.levels(D.ligandsOf('octahedral', d / 3, 0)), n, 18, 'auto').unpaired;
    if (at(17.99) !== D.fillD(unit, n, 1, 'high').unpaired || at(18.01) !== D.fillD(unit, n, 1, 'low').unpaired) fail('d-splitting', `d${n}: crossover not at Δ = P`);
  }

  for (const [id, k] of items) {
    for (const p of D.checkSplitData(k.data)) fail(id, p);
    const d = k.data as D.SplitData;
    if (!k.qualitative) fail(id, 'model picture, must be marked qualitative');
    for (const [key, v] of Object.entries(k.defaults ?? {})) {
      const r = D.RANGE[key as keyof typeof D.RANGE];
      if (r && (typeof v !== 'number' || v < r[0] || v > r[1])) fail(id, `default ${key} outside its range`);
    }
    if (k.defaults?.set && !d.presets?.some((s) => s.id === k.defaults!.set)) fail(id, 'default example unknown');
  }
  return out;
}
