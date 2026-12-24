// Absorption spectra from band positions and intensities, and the colour they give (pure functions, no DOM).
//   bands   Gaussians in wavenumber: ε(ν̃) = ε_max exp(−4 ln2 (ν̃ − ν̃_max)² / w²), w = full width at half maximum
//   colour  transmitted light 10^(−A(λ)) under the equal-energy illuminant E → CIE 1931 XYZ → sRGB
// Colour matching functions: multi-lobe fit, eq. (4) and table 1 of C. Wyman, P.-P. Sloan, P. Shirley, "Simple
// Analytic Approximations to the CIE XYZ Color Matching Functions", J. Comput. Graph. Tech. 2013, 2 (2), 1–11.
// The white of illuminant E is mapped to the white of the screen (D65) with the Bradford transformation.

export type BandKind = 'd-d' | 'spin-forbidden' | 'LMCT' | 'MLCT' | 'CT';
export interface Band {
  /** position, cm⁻¹ */
  nu: number;
  /** molar absorption coefficient at the maximum, L mol⁻¹ cm⁻¹ */
  eps: number;
  /** full width at half maximum, cm⁻¹ (absent: the width control of the page) */
  w?: number;
  kind: BandKind;
  label: string;
  /** intensity: read from a printed spectrum / illustrative, only the position is sourced / still to be verified */
  epsNote?: 'read' | 'assumed' | 'tbd';
}
export interface Species {
  id: string; label: string;
  bands: Band[];
  /** colour seen in reality, if the source states it */
  seen?: string;
  note: string;
  src: string;
}
export type UvVisData =
  /** a d¹ ion with adjustable Δ, and sourced complexes to compare */
  | { mode: 'colour'; model: { label: string; start: number; min: number; max: number; eps: number; note: string }; species: Species[] }
  /** which selection rules hold → order of magnitude of ε, against sourced examples */
  | { mode: 'rules'; nu: number; species: Species[] }
  /** charge transfer against d–d */
  | { mode: 'ct'; species: Species[]; dd: Band };

export const nmOf = (nu: number) => 1e7 / nu;
export const epsAt = (bands: Band[], nu: number, w: number) => bands.reduce((s, b) => s + b.eps * Math.exp((-4 * Math.LN2 * (nu - b.nu) ** 2) / (b.w ?? w) ** 2), 0);

/* ---------- colour ---------- */
const lobe = (l: number, a: number, b: number, g: number, d: number) => a * Math.exp(-0.5 * ((l - b) * (l < b ? g : d)) ** 2);
/** CIE 1931 2° colour matching functions, λ in nm */
export const cmf = (l: number): [number, number, number] => [
  lobe(l, 0.362, 442.0, 0.0624, 0.0374) + lobe(l, 1.056, 599.8, 0.0264, 0.0323) + lobe(l, -0.065, 501.1, 0.049, 0.0382),
  lobe(l, 0.821, 568.8, 0.0213, 0.0247) + lobe(l, 0.286, 530.9, 0.0613, 0.0322),
  lobe(l, 1.217, 437.0, 0.0845, 0.0278) + lobe(l, 0.681, 459.0, 0.0385, 0.0725),
];
type M3 = number[][];
const mul = (A: M3, v: number[]) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const inv = (m: M3): M3 => {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [[e * i - f * h, c * h - b * i, b * f - c * e], [f * g - d * i, a * i - c * g, c * d - a * f], [d * h - e * g, b * g - a * h, a * e - b * d]].map((r) => r.map((x) => x / D));
};
const BRADFORD: M3 = [[0.8951, 0.2664, -0.1614], [-0.7502, 1.7135, 0.0367], [0.0389, -0.0685, 1.0296]];
const BRADFORD_INV = inv(BRADFORD);
const D65 = [0.95047, 1, 1.08883];
/** XYZ (D65) → linear sRGB, IEC 61966-2-1 */
const SRGB: M3 = [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.204, 1.057]];
const LAMBDA = Array.from({ length: 81 }, (_, i) => 380 + 5 * i);
const CMF = LAMBDA.map(cmf);
const WHITE = [0, 1, 2].map((k) => CMF.reduce((s, c) => s + c[k], 0));
const CONE = (() => { const s = mul(BRADFORD, WHITE.map((x) => x / WHITE[1])), d = mul(BRADFORD, D65); return s.map((x, i) => d[i] / x); })();

