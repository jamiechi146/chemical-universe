// Visualization type "atomic-orbital": hydrogen-like real orbitals ψ_nlm.
//   3D: the isosurfaces ψ = ±iso (computed in a Web Worker, marching cubes), phase colours as everywhere on
//       the site (blue ψ > 0, orange ψ < 0), optional nodal surfaces (radial spheres, θ cones / the xy
//       plane, φ planes through the z axis), axes.
//   2D (side panel): R(r) and the radial distribution r²R²(r) with the radial nodes marked.
// Everything is computed from the formulas in src/knowledge/hydrogen.ts; nothing is drawn by hand.
// A second mode, "radial-compare", lives in ./radial-compare.ts.
import * as THREE from 'three';
import { Orbit } from '../../engine/viewer3d.ts';
import { angularNodes, extent, orbitalLabel, radial, radialNodes, radialNorm } from '../hydrogen.ts';
import { computeOrbital, type OrbitalRequest, type OrbitalResult } from './orbital-mesh.ts';
import OrbitalWorker from './orbital.worker.ts?worker&inline';
import { t } from '../../i18n/index.ts';
import { mountRadial } from './radial-compare.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const PHASE_A = 0x2f6fde; // ψ > 0 (same as --ph-a)
const PHASE_B = 0xe0812a; // ψ < 0 (same as --ph-b)
const VIEW = 5; // the sampled cube is scaled to half-edge VIEW scene units

const int = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : d);

