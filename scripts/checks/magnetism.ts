// Checks of the visualization type "magnetism": limits of the formulas (high temperature, J = 0, no cooperativity),
// the closed formulas against the van Vleck sum, finite values over all sliders, sources of the measured moments.
import type { Knowledge } from '../../src/knowledge/types.ts';
import * as M from '../../src/knowledge/magnetism.ts';

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.max(1e-12, Math.abs(b));

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  const fail = (w: string, m: string) => out.push(`${w}: ${m}`);
  const w = 'magnetism';
  const grid = (r: readonly [number, number, number]) => [r[0], (r[0] + r[1]) / 2, r[1]];
  const TS = [5, 20, 77, 200, 300, 400];

  if (!near(M.CURIE, 0.125, 1e-3)) fail(w, 'N μ_B²/3k is not about 1/8');
  if (!near(M.muEff(1), 2.828, 1e-3)) fail(w, 'μ_eff = 2.828 √(χT)');
  for (let u = 1; u <= 7; u++) {
    const S = u / 2;
    if (!near(M.muEff(M.curieChiT(S, 2)), M.spinOnly(u), 1e-9)) fail(w, `u = ${u}: moment differs from √(u(u+2))`);
    for (const g of grid(M.RANGES.g)) for (const T of TS) {
      if (!near(M.vanVleck(M.zeeman(S, g), T), M.curieChiT(S, g), 1e-9)) fail(w, `u = ${u}: van Vleck sum is not the Curie law`);
      if (!near(M.curieWeiss(S, g, 0, T), M.curieChiT(S, g), 1e-12)) fail(w, 'θ = 0 is not the Curie law');
    }
    for (const th of [-100, 100]) if (!near(M.curieWeiss(S, 2, th, 1e7), M.curieChiT(S, 2), 1e-4)) fail(w, 'Curie–Weiss, high temperature');
  }

  // pair of spins 1/2
  for (const g of grid(M.RANGES.g)) {
    for (const T of TS) {
      if (!near(M.bleaneyBowers(0, g, T), 2 * M.curieChiT(0.5, g), 1e-12)) fail(w, 'J = 0 is not the Curie law of two spins 1/2');
      for (const J of [-650, -100, -5, 5, 200]) {
        const x = M.bleaneyBowers(J, g, T);
        if (!Number.isFinite(x) || x < 0) fail(w, `Bleaney–Bowers J ${J} T ${T}: ${x}`);
        if (!near(x, M.vanVleck(M.pairLevels(J, g), T), 1e-9)) fail(w, `Bleaney–Bowers J ${J} T ${T} differs from the van Vleck sum`);
      }
    }
    for (const J of [-650, 200]) if (!near(M.bleaneyBowers(J, g, 1e7), 2 * M.curieChiT(0.5, g), 1e-3)) fail(w, 'pair, high-temperature limit');
    if (!near(M.bleaneyBowers(200, g, 1), M.curieChiT(1, g), 1e-6)) fail(w, 'J > 0, low temperature is not S = 1');
    if (M.bleaneyBowers(-200, g, 1) > 1e-9) fail(w, 'J < 0, low temperature is not zero');
  }
  // maximum of χ: kT/|J| = 0.6236
  if (!near((M.chiMaximum(-100, 2)! * M.K_CM) / 100, 0.6236, 1e-3)) fail(w, 'temperature of the χ maximum');
  for (const JF of grid(M.RANGES.JF)) for (const de of grid(M.RANGES.de)) for (const U of grid(M.RANGES.U)) {
    const e = M.exchangeJ(JF, de, U);
    if (!Number.isFinite(e.J) || e.JAF > 0 || !near(e.J + 1e6, JF + e.JAF + 1e6, 1e-12)) fail(w, `J from J_F ${JF}, Δe ${de}, U ${U}`);
  }

  // spin crossover
  for (const dH of grid(M.RANGES.dH)) for (const dS of grid(M.RANGES.dS)) for (const G of grid(M.RANGES.G)) {
    const c = { dH, dS, G };
    const id = `${w} ΔH ${dH} ΔS ${dS} Γ ${G}`;
    const t = M.tHalf(c);
    if (Math.abs(M.slope(c, t, 0.5)) > 1e-9) fail(id, 'γ = 1/2 is not a solution at T½');
    for (const T of TS) {
      const r = M.roots(c, T);
      if (r.length !== 1 && r.length !== 3) fail(id, `${r.length} solutions at ${T} K`);
      if (r.some((x, i) => !(x >= 0 && x <= 1) || (i && x < r[i - 1]))) fail(id, `solutions ${r}`);
      if (M.highSpin(c, T, true) > M.highSpin(c, T, false) + 1e-12) fail(id, 'heating above cooling');
      if (!G && !near(r[0] + 1, 1 / (1 + Math.exp(dH / (M.R_KJ * T) - dS / (1000 * M.R_KJ))) + 1, 1e-9)) fail(id, `Γ = 0 is not the two-state equilibrium at ${T} K`);
    }
    const h = M.hysteresis(c);
    if (![h.up, h.down].every(Number.isFinite) || h.up < t - 1e-6 || h.down > t + 1e-6) fail(id, `loop ${h.up} / ${h.down}`);
    if (G > M.criticalG(c) * 1.05 !== h.up - h.down > 0.05 && Math.abs(G / M.criticalG(c) - 1) > 0.1) fail(id, 'loop and critical Γ disagree');
    if (1 - M.highSpin(c, 1e5, true) > 0.02 && dS > 60) fail(id, 'high-temperature limit is not high spin');
  }

  for (const [id, k] of items) {
    for (const p of M.checkMagnetismData(k.data)) fail(id, p);
    for (const [key, v] of Object.entries(k.defaults ?? {})) {
      const r = M.RANGES[key as keyof typeof M.RANGES];
      if (r && (typeof v !== 'number' || v < r[0] || v > r[1])) fail(id, `default ${key} outside its range`);
    }
  }
  return out;
}
