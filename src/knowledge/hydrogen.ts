// Hydrogen-like atomic orbitals (pure functions, no DOM; also used by scripts/validate.ts).
// Units: lengths in bohr (a0 = 1), nuclear charge Z. Conventions:
//   psi_nlm(r, θ, φ) = R_nl(r) · S_lm(θ, φ) with REAL spherical harmonics S_lm:
//     m > 0: √2 K_lm P_l^m(cos θ) cos(mφ)      m < 0: √2 K_l|m| P_l^|m|(cos θ) sin(|m|φ)      m = 0: K_l0 P_l(cos θ)
//     K_lm = sqrt((2l+1)/(4π) · (l−|m|)!/(l+|m|)!)
//   associated Legendre functions WITHOUT the Condon–Shortley phase (−1)^m, so that m = +1 is p_x, etc.
//   R_nl(r) = N e^{−ρ/2} ρ^l L_{n−l−1}^{(2l+1)}(ρ), ρ = 2Zr/n, generalized Laguerre polynomials L_k^(α)
//   normalized so that ∫ R² r² dr = 1 and ∮ S² dΩ = 1.

export const MAX_N = 5;

function factorial(k: number): number {
  let f = 1;
  for (let i = 2; i <= k; i++) f *= i;
  return f;
}

/** generalized Laguerre polynomial L_k^(alpha)(x) by the three-term recurrence */
export function laguerre(k: number, alpha: number, x: number): number {
  if (k === 0) return 1;
  let l0 = 1;
  let l1 = 1 + alpha - x;
  for (let i = 1; i < k; i++) {
    const l2 = ((2 * i + 1 + alpha - x) * l1 - (i + alpha) * l0) / (i + 1);
    l0 = l1;
    l1 = l2;
  }
  return l1;
}

/** associated Legendre function P_l^m(x), m ≥ 0, without the Condon–Shortley phase */
export function legendre(l: number, m: number, x: number): number {
  // P_m^m = (2m−1)!! (1−x²)^{m/2}
  let pmm = 1;
  const s = Math.sqrt(Math.max(0, 1 - x * x));
  for (let i = 1; i <= m; i++) pmm *= (2 * i - 1) * s;
  if (l === m) return pmm;
  let pm1 = x * (2 * m + 1) * pmm;
  if (l === m + 1) return pm1;
  let pl = 0;
  for (let ll = m + 2; ll <= l; ll++) {
    pl = (x * (2 * ll - 1) * pm1 - (ll + m - 1) * pmm) / (ll - m);
    pmm = pm1;
    pm1 = pl;
  }
  return pl;
}

export function radialNorm(n: number, l: number, Z: number): number {
  const a = (2 * Z) / n;
  return Math.sqrt(a ** 3 * factorial(n - l - 1) / (2 * n * factorial(n + l)));
}

/** R_nl(r) */
export function radial(n: number, l: number, Z: number, r: number, norm = radialNorm(n, l, Z)): number {
  const rho = (2 * Z * r) / n;
  return norm * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

/** real spherical harmonic S_lm(θ, φ) */
export function realY(l: number, m: number, theta: number, phi: number): number {
  const am = Math.abs(m);
  const K = Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (factorial(l - am) / factorial(l + am)));
  const P = legendre(l, am, Math.cos(theta));
  if (m === 0) return K * P;
  return Math.SQRT2 * K * P * (m > 0 ? Math.cos(am * phi) : Math.sin(am * phi));
}

/** ψ at a Cartesian point (bohr) */
export function psi(n: number, l: number, m: number, Z: number, x: number, y: number, z: number, norm = radialNorm(n, l, Z)): number {
  const r = Math.hypot(x, y, z);
  if (r === 0) return l === 0 ? radial(n, 0, Z, 0, norm) * realY(0, 0, 0, 0) : 0;
  return radial(n, l, Z, r, norm) * realY(l, m, Math.acos(z / r), Math.atan2(y, x));
}