export function mount(host: HTMLElement, side: HTMLElement, item?: Knowledge): VizInstance {
  // items with data.mode = 'radial-compare' use the 2D comparison of radial distributions instead
  if ((item?.data as { mode?: string } | undefined)?.mode === 'radial-compare') return mountRadial(host, side);
  /* ---------- three.js scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf7f9fb, 1);
  host.appendChild(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', t('orbAria'));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(6, 8, 10);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(-8, -4, -6);
  scene.add(fill);
  const world = new THREE.Group();
  // chemistry convention: z up (three.js is y-up, so the orbital frame is turned −90° about x)
  world.rotation.x = -Math.PI / 2;
  scene.add(world);
  const axes = new THREE.AxesHelper(VIEW * 0.95);
  world.add(axes);
  let needs = true;
  const orbit = new Orbit(camera, cv, () => (needs = true));
  orbit.setHome({ target: [0, 0, 0], dir: [0.55, 0.45, 0.7], dist: 19 });
  orbit.reset();

  const matA = new THREE.MeshPhongMaterial({ color: PHASE_A, shininess: 60, side: THREE.DoubleSide });
  const matB = new THREE.MeshPhongMaterial({ color: PHASE_B, shininess: 60, side: THREE.DoubleSide });
  const matNode = new THREE.MeshBasicMaterial({ color: 0x8d97a2, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const plus = new THREE.Mesh(new THREE.BufferGeometry(), matA);
  const minus = new THREE.Mesh(new THREE.BufferGeometry(), matB);
  world.add(plus, minus);
  const nodes = new THREE.Group();
  world.add(nodes);

  const resize = () => {
    const w = host.clientWidth || 300;
    const h = host.clientHeight || 300;
    renderer.setSize(w, h, false);
    cv.style.width = '100%';
    cv.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    needs = true;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();
  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (!needs) return;
    needs = false;
    renderer.render(scene, camera);
  };
  loop();

  /* ---------- worker ---------- */
  let worker: Worker | null = null;
  try {
    worker = new OrbitalWorker();
  } catch {
    worker = null;
  }
  const res = (navigator.hardwareConcurrency ?? 4) <= 2 ? 44 : 64;
  let reqId = 0;
  const pending = new Map<number, (r: OrbitalResult) => void>();
  if (worker) worker.onmessage = (e: MessageEvent<OrbitalResult>) => pending.get(e.data.id)?.(e.data);
  const compute = (req: OrbitalRequest): Promise<OrbitalResult> =>
    new Promise((resolve) => {
      if (!worker) {
        // no worker available: compute on the main thread with a coarser grid
        resolve(computeOrbital({ ...req, res: Math.min(req.res, 40) }));
        return;
      }
      pending.set(req.id, (r) => {
        pending.delete(req.id);
        resolve(r);
      });
      worker.postMessage(req);
    });

  /* ---------- state ---------- */
  let v: { n: number; l: number; m: number; Z: number; iso: number; nodes: boolean } = { n: 2, l: 1, m: 0, Z: 1, iso: 0.2, nodes: true };
  let last: OrbitalResult | null = null;
  let rNodes: number[] = [];
  let aNodes: { theta: number[]; phi: number[] } = { theta: [], phi: [] };

  const constrain = (p: ParamValues): ParamValues => {
    const n = Math.min(5, Math.max(1, int(p.n, 2)));
    const l = Math.min(n - 1, Math.max(0, int(p.l, 0)));
    const m = Math.min(l, Math.max(-l, int(p.m, 0)));
    const Z = Math.min(6, Math.max(1, int(p.Z, 1)));
    const iso = Math.min(0.6, Math.max(0.02, typeof p.iso === 'number' ? p.iso : 0.2));
    return { n, l, m, Z, iso, nodes: p.nodes !== false };
  };

  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p) as typeof v;
    return [
      { id: 'n', label: t('orbN'), type: 'int', min: 1, max: 5, step: 1 },
      { id: 'l', label: t('orbL'), type: 'int', min: 0, max: c.n - 1, step: 1 },
      { id: 'm', label: t('orbM'), type: 'int', min: -c.l, max: c.l, step: 1 },
      { id: 'Z', label: t('orbZ'), type: 'int', min: 1, max: 6, step: 1 },
      { id: 'iso', label: t('orbIso'), type: 'range', min: 0.02, max: 0.6, step: 0.01 },
      { id: 'nodes', label: t('orbNodes'), type: 'toggle' },
    ];
  };

  const setGeom = (mesh: THREE.Mesh, s: { positions: Float32Array; normals: Float32Array }, scale: number) => {
    mesh.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(s.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(s.normals, 3));
    mesh.geometry = g;
    mesh.scale.setScalar(scale);
  };

  const clearNodes = () => {
    for (const o of [...nodes.children]) {
      nodes.remove(o);
      (o as THREE.Mesh).geometry.dispose();
    }
  };

  const buildNodes = (L: number) => {
    clearNodes();
    const k = VIEW / L;
    for (const r of rNodes) nodes.add(new THREE.Mesh(new THREE.SphereGeometry(r * k, 48, 32), matNode));
    for (const th of aNodes.theta) {
      if (Math.abs(th - Math.PI / 2) < 1e-6) {
        const disc = new THREE.Mesh(new THREE.CircleGeometry(VIEW, 64), matNode);
        nodes.add(disc); // z = 0: the xy plane
      } else {
        // cone with its apex at the nucleus and half-angle θ about +z (θ < 90°) or −z (θ > 90°)
        const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(VIEW * Math.sin(th), VIEW * Math.cos(th))];
        const cone = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), matNode);
        cone.rotation.x = Math.PI / 2; // lathe axis is y; the orbital's polar axis is z
        nodes.add(cone);
      }
    }
    for (const ph of aNodes.phi) {
      // the plane containing the z axis and the direction (cos φ, sin φ, 0)
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2 * VIEW, 2 * VIEW), matNode);
      plane.rotation.order = 'ZXY';
      plane.rotation.z = ph;
      plane.rotation.x = Math.PI / 2;
      nodes.add(plane);
    }
    nodes.visible = v.nodes;
  };

  /* ---------- 2D: R(r) and r²R²(r) ---------- */
  const chart = () => {
    const L = extent(v.n, v.Z);
    const norm = radialNorm(v.n, v.l, v.Z);
    const N = 320;
    const rs = Array.from({ length: N + 1 }, (_, i) => (L * i) / N);
    const R = rs.map((r) => radial(v.n, v.l, v.Z, r, norm));
    const P = rs.map((r, i) => r * r * R[i] * R[i]);
    const W = 340;
    const H = 150;
    const x0 = 34;
    const x1 = W - 8;
    const X = (r: number) => x0 + ((x1 - x0) * r) / L;
    const path = (ys: number[], y0: number, scale: number) =>
      ys.map((y, i) => `${i ? 'L' : 'M'}${X(rs[i]).toFixed(1)} ${(y0 - y * scale).toFixed(1)}`).join('');
    const rMax = Math.max(...R.map(Math.abs)) || 1;
    const pMax = Math.max(...P) || 1;
    const nodesSvg = rNodes.map((r) => `<line class="kn-node" x1="${X(r)}" x2="${X(r)}" y1="8" y2="${2 * H - 22}"/><text class="kn-nl" x="${X(r) + 3}" y="16">${r.toFixed(2)}</text>`).join('');
    side.innerHTML = `<svg viewBox="0 0 ${W} ${2 * H}" role="img" aria-label="${t('orbChartAria')}">
      <text class="kn-ax" x="${x0}" y="12">R(r)</text>
      <line class="kn-zero" x1="${x0}" x2="${x1}" y1="${H / 2}" y2="${H / 2}"/>
      <path class="kn-r" d="${path(R, H / 2, (H / 2 - 16) / rMax)}"/>
      <text class="kn-ax" x="${x0}" y="${H + 12}">r²R²(r)</text>
      <line class="kn-zero" x1="${x0}" x2="${x1}" y1="${2 * H - 22}" y2="${2 * H - 22}"/>
      <path class="kn-p" d="${path(P, 2 * H - 22, (H - 44) / pMax)}"/>
      ${nodesSvg}
      <text class="kn-ax" x="${x1}" y="${2 * H - 6}" text-anchor="end">r / a₀ (0–${L.toFixed(1)})</text>
    </svg>`;
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    rNodes = radialNodes(v.n, v.l, v.Z);
    aNodes = angularNodes(v.l, v.m);
    chart();
    const id = ++reqId;
    const r = await compute({ id, n: v.n, l: v.l, m: v.m, Z: v.Z, isoFrac: v.iso, res });
    if (id !== reqId) return; // a newer request superseded this one
    last = r;
    const k = VIEW / r.L;
    setGeom(plus, r.plus, k);
    setGeom(minus, r.minus, k);
    buildNodes(r.L);
    needs = true;
  };

  const conclusion = () => {
    const lab = orbitalLabel(v.n, v.l, v.m);
    const rMean = (3 * v.n * v.n - v.l * (v.l + 1)) / (2 * v.Z);
    const parts = [t('orbSummary', { label: lab, nr: v.n - v.l - 1, na: v.l })];
    if (rNodes.length) parts.push(t('orbRadialAt', { r: rNodes.map((x) => x.toFixed(2)).join(', ') }));
    const ang: string[] = aNodes.theta.map((th) =>
      Math.abs(th - Math.PI / 2) < 1e-6 ? t('orbPlaneXY') : t('orbCone', { deg: ((th * 180) / Math.PI).toFixed(1) }),
    );
    for (const ph of aNodes.phi) ang.push(t('orbPlanePhi', { deg: ((ph * 180) / Math.PI).toFixed(0) }));
    if (ang.length) parts.push(t('orbAngular', { list: ang.join(t('listSep')) }));
    parts.push(t('orbMean', { r: rMean.toFixed(2) }));
    if (last) parts.push(t('orbIsoValue', { p: Math.round(v.iso * 100) }));
    parts.push(t('orbPhase'));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    canvas: () => {
      renderer.render(scene, camera);
      return cv;
    },
    debug: () => ({
      plusTris: (last?.plus.positions.length ?? 0) / 9,
      minusTris: (last?.minus.positions.length ?? 0) / 9,
      iso: last?.iso,
      L: last?.L,
      ms: last?.ms,
      radialNodes: rNodes.length,
      angularNodes: aNodes.theta.length + aNodes.phi.length,
      nodeMeshes: nodes.children.length,
      label: orbitalLabel(v.n, v.l, v.m),
    }),
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      worker?.terminate();
      worker = null;
      pending.clear();
      clearNodes();
      plus.geometry.dispose();
      minus.geometry.dispose();
      axes.dispose();
      matA.dispose();
      matB.dispose();
      matNode.dispose();
      renderer.dispose();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
