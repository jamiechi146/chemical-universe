// Small dense linear algebra for symmetric matrices (pure functions).

/** eigenvalues (ascending) and eigenvectors (rows, normalised) of a real symmetric matrix; cyclic Jacobi */
export function eigh(M: number[][]): { values: number[]; vectors: number[][] } {
  const n = M.length;
  const a = M.map((r) => Float64Array.from(r));
  const v = M.map((_, i) => Float64Array.from({ length: n }, (_x, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        const apq = a[p][q];
        if (Math.abs(apq) < 1e-15) continue;
        const th = (a[q][q] - a[p][p]) / (2 * apq);
        const t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = a[k][p];
          const akq = a[k][q];
          a[k][p] = c * akp - s * akq;
          a[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = a[p][k];
          const aqk = a[q][k];
          a[p][k] = c * apk - s * aqk;
          a[q][k] = s * apk + c * aqk;
          const vp = v[p][k];
          const vq = v[q][k];
          v[p][k] = c * vp - s * vq;
          v[q][k] = s * vp + c * vq;
        }
      }
  }
  const order = a.map((_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
  return { values: order.map((i) => a[i][i]), vectors: order.map((i) => [...v[i]]) };
}

export const matmul = (A: number[][], B: number[][]): number[][] =>
  A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));

/**
 * Generalised problem H c = E S c by Löwdin orthogonalisation (S symmetric, positive definite).
 * Rows of `vectors` are the coefficients in the original basis, normalised so that c·S·c = 1.
 */
export function eighGeneral(H: number[][], S: number[][]): { values: number[]; vectors: number[][]; smin: number } {
  const n = S.length;
  const s = eigh(S);
  const X = S.map((_, i) => S.map((_x, j) => {
    let t = 0;
    for (let k = 0; k < n; k++) t += (s.vectors[k][i] * s.vectors[k][j]) / Math.sqrt(s.values[k]);
    return t;
  }));
  const r = eigh(matmul(matmul(X, H), X));
  return { values: r.values, vectors: matmul(r.vectors, X), smin: s.values[0] };
}
