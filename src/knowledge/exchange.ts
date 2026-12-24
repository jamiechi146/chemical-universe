// NMR line shapes under chemical exchange, mode "exchange" of the "nmr-spectrum" type (pure functions, no DOM).
// McConnell equations for the transverse magnetization of n sites (steady state, no saturation, no strong coupling):
//   S(nu) = 2 Re  1ᵀ·[ 2πi(nu − nu_j) + R + (exchange) ]⁻¹·p ,   R = π·w0 ,   integral over nu = total population
// The exchange matrix holds rate constants k(from → to) in s⁻¹; populations obey detailed balance.
// Rate constant from the Eyring equation with a transmission coefficient of 1.
export const KB = 1.380649e-23;
export const PLANCK = 6.62607015e-34;
export const RGAS = 8.314462618;

/** first-order rate constant (s⁻¹) at T (K) for a free energy of activation in kJ/mol */
export const eyring = (T: number, dG: number) => ((KB * T) / PLANCK) * Math.exp((-dG * 1000) / (RGAS * T));
/** free energy of activation (kJ/mol) that gives the rate constant k at T */
export const barrier = (T: number, k: number) => (RGAS * T * Math.log((KB * T) / (PLANCK * k))) / 1000;
/** rate constant at coalescence of two equally populated sites without coupling, dv in Hz */
export const kCoal = (dv: number) => (Math.PI * dv) / Math.SQRT2;
/** temperature at which the rate constant reaches k (bisection; dG taken as independent of T) */
export function tempFor(k: number, dG: number): number {
  let [a, b] = [20, 3000];
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (eyring(m, dG) < k) a = m; else b = m; }
  return (a + b) / 2;
}

export interface ExSite {
  id: string;
  /** resonance frequency relative to the reference point (Hz) */
  hz: number;
  /** population (sum 1) */
  p: number;
}
export interface ExSystem {
  sites: ExSite[];
  /** rate[i][j]: rate constant from site i to site j (s⁻¹) */
  rate: number[][];
}
/** natural line width (full width at half height, Hz) used for all pictures */
export const W0 = 2;

/** two sites; k is the rate constant A → B, the way back follows from the populations */
export const twoSite = (dv: number, pA: number, k: number): ExSystem => ({
  sites: [{ id: 'A', hz: dv / 2, p: pA }, { id: 'B', hz: -dv / 2, p: 1 - pA }],
  rate: [[0, k], [(k * pA) / (1 - pA), 0]],
});
/**
 * Five hydrogens of an η¹-C₅H₅ ring; k: rate constant with which the metal leaves its carbon, half to each side.
 * Ring positions counted from the metal-bound carbon: 0 = A, ±1 = B, ±2 = C. shift = 1 (1,2-shift) or 2 (1,3-shift).
 */
export function ringSites(hz: { A: number; B: number; C: number }, shift: 1 | 2, k: number): ExSystem {
  const ids = ['A', 'B', 'C', 'C', 'B'] as const; // positions 0, 1, 2, 3 = -2, 4 = -1
  const rate = ids.map(() => new Array<number>(5).fill(0));
  for (let i = 0; i < 5; i++) for (const s of [shift, 5 - shift]) rate[i][(i + s) % 5] += k / 2;
  return { sites: ids.map((id) => ({ id, hz: hz[id], p: 0.2 })), rate };
}
/** rate constant with which one kind of hydrogen changes its chemical shift */
export function leaving(s: ExSystem, id: string): number {
  const i = s.sites.findIndex((x) => x.id === id);
  return s.rate[i].reduce((t, r, j) => t + (s.sites[j].id === id ? 0 : r), 0);
}
/**
 * Nucleus P in two equally populated sites, coupled to a spin-½ metal nucleus (J, Hz). Intramolecular exchange keeps
 * the metal nucleus, so the spin label stays; after dissociation P meets another metal nucleus with either spin.
 */
