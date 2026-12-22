// Samples a hydrogen-like orbital ψ on a cubic grid and extracts the two isosurfaces
// ψ = +iso (positive phase) and ψ = −iso (negative phase) with marching cubes. Runs in a Web Worker
// (orbital.worker.ts) so the page stays responsive; called directly only where workers are unavailable.
// Lookup tables: edgeTable / triTable from three.js (MIT), standard corner / edge numbering
//   corners 0:(0,0,0) 1:(1,0,0) 2:(1,1,0) 3:(0,1,0) 4:(0,0,1) 5:(1,0,1) 6:(1,1,1) 7:(0,1,1)
//   a corner bit is set when the field is below the isolevel.
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';
import { extent, psi, radialNorm } from '../hydrogen.ts';
import { aoValue } from '../eht.ts';

export interface OrbitalRequest {
  id: number;
  n: number;
  l: number;
  m: number;
  Z: number;
  /** isovalue as a fraction of max |ψ| on the grid */
  isoFrac: number;
  /** grid points per edge */
  res: number;
  /**
   * optional linear combination Σ c·ψ_nlm(r − at) of hydrogen-like orbitals with the same Z (hybrid orbitals,
   * two-centre combinations); when given, n / l / m above are ignored
   */
  terms?: { n: number; l: number; m: number; c: number; at?: [number, number, number] }[];
  /** Slater orbitals of a molecule: Σ c·χ(r − at), positions in bohr; when given, everything above but isoFrac / res is ignored */
  sto?: { n: number; l: number; m: number; z: [number, number][]; c: number; at: [number, number, number] }[];
  /** optional half edge of the sampled cube (bohr); default: extent(n, Z) */
  L?: number;
}

export interface Surface {
  positions: Float32Array;
  normals: Float32Array;
}

export interface OrbitalResult {
  id: number;
  /** half edge of the sampled cube (bohr) */
  L: number;
  iso: number;
  maxAbs: number;
  plus: Surface;
  minus: Surface;
  ms: number;
}

const CORNER: [number, number, number][] = [
  [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],
  [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1],
];
const EDGE: [number, number][] = [
  [0, 1], [1, 2], [3, 2], [0, 3],
  [4, 5], [5, 6], [7, 6], [4, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

function sample(req: OrbitalRequest) {
  const { n, l, m, Z, res } = req;
  const L = req.L ?? extent(n, Z);
  const h = (2 * L) / (res - 1);
  const norm = radialNorm(n, l, Z);
  const terms = req.terms?.map((t) => ({ ...t, at: t.at ?? [0, 0, 0], norm: radialNorm(t.n, t.l, Z) }));
  const f = new Float32Array(res * res * res);
  let maxAbs = 0;
  for (let k = 0; k < res; k++) {
    const z = -L + k * h;
    for (let j = 0; j < res; j++) {
      const y = -L + j * h;
      for (let i = 0; i < res; i++) {
        const x = -L + i * h;
        let v = 0;
        if (req.sto) for (const a of req.sto) v += a.c * aoValue(a, x - a.at[0], y - a.at[1], z - a.at[2]);
        else if (terms) for (const t of terms) v += t.c * psi(t.n, t.l, t.m, Z, x - t.at[0], y - t.at[1], z - t.at[2], t.norm);
        else v = psi(n, l, m, Z, x, y, z, norm);
        f[i + res * (j + res * k)] = v;
        if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
      }
    }
  }
  return { f, L, h, maxAbs };
}

/** isosurface of s·f = iso; normals point away from the lobe (−∇(s·f)) */
function surface(f: Float32Array, res: number, L: number, h: number, iso: number, s: number): Surface {
  const pos: number[] = [];
  const nor: number[] = [];
  const at = (i: number, j: number, k: number) => s * f[i + res * (j + res * k)];
  const grad = (i: number, j: number, k: number): [number, number, number] => {
    const c = (a: number) => Math.min(res - 1, Math.max(0, a));
    return [
      (at(c(i + 1), j, k) - at(c(i - 1), j, k)) / (2 * h),
      (at(i, c(j + 1), k) - at(i, c(j - 1), k)) / (2 * h),
      (at(i, j, c(k + 1)) - at(i, j, c(k - 1))) / (2 * h),
    ];
  };
  const vx = new Float32Array(12 * 3);
  const vn = new Float32Array(12 * 3);
  const val = new Float32Array(8);
  for (let k = 0; k < res - 1; k++) {
    for (let j = 0; j < res - 1; j++) {
      for (let i = 0; i < res - 1; i++) {
        let idx = 0;
        for (let c = 0; c < 8; c++) {
          const [dx, dy, dz] = CORNER[c];
          val[c] = at(i + dx, j + dy, k + dz);
          if (val[c] < iso) idx |= 1 << c;
        }
        const bits = edgeTable[idx];
        if (!bits) continue;
        for (let e = 0; e < 12; e++) {
          if (!(bits & (1 << e))) continue;
          const [a, b] = EDGE[e];
          const t = (iso - val[a]) / (val[b] - val[a] || 1e-30);
          const [ax, ay, az] = CORNER[a];
          const [bx, by, bz] = CORNER[b];
          vx[e * 3] = -L + (i + ax + t * (bx - ax)) * h;
          vx[e * 3 + 1] = -L + (j + ay + t * (by - ay)) * h;
          vx[e * 3 + 2] = -L + (k + az + t * (bz - az)) * h;
          const ga = grad(i + ax, j + ay, k + az);
          const gb = grad(i + bx, j + by, k + bz);
          let gx = ga[0] + t * (gb[0] - ga[0]);
          let gy = ga[1] + t * (gb[1] - ga[1]);
          let gz = ga[2] + t * (gb[2] - ga[2]);
          const gl = Math.hypot(gx, gy, gz) || 1;
          gx /= -gl;
          gy /= -gl;
          gz /= -gl;
          vn[e * 3] = gx;
          vn[e * 3 + 1] = gy;
          vn[e * 3 + 2] = gz;
        }
        for (let q = idx * 16; triTable[q] !== -1; q += 3) {
          for (const e of [triTable[q], triTable[q + 1], triTable[q + 2]]) {
            pos.push(vx[e * 3], vx[e * 3 + 1], vx[e * 3 + 2]);
            nor.push(vn[e * 3], vn[e * 3 + 1], vn[e * 3 + 2]);
          }
        }
      }
    }
  }
  return { positions: new Float32Array(pos), normals: new Float32Array(nor) };
}

/** sample the orbital and extract both isosurfaces */
export function computeOrbital(req: OrbitalRequest): OrbitalResult {
  const t0 = performance.now();
  const { f, L, h, maxAbs } = sample(req);
  const iso = req.isoFrac * maxAbs;
  const plus = surface(f, req.res, L, h, iso, 1);
  const minus = surface(f, req.res, L, h, iso, -1);
  return { id: req.id, L, iso, maxAbs, plus, minus, ms: performance.now() - t0 };
}
