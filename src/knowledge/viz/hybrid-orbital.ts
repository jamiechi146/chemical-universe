// Visualization type "hybrid-orbital": sp³ / sp² / sp hybrid orbitals of carbon as linear combinations of
// hydrogen-like 2s and 2p functions (Slater effective charge Z = 3.25).
//   3D: isosurfaces ψ = ±iso of one hybrid or of the whole set (Web Worker, marching cubes; phase colours as
//       everywhere on the site), the hybrid directions, and optionally the unhybridized p orbitals.
//   Side panel: coefficients, s character and the angle between hybrids (computed and from Coulson).
// Everything is computed from src/knowledge/hybrid.ts and src/knowledge/hydrogen.ts; nothing is drawn by hand.
import * as THREE from 'three';
import { Orbit } from '../../engine/viewer3d.ts';
import { extent } from '../hydrogen.ts';
import { HYBRID_SETS, Z_CARBON, angleBetween, checkHybridData, coulsonAngle, direction, sCharacter, terms, type HybridData, type HybridKind } from '../hybrid.ts';
import { computeOrbital, type OrbitalRequest, type OrbitalResult } from './orbital-mesh.ts';
import OrbitalWorker from './orbital.worker.ts?worker&inline';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const PHASE_A = 0x2f6fde;
const PHASE_B = 0xe0812a;
const VIEW = 5;