export function coupledSites(dv: number, JA: number, JB: number, dissociative: boolean, k: number): ExSystem {
  const sites = (['A', 'B'] as const).flatMap((id) => [1, -1].map((m) => ({ id, m, hz: (id === 'A' ? dv / 2 : -dv / 2) + (m * (id === 'A' ? JA : JB)) / 2, p: 0.25 })));
  const rate = sites.map((a) => sites.map((b) => (a.id === b.id ? 0 : dissociative ? k / 2 : a.m === b.m ? k : 0)));
  return { sites: sites.map(({ id, hz, p }) => ({ id, hz, p })), rate };
}

/** absorption at the frequency nu (Hz); complex Gaussian elimination */
export function absorption(s: ExSystem, nu: number, w0 = W0): number {
  const n = s.sites.length;
  const re: number[][] = [];
  const im: number[][] = [];
  const out = s.rate.map((r) => r.reduce((a, b) => a + b, 0));
  for (let i = 0; i < n; i++) {
    re.push([...s.sites.map((_, j) => (i === j ? Math.PI * w0 + out[i] : -s.rate[j][i])), s.sites[i].p]);
    im.push([...s.sites.map((x, j) => (i === j ? 2 * Math.PI * (nu - x.hz) : 0)), 0]);
  }
  for (let c = 0; c < n; c++) {
    // diagonally dominant by columns: no pivoting needed
    const d = re[c][c] ** 2 + im[c][c] ** 2;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const fr = (re[r][c] * re[c][c] + im[r][c] * im[c][c]) / d;
      const fi = (im[r][c] * re[c][c] - re[r][c] * im[c][c]) / d;
      if (!fr && !fi) continue;
      for (let j = c; j <= n; j++) {
        const [a, b] = [re[c][j], im[c][j]];
        re[r][j] -= fr * a - fi * b;
        im[r][j] -= fr * b + fi * a;
      }
    }
  }
  let sum = 0;
  for (let i = 0; i < n; i++) sum += (re[i][n] * re[i][i] + im[i][n] * im[i][i]) / (re[i][i] ** 2 + im[i][i] ** 2);
  return 2 * sum;
}
export const meanHz = (s: ExSystem) => s.sites.reduce((t, x) => t + x.p * x.hz, 0);

/** spectrum on a grid that is dense around the possible line positions */
export function lineShape(s: ExSystem, lo: number, hi: number, n = 700, w0 = W0): { hz: number[]; y: number[] } {
  const hz: number[] = [];
  for (let i = 0; i < n; i++) hz.push(lo + ((hi - lo) * i) / (n - 1));
  // averages of any subset of lines occur in fast exchange: single sites, the mean, and means of the lines with equal spin
  const c = [...s.sites.map((x) => x.hz), meanHz(s)];
  if (s.sites.length === 4) c.push((s.sites[0].hz + s.sites[2].hz) / 2, (s.sites[1].hz + s.sites[3].hz) / 2);
  for (const x of new Set(c)) for (let q = -30; q <= 30; q++) hz.push(x + q * w0 * 0.2, x + Math.sign(q) * w0 * 6 * 1.12 ** Math.abs(q));
  const g = [...new Set(hz.filter((x) => x >= lo && x <= hi))].sort((a, b) => a - b);
  return { hz: g, y: g.map((x) => absorption(s, x, w0)) };
}
/** positions of the maxima higher than a fraction of the highest one */
export function maxima(l: { hz: number[]; y: number[] }, frac = 0.01): number[] {
  const top = Math.max(...l.y);
  return l.hz.filter((_, i) => i > 0 && i < l.y.length - 1 && l.y[i] > l.y[i - 1] && l.y[i] >= l.y[i + 1] && l.y[i] > frac * top);
}

export type Regime = 'slow' | 'below' | 'at' | 'above' | 'fast';
/** where k lies relative to the value at coalescence */
export const regime = (k: number, kc: number): Regime => (k < kc / 20 ? 'slow' : k < kc / 1.15 ? 'below' : k <= kc * 1.15 ? 'at' : k < kc * 20 ? 'above' : 'fast');

