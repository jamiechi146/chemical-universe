// Visualization type "mo-diagram": two fragment orbitals combine into a bonding and an antibonding orbital.
//   mode "two-centre" (3D): orbitals on two atoms (1s–1s, 2p–2p σ or π, sp³–sp³ σ); isosurfaces of the atomic
//     orbitals or of their in-phase / out-of-phase combination (Web Worker, marching cubes); side panel: the
//     overlap integral S (numerical), S as a function of distance, and the qualitative energy diagram
//     E± = (α ± β)/(1 ± S), β = K·S·α.
//   mode "hyperconjugation" (2D): Newman projection along C⁺–CH₃ with the empty (or half-filled) p orbital and
//     the C–H bonds of the methyl group; energy diagram of the σ(C–H) → p interaction (β_i = β₀ cos θ_i).
// Every number comes from src/knowledge/mo.ts; energies are qualitative (illustrative units).
import * as THREE from 'three';
import { Orbit } from '../../engine/viewer3d.ts';
import { checkMoData, fmo, fragment, hyperconjugation, methylAngles, overlap, stereoelectronic, whEnergies, HC, type MoData, type OverlapKind, type StereoPreset } from '../mo.ts';
import { computeOrbital, type OrbitalRequest, type OrbitalResult } from './orbital-mesh.ts';
import { mainGroupView } from './mo-main.ts';
import { moleculeView } from './mo-molecule.ts';
import { fragmentView } from './mo-fragment.ts';
import { pmoView } from './mo-pmo.ts';
import { acidityView } from './mo-acidity.ts';
import { isolobalView } from './mo-isolobal.ts';
import type { PmoData } from '../pmo.ts';
import type { AcidityData } from '../acidity.ts';
import type { IsolobalData } from '../isolobal.ts';
import OrbitalWorker from './orbital.worker.ts?worker&inline';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const BOHR = 0.529177; // Å
const PH_A = '#2f6fde';
const PH_B = '#e0812a';
const INK = '#17202a';
const MUTED = '#5a6673';
const ACCENT = '#155e7a';
const RED = '#c8372d';

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const f3 = (x: number) => x.toFixed(3);