const int = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : d);
const f2 = (x: number) => (Math.abs(x) < 5e-3 ? '0' : x.toFixed(2));

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as HybridData;
  const problems = checkHybridData(data);
  if (problems.length) throw new Error(problems.join('; '));

  /* ---------- scene ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf7f9fb, 1);
  host.appendChild(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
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
  world.rotation.x = -Math.PI / 2; // chemistry convention: z up
  scene.add(world);
  const axes = new THREE.AxesHelper(VIEW * 0.95);
  world.add(axes);
  let needs = true;
  const orbit = new Orbit(camera, cv, () => (needs = true));
  orbit.setHome({ target: [0, 0, 0], dir: [0.55, 0.5, 0.67], dist: 19 });
  orbit.reset();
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

  const matA = new THREE.MeshPhongMaterial({ color: PHASE_A, shininess: 60, side: THREE.DoubleSide });
  const matB = new THREE.MeshPhongMaterial({ color: PHASE_B, shininess: 60, side: THREE.DoubleSide });
  const matAt = new THREE.MeshPhongMaterial({ color: PHASE_A, shininess: 40, side: THREE.DoubleSide, transparent: true, opacity: 0.32, depthWrite: false });
  const matBt = new THREE.MeshPhongMaterial({ color: PHASE_B, shininess: 40, side: THREE.DoubleSide, transparent: true, opacity: 0.32, depthWrite: false });
  const lineMat = new THREE.LineDashedMaterial({ color: 0x17202a, dashSize: 0.25, gapSize: 0.15 });
  const shapes = new THREE.Group();
  world.add(shapes);

  /* ---------- worker ---------- */
  let worker: Worker | null = null;
  try {
    worker = new OrbitalWorker();
  } catch {
    worker = null;
  }
  const res = (navigator.hardwareConcurrency ?? 4) <= 2 ? 44 : 60;
  let reqId = 0;
  const pending = new Map<number, (r: OrbitalResult) => void>();
  if (worker) worker.onmessage = (e: MessageEvent<OrbitalResult>) => pending.get(e.data.id)?.(e.data);
  const compute = (req: OrbitalRequest): Promise<OrbitalResult> =>
    new Promise((resolve) => {
      if (!worker) {
        resolve(computeOrbital({ ...req, res: Math.min(req.res, 40) }));
        return;
      }
      pending.set(req.id, (r) => {
        pending.delete(req.id);
        resolve(r);
      });
      worker.postMessage(req);
    });
  const L = extent(2, Z_CARBON) * 0.85;
  const cache = new Map<string, OrbitalResult>();
  const surfaceOf = async (coef: number[], iso: number) => {
    const k = `${coef.map((c) => c.toFixed(6)).join(',')}|${iso}`;
    const hit = cache.get(k);
    if (hit) return hit;
    const r = await compute({ id: ++reqId, n: 2, l: 0, m: 0, Z: Z_CARBON, isoFrac: iso, res, terms: terms(coef), L });
    cache.set(k, r);
    return r;
  };

  /* ---------- state ---------- */
  let v = { hyb: data.kinds[0] as HybridKind, which: 0, p: true, iso: 0.25 };
  let version = 0;

  const constrain = (p: ParamValues): ParamValues => {
    const hyb = (data.kinds.includes(p.hyb as HybridKind) ? p.hyb : data.kinds[0]) as HybridKind;
    const k = HYBRID_SETS[hyb].hybrids.length;
    return {
      hyb,
      which: Math.min(k, Math.max(0, int(p.which, 0))),
      p: p.p !== false,
      iso: Math.min(0.6, Math.max(0.05, typeof p.iso === 'number' ? p.iso : 0.25)),
    };
  };

  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    return [
      { id: 'hyb', label: t('hyKind'), type: 'select', options: data.kinds.map((k) => ({ value: k, label: t(`hy_${k}` as 'hy_sp3') })) },
      { id: 'which', label: t('hyWhich'), type: 'int', min: 0, max: HYBRID_SETS[c.hyb as HybridKind].hybrids.length, step: 1 },
      { id: 'p', label: t('hyLeftover'), type: 'toggle' },
      { id: 'iso', label: t('orbIso'), type: 'range', min: 0.05, max: 0.6, step: 0.01 },
    ];
  };

  const clear = () => {
    for (const o of [...shapes.children]) {
      shapes.remove(o);
      if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose();
    }
  };
  const mesh = (s: { positions: Float32Array; normals: Float32Array }, mat: THREE.Material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(s.positions, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(s.normals, 3));
    const m = new THREE.Mesh(g, mat);
    m.scale.setScalar(VIEW / L);
    return m;
  };

  let tris = 0;
  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const my = ++version;
    const set0 = HYBRID_SETS[v.hyb];
    const shown = v.which === 0 ? set0.hybrids : [set0.hybrids[v.which - 1]];
    const main = await Promise.all(shown.map((h) => surfaceOf(h, v.iso)));
    const extra = v.p ? await Promise.all(set0.leftover.map((h) => surfaceOf(h, v.iso))) : [];
    if (my !== version) return;
    clear();
    tris = 0;
    for (const r of main) {
      shapes.add(mesh(r.plus, matA), mesh(r.minus, matB));
      tris += (r.plus.positions.length + r.minus.positions.length) / 9;
    }
    for (const r of extra) shapes.add(mesh(r.plus, matAt), mesh(r.minus, matBt));
    // hybrid directions
    for (const h of set0.hybrids) {
      const d = direction(h);
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(d[0], d[1], d[2]).multiplyScalar(VIEW * 0.92)]);
      const line = new THREE.Line(g, lineMat);
      line.computeLineDistances();
      shapes.add(line);
    }
    sideTable();
    cv.setAttribute('aria-label', t('hyAria', { kind: t(`hy_${v.hyb}` as 'hy_sp3') }));
    needs = true;
  };

  const sideTable = () => {
    const s0 = HYBRID_SETS[v.hyb];
    const rows = s0.hybrids
      .map((h, i) => `<tr${v.which === i + 1 ? ' class="cur"' : ''}><td>h${i + 1}</td><td>${f2(h[0])}</td><td>${f2(h[1])}</td><td>${f2(h[2])}</td><td>${f2(h[3])}</td><td>${Math.round(sCharacter(h) * 100)}%</td></tr>`)
      .concat(s0.leftover.map((h, i) => `<tr><td>${esc(s0.leftoverLabels[i])}</td><td>0</td><td>${f2(h[1])}</td><td>${f2(h[2])}</td><td>${f2(h[3])}</td><td>0%</td></tr>`))
      .join('');
    side.innerHTML = `<table class="ktab"><thead><tr><th></th><th>s</th><th>p<sub>x</sub></th><th>p<sub>y</sub></th><th>p<sub>z</sub></th><th>${esc(t('hySChar'))}</th></tr></thead><tbody>${rows}</tbody></table><p class="kfig">${esc(
      t('hyAngle', { a: angleBetween(s0.hybrids[0], s0.hybrids[1]).toFixed(2), c: coulsonAngle(s0.lambda2).toFixed(2) }),
    )}</p>`;
  };

  const conclusion = () => {
    const s0 = HYBRID_SETS[v.hyb];
    const parts = [
      t('hySummary', {
        kind: t(`hy_${v.hyb}` as 'hy_sp3'),
        k: s0.hybrids.length,
        s: Math.round(sCharacter(s0.hybrids[0]) * 1000) / 10,
        a: coulsonAngle(s0.lambda2).toFixed(1),
      }),
    ];
    parts.push(s0.leftover.length ? t('hyLeft', { list: s0.leftoverLabels.join(t('listSep')), k: s0.leftover.length }) : t('hyNoLeft'));
    parts.push(t('hyShape'));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    legend: () =>
      `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${t('hyLegendLines')}</div><div>${t('knAxes')}</div>`,
    canvas: () => {
      renderer.render(scene, camera);
      return cv;
    },
    debug: () => {
      const s0 = HYBRID_SETS[v.hyb];
      return {
        kind: v.hyb,
        hybrids: s0.hybrids.length,
        leftover: s0.leftover.length,
        angle: angleBetween(s0.hybrids[0], s0.hybrids[1]),
        coulson: coulsonAngle(s0.lambda2),
        tris,
        meshes: shapes.children.filter((o) => o instanceof THREE.Mesh).length,
      };
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      worker?.terminate();
      worker = null;
      pending.clear();
      cache.clear();
      clear();
      axes.dispose();
      for (const m of [matA, matB, matAt, matBt, lineMat]) m.dispose();
      renderer.dispose();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