/** XYZ relative to white Y = 1 and adapted to D65, for a light with the relative spectrum t(λ) under illuminant E */
export function xyzOf(t: (nm: number) => number): number[] {
  const raw = [0, 0, 0];
  LAMBDA.forEach((l, i) => { const x = t(l); for (let k = 0; k < 3; k++) raw[k] += CMF[i][k] * x; });
  const cone = mul(BRADFORD, raw.map((x) => x / WHITE[1]));
  return mul(BRADFORD_INV, cone.map((x, i) => x * CONE[i]));
}
export interface Colour { css: string; rgb: [number, number, number]; /** CIELAB */ L: number; C: number; h: number }
/** screen colour; `bright`: scale the light up to full brightness (for the absorbed part); `clip`: cut negative channels (spectral colours of the strip) */
export function colourOf(t: (nm: number) => number, bright = false, clip = false): Colour {
  const xyz = xyzOf(t);
  let lin = mul(SRGB, xyz);
  // colours outside sRGB: mix with grey of the same luminance until all channels are non-negative
  const Y = Math.max(1e-9, xyz[1]);
  const lo = Math.min(...lin);
  if (clip) lin = lin.map((x) => Math.max(0, x));
  else if (lo < 0) { const k = Y / (Y - lo); lin = lin.map((x) => Y + (x - Y) * k); }
  const top = Math.max(...lin);
  if (bright ? top > 0 : top > 1) lin = lin.map((x) => x / top);
  const rgb = lin.map((x) => Math.round(255 * (x <= 0.0031308 ? 12.92 * Math.max(0, x) : 1.055 * Math.min(1, x) ** (1 / 2.4) - 0.055))) as [number, number, number];
  const f = xyz.map((x, i) => x / D65[i]).map((x) => (x > 216 / 24389 ? Math.cbrt(x) : ((24389 / 27) * x + 16) / 116));
  const a = 500 * (f[0] - f[1]), b = 200 * (f[1] - f[2]);
  return { css: `rgb(${rgb.join(', ')})`, rgb, L: 116 * f[1] - 16, C: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}
export type Hue = 'none' | 'pink' | 'red' | 'orange' | 'yellow' | 'yellowGreen' | 'green' | 'cyan' | 'blue' | 'violet' | 'purple' | 'dark';
/** a coarse colour name from the CIELAB hue angle (the limits are a convention of this site) */
export function hueName(c: Colour): Hue {
  if (c.L < 12) return 'dark';
  if (c.C < 6) return 'none';
  const lim: [number, Hue][] = [[12, 'pink'], [48, 'red'], [75, 'orange'], [106, 'yellow'], [128, 'yellowGreen'], [172, 'green'], [232, 'cyan'], [288, 'blue'], [316, 'violet'], [350, 'purple'], [361, 'pink']];
  return lim.find(([m]) => c.h < m)![1];
}
/** absorbance spectrum scaled so that its maximum in the visible is A (weakly absorbing tails are not blown up) */
export function scaled(bands: Band[], w: number, A: number): { A: (nm: number) => number; k: number } {
  const e = (nm: number) => epsAt(bands, nmOf(nm), w);
  const vis = Math.max(...LAMBDA.map(e));
  const top = Math.max(vis, 0.02 * Math.max(0, ...bands.map((b) => b.eps)));
  const k = top > 0 ? A / top : 0;
  return { A: (nm) => k * e(nm), k };
}
export const transmitted = (A: (nm: number) => number) => colourOf((l) => 10 ** -A(l));
export const absorbed = (A: (nm: number) => number) => colourOf((l) => 1 - 10 ** -A(l), true);

/* ---------- selection rules ---------- */
export interface Rules { centre: boolean; vibronic: boolean; spin: boolean; soc: boolean }
/** representative order of magnitude of ε for a d–d transition; the ranges come from the item's text */
export function ruleEps(r: Rules): { eps: number; laporte: 'forbidden' | 'vibronic' | 'mixed'; spin: 'allowed' | 'soc' | 'forbidden' } {
  const laporte = !r.centre ? 'mixed' : r.vibronic ? 'vibronic' : 'forbidden';
  const spin = r.spin ? 'allowed' : r.soc ? 'soc' : 'forbidden';
  const base = laporte === 'mixed' ? 500 : laporte === 'vibronic' ? 16 : 0; // 16: geometric mean of 5 … 50
  return { eps: base * (spin === 'allowed' ? 1 : spin === 'soc' ? 1 / 100 : 0), laporte, spin };
}

export function checkUvVisData(d: UvVisData): string[] {
  const out: string[] = [];
  if (!d.species?.length) out.push('no complexes');
  for (const s of d.species ?? []) {
    if (!s.src) out.push(`${s.id}: source missing`);
    if (!s.bands.length) out.push(`${s.id}: no bands`);
    for (const b of s.bands) if (!(b.nu > 3000 && b.nu < 60000) || !(b.eps > 0) || (b.w !== undefined && !(b.w > 0))) out.push(`${s.id}: band ${b.nu}`);
  }
  if (new Set(d.species.map((s) => s.id)).size !== d.species.length) out.push('ids repeat');
  if (d.mode === 'colour' && !(d.model.min < d.model.start && d.model.start < d.model.max && d.model.eps > 0)) out.push('model range');
  return out;
}