/** small SVG energy diagram: two fragment levels and the two combinations, with electrons */
function levelSvg(o: { left: number; right: number; lower: number; upper: number; eLower: number; eUpper: number; lo: number; hi: number; labels: [string, string, string, string] }): string {
  const W = 320;
  const H = 190;
  const Y = (e: number) => 20 + ((o.hi - e) / (o.hi - o.lo)) * (H - 50);
  const lv = (x: number, e: number, w = 54) => `<line x1="${x - w / 2}" x2="${x + w / 2}" y1="${Y(e)}" y2="${Y(e)}" stroke="${INK}" stroke-width="2.2"/>`;
  const arrows = (x: number, e: number, k: number) => {
    const y = Y(e);
    const one = (ax: number, up: boolean) =>
      `<path d="M${ax} ${y + (up ? 8 : -8)}V${y + (up ? -9 : 9)}" stroke="${RED}" stroke-width="1.6"/><path d="M${ax} ${y + (up ? -11 : 11)}l-3.5 ${up ? 6 : -6}h7z" fill="${RED}"/>`;
    return (k >= 1 ? one(x - (k === 2 ? 5 : 0), true) : '') + (k === 2 ? one(x + 5, false) : '');
  };
  const dash = (x1: number, e1: number, x2: number, e2: number) => `<line x1="${x1}" x2="${x2}" y1="${Y(e1)}" y2="${Y(e2)}" stroke="${MUTED}" stroke-dasharray="3 3"/>`;
  const L = 60;
  const M = 160;
  const R = 260;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('moDiagramAria'))}">
    ${dash(L + 27, o.left, M - 27, o.lower)}${dash(L + 27, o.left, M - 27, o.upper)}${dash(R - 27, o.right, M + 27, o.lower)}${dash(R - 27, o.right, M + 27, o.upper)}
    ${lv(L, o.left)}${lv(R, o.right)}${lv(M, o.lower)}${lv(M, o.upper)}
    ${arrows(M, o.lower, o.eLower)}${arrows(M, o.upper, o.eUpper)}
    <text x="${L}" y="${H - 8}" text-anchor="middle" class="kn-ax">${esc(o.labels[0])}</text>
    <text x="${R}" y="${H - 8}" text-anchor="middle" class="kn-ax">${esc(o.labels[1])}</text>
    <text x="${M + 34}" y="${Y(o.lower) + 4}" class="kn-ax">${esc(o.labels[2])}</text>
    <text x="${M + 34}" y="${Y(o.upper) + 4}" class="kn-ax">${esc(o.labels[3])}</text>
    <text x="8" y="14" class="kn-ax">E（${esc(t('knQualitativeShort'))}）</text>
  </svg>`;
}

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const own = item.data as PmoData | AcidityData | IsolobalData | { mode: '' };
  if (own.mode === 'pmo') return pmoView(host, side, own);
  if (own.mode === 'acidity') return acidityView(host, side, own);
  if (own.mode === 'isolobal') return isolobalView(host, side, own);
  const data = item.data as MoData;
  const problems = checkMoData(data);
  if (problems.length) throw new Error(problems.join('; '));
  if (data.mode === 'stereo') return stereoView(host, side, data.presets);
  if (data.mode === 'molecule') return moleculeView(host, side, data);
  if (data.mode === 'main-group') return mainGroupView(host, side, data);
  if (data.mode === 'fragments') return fragmentView(host, side, data);
  return data.mode === 'two-centre' ? twoCentre(host, side, data.kinds) : data.mode === 'fmo' ? fmoView(host, side) : hyperconj(host, side);
}

/* =========================== two-centre (3D) =========================== */

function twoCentre(host: HTMLElement, side: HTMLElement, kinds: OverlapKind[]): VizInstance {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0xf7f9fb, 1);
  host.appendChild(renderer.domElement);
  const cv = renderer.domElement;
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(6, 8, 10);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(-8, -4, -6);
  scene.add(fill);
  const world = new THREE.Group();
  world.rotation.x = -Math.PI / 2; // z up
  scene.add(world);
  let needs = true;
  const orbit = new Orbit(camera, cv, () => (needs = true));
  orbit.setHome({ target: [0, 0, 0], dir: [0.25, 0.55, 0.8], dist: 15 });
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

  const matA = new THREE.MeshPhongMaterial({ color: 0x2f6fde, shininess: 60, side: THREE.DoubleSide });
  const matB = new THREE.MeshPhongMaterial({ color: 0xe0812a, shininess: 60, side: THREE.DoubleSide });
  const atomMat = new THREE.MeshPhongMaterial({ color: 0x4b4f55 });
  const hMat = new THREE.MeshPhongMaterial({ color: 0xd9dde2 });
  const axisMat = new THREE.LineBasicMaterial({ color: 0x8d97a2 });
  const sphere = new THREE.SphereGeometry(1, 20, 14);
  const shapes = new THREE.Group();
  world.add(shapes);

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

  let v = { kind: kinds[0], d: 1.34, mo: 'bonding', iso: 0.2 };
  let S = 0;
  let version = 0;
  let tris = 0;
  const curves = new Map<OverlapKind, { d: number; s: number }[]>();
  const curve = (k: OverlapKind) => {
    if (!curves.has(k)) {
      const f = fragment(k);
      curves.set(k, Array.from({ length: 26 }, (_, i) => 0.5 + i * 0.1).map((dA) => ({ d: dA, s: overlap(f, dA / BOHR, 100, 50) })));
    }
    return curves.get(k)!;
  };

  const constrain = (p: ParamValues): ParamValues => ({
    kind: kinds.includes(p.kind as OverlapKind) ? p.kind : kinds[0],
    d: Math.min(3, Math.max(0.5, num(p.d, 1.34))),
    mo: ['bonding', 'antibonding', 'aos'].includes(p.mo as string) ? p.mo : 'bonding',
    iso: Math.min(0.6, Math.max(0.05, num(p.iso, 0.2))),
  });
  const params = (): ParamSpec[] => [
    { id: 'kind', label: t('moKind'), type: 'select', options: kinds.map((k) => ({ value: k, label: t(`mo_${k.replace('-', '_')}` as 'mo_ss') })) },
    { id: 'd', label: t('moDist'), type: 'range', min: 0.5, max: 3, step: 0.02 },
    { id: 'mo', label: t('moShow'), type: 'select', options: ['bonding', 'antibonding', 'aos'].map((x) => ({ value: x, label: t(`moShow_${x}` as 'moShow_aos') })) },
    { id: 'iso', label: t('orbIso'), type: 'range', min: 0.05, max: 0.6, step: 0.01 },
  ];

  const clear = () => {
    for (const o of [...shapes.children]) {
      shapes.remove(o);
      if ((o instanceof THREE.Mesh && o.geometry !== sphere) || o instanceof THREE.Line) o.geometry.dispose();
    }
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const my = ++version;
    const f = fragment(v.kind);
    const d = v.d / BOHR;
    S = overlap(f, d);
    const at = (x: number) => [x, 0, 0] as [number, number, number];
    const A = f.termsA.map((tm) => ({ ...tm, at: at(-d / 2) }));
    const B = f.termsB.map((tm) => ({ ...tm, at: at(d / 2) }));
    const L = d / 2 + (f.Z === 1 ? 5 : 3.4);
    const req = (terms: OrbitalRequest['terms']) => compute({ id: ++reqId, n: 1, l: 0, m: 0, Z: f.Z, isoFrac: v.iso, res, terms, L });
    const sign = v.mo === 'antibonding' ? -1 : 1;
    const results =
      v.mo === 'aos' ? await Promise.all([req(A), req(B)]) : [await req([...A, ...B.map((tm) => ({ ...tm, c: sign * tm.c }))])];
    if (my !== version) return;
    clear();
    tris = 0;
    const k = 5 / L;
    for (const r of results) {
      for (const [s, m] of [[r.plus, matA], [r.minus, matB]] as const) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(s.positions, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(s.normals, 3));
        const mesh = new THREE.Mesh(g, m);
        mesh.scale.setScalar(k);
        shapes.add(mesh);
        tris += s.positions.length / 9;
      }
    }
    for (const x of [-d / 2, d / 2]) {
      const a = new THREE.Mesh(sphere, f.Z === 1 ? hMat : atomMat);
      a.scale.setScalar(0.16);
      a.position.set(x * k, 0, 0);
      shapes.add(a);
    }
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-5.5, 0, 0), new THREE.Vector3(5.5, 0, 0)]);
    shapes.add(new THREE.Line(g, axisMat));
    sideHtml();
    cv.setAttribute('aria-label', t('moAria', { kind: t(`mo_${v.kind.replace('-', '_')}` as 'mo_ss'), d: v.d.toFixed(2) }));
    needs = true;
  };

  const sideHtml = () => {
    const e = whEnergies(S);
    const svg = levelSvg({
      left: -1, right: -1, lower: e.bonding, upper: e.antibonding, eLower: 2, eUpper: 0,
      lo: -1.45, hi: Math.max(-0.2, e.antibonding + 0.1),
      labels: ['φ_A', 'φ_B', t('moBonding'), t('moAntibonding')],
    });
    // S(d) curve of the current kind (and π for comparison when σ is shown)
    const W = 320;
    const Hc = 150;
    const X = (dA: number) => 34 + ((dA - 0.5) / 2.5) * (W - 44);
    const Yc = (s: number) => Hc - 22 - Math.max(-0.2, s) * (Hc - 40);
    const path = (pts: { d: number; s: number }[]) => pts.map((q, i) => `${i ? 'L' : 'M'}${X(q.d).toFixed(1)} ${Yc(q.s).toFixed(1)}`).join('');
    const cmp: OverlapKind = v.kind === 'pp-pi' ? 'sp3-sigma' : 'pp-pi';
    const show = kinds.includes(cmp) ? [v.kind, cmp] : [v.kind];
    const lines = show.map((k, i) => `<path d="${path(curve(k))}" fill="none" stroke="${i ? MUTED : ACCENT}" stroke-width="${i ? 1.3 : 2}"${i ? ' stroke-dasharray="4 3"' : ''}/>`).join('');
    const legend = show.map((k, i) => `<tspan fill="${i ? MUTED : ACCENT}">${esc(t(`mo_${k.replace('-', '_')}` as 'mo_ss'))}</tspan>`).join('　');
    const chart = `<svg viewBox="0 0 ${W} ${Hc}" role="img" aria-label="${esc(t('moCurveAria'))}">
      <line x1="34" x2="${W - 10}" y1="${Yc(0)}" y2="${Yc(0)}" class="kn-zero"/>
      ${lines}
      <line x1="${X(v.d)}" x2="${X(v.d)}" y1="10" y2="${Hc - 22}" class="kn-node"/>
      <circle cx="${X(v.d)}" cy="${Yc(S)}" r="3.5" fill="${ACCENT}"/>
      <text x="34" y="12" class="kn-ax">S</text>
      <text x="${W - 10}" y="${Hc - 6}" text-anchor="end" class="kn-ax">d / Å（0.5–3.0）</text>
      <text x="40" y="${Hc - 6}" class="kn-ax">${legend}</text>
    </svg>`;
    side.innerHTML = `${svg}<p class="kfig">${esc(t('moSLine', { s: f3(S), b: f3(-1 - e.bonding), a: f3(e.antibonding + 1) }))}</p>${chart}`;
  };

  const conclusion = () => {
    const e = whEnergies(S);
    const parts = [t('moSummary', { kind: t(`mo_${v.kind.replace('-', '_')}` as 'mo_ss'), d: v.d.toFixed(2), s: f3(S) })];
    parts.push(t('moAsym', { b: f3(-1 - e.bonding), a: f3(e.antibonding + 1) }));
    if (v.kind === 'pp-sigma' || v.kind === 'pp-pi') {
      const other = overlap(fragment(v.kind === 'pp-sigma' ? 'pp-pi' : 'pp-sigma'), v.d / BOHR);
      const [sg, pi] = v.kind === 'pp-sigma' ? [S, other] : [other, S];
      parts.push(t(sg > pi ? 'moSigmaMore' : 'moPiMore', { sg: f3(sg), pi: f3(pi) }));
    }
    parts.push(t(v.mo === 'antibonding' ? 'moNodeAnti' : v.mo === 'bonding' ? 'moNodeBond' : 'moAos'));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    legend: () =>
      `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${t('moLegendAxis')}</div>`,
    canvas: () => {
      renderer.render(scene, camera);
      return cv;
    },
    debug: () => ({ kind: v.kind, d: v.d, S, tris, ...whEnergies(S) }),
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      worker?.terminate();
      worker = null;
      pending.clear();
      clear();
      sphere.dispose();
      for (const m of [matA, matB, atomMat, hMat, axisMat]) m.dispose();
      renderer.dispose();
      cv.remove();
      side.innerHTML = '';
    },
  };
}

/* =========================== hyperconjugation (2D) =========================== */

function hyperconj(host: HTMLElement, side: HTMLElement): VizInstance {
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;

  let v = { groups: 1, theta: 0, single: false, species: 'cation' };
  const deg = (x: number) => (x * Math.PI) / 180;

  const constrain = (p: ParamValues): ParamValues => {
    const single = p.single === true;
    return {
      groups: single ? 1 : Math.min(3, Math.max(0, Math.round(num(p.groups, 1)))),
      theta: Math.min(120, Math.max(0, num(p.theta, 0))),
      single,
      species: p.species === 'radical' ? 'radical' : 'cation',
    };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const c = constrain(p);
    const out: ParamSpec[] = [{ id: 'species', label: t('hcSpecies'), type: 'select', options: ['cation', 'radical'].map((x) => ({ value: x, label: t(`hc_${x}` as 'hc_cation') })) }];
    if (!c.single) out.push({ id: 'groups', label: t('hcGroups'), type: 'int', min: 0, max: 3, step: 1 });
    out.push({ id: 'theta', label: t('hcTheta'), type: 'range', min: 0, max: 120, step: 1 });
    out.push({ id: 'single', label: t('hcSingle'), type: 'toggle' });
    return out;
  };

  /** dihedral angles of the C–H bonds that interact */
  const angles = () => {
    if (v.groups === 0) return [];
    const one = methylAngles(deg(v.theta));
    if (v.single) return [one[0]];
    // every methyl group contributes Σcos² = 3/2 whatever its rotation; the drawn one is rotated by θ
    return Array.from({ length: v.groups }, (_, g) => (g === 0 ? one : methylAngles(0))).flat();
  };
  const e = () => hyperconjugation(angles(), v.species === 'radical' ? 1 : 0);
  /** stabilization for 0–3 methyl groups (rotation-independent) */
  const series = () => [0, 1, 2, 3].map((g) => hyperconjugation(Array.from({ length: g }, () => methylAngles(0)).flat(), v.species === 'radical' ? 1 : 0).stabilization);

  const draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(320, host.clientWidth || 640);
    const H = Math.max(320, host.clientHeight || 480);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    cv.style.width = '100%';
    cv.style.height = '100%';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const top = 80;
    const bottom = H - 80;
    const cx = W * (W < 560 ? 0.5 : 0.36);
    const cy = (top + bottom) / 2;
    const R = Math.max(50, Math.min(W * 0.17, (bottom - top) * 0.36));
    // back carbon (circle) with the C–H bonds of the methyl group
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.45, 0, 2 * Math.PI);
    ctx.stroke();
    // p orbital on the front carbon, axis vertical: upper lobe blue, lower lobe orange (qualitative shape)
    const lobe = (dir: number, color: string) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = v.species === 'radical' ? 0.55 : 0.32;
      ctx.beginPath();
      ctx.ellipse(cx, cy + dir * R * 0.62, R * 0.26, R * 0.6, 0, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    lobe(-1, PH_A);
    lobe(1, PH_B);
    if (v.groups > 0) {
      const th = methylAngles(deg(v.theta));
      th.forEach((a, i) => {
        if (v.single && i > 0) return;
        const c2 = Math.cos(a) ** 2;
        // a dihedral θ from the p axis: bond direction at angle θ from "up" (the upper p lobe)
        const x1 = cx + R * 0.45 * Math.sin(a);
        const y1 = cy - R * 0.45 * Math.cos(a);
        const x2 = cx + R * 1.15 * Math.sin(a);
        const y2 = cy - R * 1.15 * Math.cos(a);
        ctx.strokeStyle = c2 > 0.5 ? RED : INK;
        ctx.lineWidth = 2 + 3 * c2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.fillText('H', cx + R * 1.3 * Math.sin(a), cy - R * 1.3 * Math.cos(a));
        ctx.fillStyle = MUTED;
        ctx.font = '12px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(`cos²θ = ${c2.toFixed(2)}`, cx + R * 1.62 * Math.sin(a), cy - R * 1.62 * Math.cos(a));
        ctx.font = '13px "Segoe UI", system-ui, sans-serif';
      });
    }
    // front carbon C+
    ctx.fillStyle = '#4b4f55';
    ctx.beginPath();
    ctx.arc(cx, cy, 9, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(v.species === 'radical' ? '·' : '+', cx, cy);
    ctx.fillStyle = INK;
    ctx.fillText(v.groups === 0 ? t('hcNoGroups') : t('hcNewman'), cx, bottom + 30);

    // stabilization bars for 0–3 methyl groups
    if (W >= 560) {
      const s = series();
      const bx = W * 0.72;
      const bw = Math.min(46, W * 0.05);
      const maxS = Math.max(...s, 1e-9);
      const bh = (bottom - top) * 0.7;
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      s.forEach((val, g) => {
        const x = bx + (g - 1.5) * (bw + 12);
        const h = (val / maxS) * bh;
        ctx.fillStyle = g === v.groups && !v.single ? ACCENT : '#c9d4de';
        ctx.fillRect(x - bw / 2, bottom - h, bw, h);
        ctx.fillStyle = INK;
        ctx.fillText(t(`hcName${g}` as 'hcName0'), x, bottom + 14);
      });
      ctx.fillText(t('hcBars'), bx, top - 10);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const sideHtml = () => {
    const r = e();
    const k = v.species === 'radical' ? 1 : 0;
    side.innerHTML =
      levelSvg({
        left: -HC.delta, right: 0, lower: r.lower, upper: r.upper, eLower: 2, eUpper: k,
        lo: Math.min(-HC.delta, r.lower) - 0.15, hi: Math.max(0, r.upper) + 0.2,
        labels: ['σ(C–H)', 'p', t('moBonding'), t('moAntibonding')],
      }) + `<p class="kfig">${esc(t('hcLine', { s: r.stabilization.toFixed(3), b: r.beta2.toFixed(3), so: r.secondOrder.toFixed(3) }))}</p>`;
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    draw();
    sideHtml();
    cv.setAttribute('aria-label', t('hcAria', { g: v.groups }));
  };

  const conclusion = () => {
    const r = e();
    const parts = [t('hcSummary', { name: t(`hcName${v.groups}` as 'hcName0'), sp: t(`hc_${v.species}` as 'hc_cation'), s: r.stabilization.toFixed(3) })];
    if (v.single) parts.push(t('hcSingleLine', { th: v.theta.toFixed(0), c: Math.cos(deg(v.theta)) ** 2 < 5e-4 ? '0' : (Math.cos(deg(v.theta)) ** 2).toFixed(2) }));
    else if (v.groups > 0) parts.push(t('hcRotation'));
    parts.push(t(v.species === 'radical' ? 'hcRadical' : 'hcCation'));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () =>
      `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${t('hcLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const r = e();
      return { groups: v.groups, theta: v.theta, single: v.single, species: v.species, stabilization: r.stabilization, beta2: r.beta2, series: series() };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}

/* =========================== frontier orbitals (2D) =========================== */

function fmoView(host: HTMLElement, side: HTMLElement): VizInstance {
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { electrons: '2', gap: 1, s: 0.15 };

  const constrain = (p: ParamValues): ParamValues => ({
    electrons: p.electrons === '4' ? '4' : '2',
    gap: Math.min(3, Math.max(0.1, num(p.gap, 1))),
    s: Math.min(0.3, Math.max(0, num(p.s, 0.15))),
  });
  const params = (): ParamSpec[] => [
    { id: 'electrons', label: t('fmCase'), type: 'select', options: [{ value: '2', label: t('fmCase2') }, { value: '4', label: t('fmCase4') }] },
    { id: 'gap', label: t('fmGap'), type: 'range', min: 0.1, max: 3, step: 0.05 },
    { id: 's', label: t('fmS'), type: 'range', min: 0, max: 0.3, step: 0.01 },
  ];
  const r = () => fmo(v.gap, v.s, v.electrons === '4' ? 4 : 2);

  const draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(320, host.clientWidth || 640);
    const H = Math.max(320, host.clientHeight || 480);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    cv.style.width = '100%';
    cv.style.height = '100%';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const res = r();
    const four = v.electrons === '4';
    const top = 90;
    const bottom = H - 90;
    const narrow = W < 620;
    const dW = narrow ? W : W * 0.5;
    // energy diagram: fixed scale from −2.6 to +0.6 so that moving the gap moves the levels visibly
    const Y = (e: number) => top + ((0.6 - e) / 3.2) * (narrow ? (bottom - top) * 0.55 : bottom - top);
    const xL = dW * 0.2;
    const xM = dW * 0.5;
    const xR = dW * 0.8;
    const bar = Math.min(70, dW * 0.16);
    const level = (x: number, e: number, k: number, hi = false) => {
      ctx.strokeStyle = hi ? ACCENT : INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x - bar / 2, Y(e));
      ctx.lineTo(x + bar / 2, Y(e));
      ctx.stroke();
      const arrow = (ax: number, up: boolean) => {
        const y = Y(e);
        ctx.strokeStyle = RED;
        ctx.fillStyle = RED;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(ax, y + (up ? 8 : -8));
        ctx.lineTo(ax, y + (up ? -10 : 10));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ax, y + (up ? -12 : 12));
        ctx.lineTo(ax - 3.5, y + (up ? -6 : 6));
        ctx.lineTo(ax + 3.5, y + (up ? -6 : 6));
        ctx.closePath();
        ctx.fill();
      };
      if (k >= 1) arrow(x - (k === 2 ? 5 : 0), true);
      if (k === 2) arrow(x + 5, false);
    };
    const dash = (x1: number, e1: number, x2: number, e2: number) => {
      ctx.strokeStyle = MUTED;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1, Y(e1));
      ctx.lineTo(x2, Y(e2));
      ctx.stroke();
      ctx.setLineDash([]);
    };
    dash(xL + bar / 2, res.donor, xM - bar / 2, res.lower);
    dash(xL + bar / 2, res.donor, xM - bar / 2, res.upper);
    dash(xR - bar / 2, res.acceptor, xM + bar / 2, res.lower);
    dash(xR - bar / 2, res.acceptor, xM + bar / 2, res.upper);
    level(xL, res.donor, 2);
    level(xR, res.acceptor, four ? 2 : 0);
    level(xM, res.lower, 2, true);
    level(xM, res.upper, four ? 2 : 0, true);
    ctx.fillStyle = INK;
    ctx.fillText(t('fmDonor'), xL, Y(res.donor) + 26);
    ctx.fillText(t(four ? 'fmFilled' : 'fmAcceptor'), xR, Y(res.acceptor) - 24);
    // gap bracket
    ctx.strokeStyle = MUTED;
    ctx.beginPath();
    ctx.moveTo(xR + bar / 2 + 10, Y(res.acceptor));
    ctx.lineTo(xR + bar / 2 + 10, Y(res.donor));
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'left';
    ctx.fillText('ΔE', xR + bar / 2 + 14, (Y(res.acceptor) + Y(res.donor)) / 2);

    // curve: change of energy against the gap (exact; second order for 2 electrons)
    if (!narrow) {
      const x0 = W * 0.58;
      const x1 = W - 30;
      const cTop = top + 10;
      const cBot = bottom - 10;
      const gaps = Array.from({ length: 120 }, (_, i) => 0.1 + (2.9 * i) / 119);
      const vals = gaps.map((g) => fmo(g, v.s, four ? 4 : 2));
      const exact = vals.map((q) => q.dE);
      const so = four ? [] : vals.map((q) => q.secondOrder);
      const yMax = four ? Math.max(0.05, ...exact) : 0;
      const yMin = four ? 0 : Math.min(-0.05, ...exact) * 1.15;
      const X = (g: number) => x0 + ((g - 0.1) / 2.9) * (x1 - x0);
      const Yc = (e: number) => cTop + ((yMax - Math.max(yMin, Math.min(yMax, e))) / (yMax - yMin || 1)) * (cBot - cTop);
      ctx.strokeStyle = '#d4dbe3';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0, Yc(0));
      ctx.lineTo(x1, Yc(0));
      ctx.moveTo(x0, cTop);
      ctx.lineTo(x0, cBot);
      ctx.stroke();
      const line = (ys: number[], color: string, dashed: boolean) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = dashed ? 1.3 : 2.2;
        ctx.setLineDash(dashed ? [5, 4] : []);
        ctx.beginPath();
        ys.forEach((y, i) => (i ? ctx.lineTo(X(gaps[i]), Yc(y)) : ctx.moveTo(X(gaps[i]), Yc(y))));
        ctx.stroke();
        ctx.setLineDash([]);
      };
      if (so.length) line(so, MUTED, true);
      line(exact, ACCENT, false);
      ctx.fillStyle = ACCENT;
      ctx.beginPath();
      ctx.arc(X(v.gap), Yc(res.dE), 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.fillText(t(four ? 'fmCurve4' : 'fmCurve2'), (x0 + x1) / 2, cTop - 18);
      ctx.fillStyle = MUTED;
      ctx.font = '12px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('ΔE', x1 - 10, Yc(0) + (four ? 14 : -14));
      if (so.length) ctx.fillText(t('fmSecondOrder'), (x0 + x1) / 2, cBot + 16);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    draw();
    const res = r();
    side.innerHTML = `<p class="kfig">${esc(t('fmLine', { d: f3(res.dE), so: Number.isFinite(res.secondOrder) ? f3(res.secondOrder) : '—' }))}</p>`;
    cv.setAttribute('aria-label', t('fmAria', { g: v.gap.toFixed(2), s: v.s.toFixed(2) }));
  };

  const conclusion = () => {
    const res = r();
    if (v.electrons === '4') return [t('fmSum4', { d: f3(res.dE) }), t('fm4Why')].join(' ');
    const parts = [t('fmSum2', { d: f3(-res.dE) })];
    parts.push(t('fmTrend'));
    if (Number.isFinite(res.secondOrder) && Math.abs(res.secondOrder - res.dE) > 0.1 * Math.abs(res.dE)) parts.push(t('fmSoFails'));
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    hint: () => '',
    legend: () => `<div>${t('fmLegend')}</div>`,
    canvas: () => cv,
    debug: () => {
      const res = r();
      return { electrons: v.electrons, gap: v.gap, s: v.s, dE: res.dE, secondOrder: Number.isFinite(res.secondOrder) ? res.secondOrder : 0 };
    },
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}