export interface ExchangeData {
  mode: 'exchange';
  ring: {
    name: string;
    /** chemical shifts (ppm) of the static spectrum */
    A: number; B: number; C: number;
    /** temperatures (K) of the stacked spectra */
    temps: number[];
    source: string;
  };
  /** coupling example: illustrative numbers */
  coupled: { dd: number; JA: number; JB: number; note: string };
}
export const isExchange = (d: unknown): d is ExchangeData => (d as { mode?: string } | undefined)?.mode === 'exchange';

/* ---------- checks ---------- */
export function checkExchange(d: ExchangeData): string[] {
  const out: string[] = [];
  const bad = (m: string) => out.push(`exchange: ${m}`);
  const close = (a: number, b: number, tol: number, m: string) => { if (!(Math.abs(a - b) <= tol * Math.abs(b))) bad(`${m}：得到 ${a}，应为 ${b}`); };
  if (!d.ring.source || !d.coupled.note) bad('缺少数据出处或说明');
  if (d.ring.temps.some((t) => !(t > 0))) bad('温度无效');
  const area = (s: ExSystem, w0 = W0) => {
    // substitution nu = c + a·tan(u) covers the whole axis
    const c = meanHz(s);
    const a = Math.max(20, ...s.sites.map((x) => Math.abs(x.hz - c)));
    let t = 0;
    const n = 40000;
    for (let i = 0; i < n; i++) { const u = (-0.5 + (i + 0.5) / n) * Math.PI; t += (absorption(s, c + a * Math.tan(u), w0) * a * Math.PI) / (n * Math.cos(u) ** 2); }
    return t;
  };
  const width = (s: ExSystem, near: number) => {
    const y0 = absorption(s, near);
    const side = (q: number) => { let [a, b] = [0, 1e6]; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; if (absorption(s, near + q * m) > y0 / 2) a = m; else b = m; } return a; };
    return side(1) + side(-1);
  };
  // closed two-site formula (equal populations): the general solution must agree
  const closed = (nu: number, dv: number, k: number, w0: number) => {
    const R = Math.PI * w0;
    const w = 2 * Math.PI * nu;
    const W = Math.PI * dv;
    // S = 2 Re[(iw + R + 2k) / ((iw + R)² + 2k(iw + R) + W²)]
    const [nr, ni] = [R + 2 * k, w];
    const [dr, di] = [R * R - w * w + 2 * k * R + W * W, 2 * R * w + 2 * k * w];
    return (2 * (nr * dr + ni * di)) / (dr * dr + di * di);
  };
  for (const k of [1, 80, 444, 5e3, 1e6]) for (const nu of [-150, -100, -3, 0, 60, 101]) close(absorption(twoSite(200, 0.5, k), nu), closed(nu, 200, k, W0), 1e-9, `两位点公式 k=${k} ν=${nu}`);
  // coalescence without natural width: the maximum at the centre appears at k = πΔν/√2
  for (const dv of [50, 200, 1700]) {
    let [a, b] = [0.1 * dv, 10 * dv];
    for (let i = 0; i < 60; i++) {
      const k = (a + b) / 2;
      const s = twoSite(dv, 0.5, k);
      const h = dv * 1e-3;
      if (absorption(s, h, 1e-9) > absorption(s, 0, 1e-9)) a = k; else b = k;
    }
    close((a + b) / 2, kCoal(dv), 1e-4, `Δν=${dv} Hz 的合并速率`);
  }
  // Eyring: known point, inversion, field dependence of the coalescence temperature
  close(eyring(298.15, 0), 6.2124e12, 1e-4, 'k_BT/h（298.15 K）');
  for (const g of [35, 60, 90]) { const T = tempFor(kCoal(200), g); close(barrier(T, kCoal(200)), g, 1e-9, '由合并温度反求 ΔG‡'); if (!(tempFor(kCoal(400), g) > T)) bad('磁场加倍，合并温度应升高'); }
  // limits of the widths
  close(width(twoSite(400, 0.5, 6), 200), W0 + 6 / Math.PI, 0.01, '慢交换的线宽');
  close(width(twoSite(100, 0.5, 5e4), 0), W0 + (Math.PI * 100 ** 2) / (2 * 5e4), 0.01, '快交换的线宽');
  const un = twoSite(120, 0.8, 1e6);
  const lsu = lineShape(un, -200, 200);
  close(lsu.hz[lsu.y.indexOf(Math.max(...lsu.y))], 0.8 * 60 - 0.2 * 60, 0.01, '快交换的峰位应为加权平均');
  close(width(twoSite(400, 0.8, 6), -200), W0 + 24 / Math.PI, 0.02, '少量组分的峰更宽（离开速率为 k·pA/pB）');
  // areas
  for (const s of [twoSite(200, 0.5, 10), twoSite(200, 0.8, 444), ringSites({ A: -130, B: 30, C: 17 }, 1, 90), coupledSites(300, 140, 120, true, 500)]) close(area(s), 1, 2e-3, '总面积');
  // detailed balance
  for (const s of [twoSite(200, 0.7, 10), ringSites({ A: 0, B: 1, C: 2 }, 2, 3), coupledSites(300, 140, 120, true, 5), coupledSites(300, 140, 120, false, 5)])
    s.sites.forEach((x, i) => s.sites.forEach((y, j) => { if (Math.abs(x.p * s.rate[i][j] - y.p * s.rate[j][i]) > 1e-9) bad('不满足细致平衡'); }));
  // ring: 1,2-shift moves H(B) twice as often as H(C), 1,3-shift the other way round
  for (const [sh, r] of [[1, 2], [2, 0.5]] as const) { const s = ringSites({ A: 0, B: 1, C: 2 }, sh, 10); close(leaving(s, 'B') / leaving(s, 'C'), r, 1e-9, `1,${sh + 1}-迁移的速率比`); close(leaving(s, 'A'), 10, 1e-9, 'H(A) 的离开速率'); }
  const { A, B, C } = d.ring;
  close((A + 2 * B + 2 * C) / 5, 5.7, 0.02, 'η¹-环平均峰的位置（教材 5.7 ppm）');
  // coupling: fast intramolecular exchange keeps a doublet with the mean J, dissociative exchange gives a singlet
  const { JA, JB } = d.coupled;
  const f1 = maxima(lineShape(coupledSites(600, JA, JB, false, 1e7), -600, 600));
  if (f1.length !== 2) bad(`分子内快交换应为双峰，得到 ${f1.length} 个峰`); else close(f1[1] - f1[0], (JA + JB) / 2, 0.01, '快交换后的 J');
  if (maxima(lineShape(coupledSites(600, JA, JB, true, 1e7), -600, 600)).length !== 1) bad('解离式快交换应为单峰');
  for (const m of [true, false]) if (maxima(lineShape(coupledSites(1600, JA, JB, m, 1), -1500, 1500)).length !== 4) bad('慢交换应有 4 条线');
  // finite at both ends and the middle of every control
  for (const T of [150, 275, 400]) for (const g of [30, 60, 90]) for (const mhz of [60, 400, 800]) for (const pA of [0.5, 0.7, 0.95]) {
    const k = eyring(T, g);
    for (const s of [twoSite(2 * mhz, pA, k), ringSites({ A: A * mhz, B: B * mhz, C: C * mhz }, 1, k), coupledSites(d.coupled.dd * mhz * 0.405, JA, JB, true, k)])
      if (!lineShape(s, meanHz(s) - 900, meanHz(s) + 900, 60).y.every((y) => Number.isFinite(y) && y >= 0)) bad(`谱线出现无效值（T=${T}, ΔG‡=${g}, ${mhz} MHz）`);
  }
  return out;
}