/** the real-orbital label, e.g. 2p_x, 3d_{z²}, 4f_{xyz} (convention above) */
export function orbitalLabel(n: number, l: number, m: number): string {
  const L = 'spdfg'[l];
  const sub: Record<string, string> = {
    '1,0': 'z', '1,1': 'x', '1,-1': 'y',
    '2,0': 'z²', '2,1': 'xz', '2,-1': 'yz', '2,2': 'x²−y²', '2,-2': 'xy',
    '3,0': 'z³', '3,1': 'xz²', '3,-1': 'yz²', '3,2': 'z(x²−y²)', '3,-2': 'xyz', '3,3': 'x(x²−3y²)', '3,-3': 'y(3x²−y²)',
  };
  const s = l === 0 ? '' : (sub[`${l},${m}`] ?? `m=${m}`);
  return `${n}${L}${s ? '_' + s : ''}`;
}

/** radial nodes: radii (bohr) where R_nl changes sign, found by scanning and bisection */
export function radialNodes(n: number, l: number, Z: number): number[] {
  const out: number[] = [];
  const rMax = extent(n, Z);
  const N = 4000;
  let prev = radial(n, l, Z, 1e-6);
  for (let i = 1; i <= N; i++) {
    const r = (rMax * i) / N;
    const v = radial(n, l, Z, r);
    if (prev !== 0 && v !== 0 && Math.sign(v) !== Math.sign(prev)) {
      let a = (rMax * (i - 1)) / N;
      let b = r;
      for (let k = 0; k < 60; k++) {
        const c = (a + b) / 2;
        if (Math.sign(radial(n, l, Z, c)) === Math.sign(radial(n, l, Z, a))) a = c;
        else b = c;
      }
      out.push((a + b) / 2);
    }
    prev = v;
  }
  return out;
}

/** angular nodes: θ cones (half-angles in rad; π/2 = the xy plane) and φ planes containing the z axis (angles in rad) */
export function angularNodes(l: number, m: number): { theta: number[]; phi: number[] } {
  const am = Math.abs(m);
  const theta: number[] = [];
  // zeros of P_l^|m|(x) for x in (−1, 1), excluding the poles
  const N = 20000;
  let prev = legendre(l, am, -1 + 1e-9);
  for (let i = 1; i < N; i++) {
    const x = -1 + (2 * i) / N;
    const v = legendre(l, am, x);
    if (v === 0 || (prev !== 0 && Math.sign(v) !== Math.sign(prev))) {
      let a = -1 + (2 * (i - 1)) / N;
      let b = x;
      for (let k = 0; k < 60; k++) {
        const c = (a + b) / 2;
        if (Math.sign(legendre(l, am, c)) === Math.sign(legendre(l, am, a))) a = c;
        else b = c;
      }
      theta.push(Math.acos((a + b) / 2));
      if (v === 0) i++;
    }
    prev = v;
  }
  const phi: number[] = [];
  for (let k = 0; k < am; k++) phi.push(m > 0 ? ((2 * k + 1) * Math.PI) / (2 * am) : (k * Math.PI) / am);
  return { theta: theta.sort((a, b) => a - b), phi };
}

/** radius (bohr) that encloses 99.5 % of the radial probability, plus a margin */
export function extent(n: number, Z: number): number {
  // ⟨r⟩ = (3n² − l(l+1)) / 2Z ≤ 3n²/2Z; integrate the n, l = 0 density as the widest case
  const l = 0;
  const norm = radialNorm(n, l, Z);
  const rEnd = (8 * n * n) / Z + 10 / Z;
  const N = 6000;
  let acc = 0;
  for (let i = 1; i <= N; i++) {
    const r = (rEnd * i) / N;
    const R = radial(n, l, Z, r, norm);
    acc += R * R * r * r * (rEnd / N);
    if (acc >= 0.995) return r * 1.15;
  }
  return rEnd;
}