/* =========================== stereoelectronic effects (2D) =========================== */

function stereoView(host: HTMLElement, side: HTMLElement, presets: StereoPreset[]): VizInstance {
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { preset: presets[0].id, theta: 180 };
  const pr = () => presets.find((p) => p.id === v.preset) ?? presets[0];
  const constrain = (p: ParamValues): ParamValues => ({
    preset: presets.some((x) => x.id === p.preset) ? p.preset : presets[0].id,
    theta: Math.min(180, Math.max(0, num(p.theta, 180))),
  });
  const params = (): ParamSpec[] => [
    { id: 'preset', label: t('seCase'), type: 'select', options: presets.map((x) => ({ value: x.id, label: x.label })) },
    { id: 'theta', label: t('seTheta'), type: 'range', min: 0, max: 180, step: 5 },
  ];
  const r = () => stereoelectronic(v.theta, pr().delta);
  const draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(320, host.clientWidth || 640);
    const H = Math.max(320, host.clientHeight || 480);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    cv.style.width = '100%';
    cv.style.height = '100%';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = '13px "Segoe UI", system-ui, sans-serif';
    const narrow = W < 640;
    const top = 96;
    const bottom = H - 84;
    // Newman projection: donor on the front atom points up; the acceptor bond on the back atom at θ
    const cx = narrow ? W / 2 : W * 0.25;
    const cy = narrow ? top + (bottom - top) * 0.25 : (top + bottom) / 2;
    const R = Math.min(60, W * 0.06);
    const L = R * 2;
    const th = (v.theta * Math.PI) / 180;
    ctx.strokeStyle = MUTED;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.stroke();
    // acceptor σ*(C–X) on the back carbon, with its large back lobe (qualitative)
    const ax = Math.sin(th);
    const ay = -Math.cos(th);
    ctx.strokeStyle = MUTED;
    ctx.beginPath();
    ctx.moveTo(cx + ax * R, cy + ay * R);
    ctx.lineTo(cx + ax * L, cy + ay * L);
    ctx.stroke();
    ctx.fillStyle = MUTED;
    ctx.fillText(pr().acceptor, cx + ax * (L + 22), cy + ay * (L + 22));
    // donor on the front carbon (pointing up)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - L * 0.95);
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(pr().donor, cx, cy - L * 0.95 - 18);
    // highlight the alignment
    const res = r();
    ctx.strokeStyle = RED;
    ctx.globalAlpha = Math.min(1, res.overlap);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.55, -Math.PI / 2, -Math.PI / 2 + th, false);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK;
    ctx.fillText(`θ = ${v.theta.toFixed(0)}°`, cx, cy + L + 40);
    // stabilization against θ
    const x0 = narrow ? 60 : W * 0.5;
    const x1 = W - 30;
    const y0 = narrow ? top + (bottom - top) * 0.6 : top + 20;
    const y1 = bottom;
    const vals = Array.from({ length: 181 }, (_, d) => stereoelectronic(d, pr().delta).stabilization);
    const vmax = Math.max(...vals) * 1.15;
    const X = (d: number) => x0 + (d / 180) * (x1 - x0);
    const Y = (e: number) => y1 - (e / vmax) * (y1 - y0);
    ctx.strokeStyle = '#d4dbe3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0, y1);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    vals.forEach((e, d) => (d ? ctx.lineTo(X(d), Y(e)) : ctx.moveTo(X(d), Y(e))));
    ctx.stroke();
    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(X(v.theta), Y(res.stabilization), 5.5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = MUTED;
    for (const d of [0, 60, 90, 120, 180]) ctx.fillText(String(d), X(d), y1 + 14);
    ctx.fillText(t('seCurve'), (x0 + x1) / 2, y0 - 14);
    ctx.fillText(t('seAxisTheta'), (x0 + x1) / 2, y1 + 30);
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);
  const name = (d: number) => (d >= 165 ? 'seAnti' : d <= 15 ? 'seSyn' : Math.abs(d - 90) <= 15 ? 'seOrtho' : 'seGauche');
  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      const res = r();
      side.innerHTML =
        levelSvg({ left: -pr().delta, right: 0, lower: res.lower, upper: res.upper, eLower: 2, eUpper: 0, lo: Math.min(-pr().delta, res.lower) - 0.2, hi: Math.max(0, res.upper) + 0.25, labels: [pr().donor, pr().acceptor, t('moBonding'), t('moAntibonding')] }) +
        `<p class="kfig">${esc(t('seLine', { s: res.stabilization.toFixed(3), o: res.overlap.toFixed(2) }))}</p>`;
      cv.setAttribute('aria-label', t('seAria', { th: v.theta.toFixed(0) }));
    },
    conclusion: () => {
      const res = r();
      return [t('seSummary', { c: pr().label, th: v.theta.toFixed(0), name: t(name(v.theta) as 'seAnti'), s: res.stabilization.toFixed(3) }), t('seRule'), pr().note].join(' ');
    },
    hint: () => '',
    legend: () => `<div>${t('seLegend')}</div>`,
    canvas: () => cv,
    debug: () => ({ ...v, ...r() }),
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
