// "molecule" mode of mo-diagram: σ-only octahedral ML6 from an extended Hückel calculation. Centre: isosurface of
// the chosen molecular orbital on the complex; side panel: metal orbitals – molecular orbitals – ligand
// combinations with electrons and correlation lines. Clicking a level selects it.
import { SETS, checkMolecule, fillMl6, ml6, type Ml6, type MoSet, type MoleculeData, type SetId } from '../octahedral.ts';
import { BOHR } from '../eht.ts';
import { orbitalScene } from './orbital-scene.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clampTo = (r: [number, number, number], v: unknown) => Math.min(r[1], Math.max(r[0], num(v, r[2])));
/** "1t1u" → "1t₁ᵤ", with * for the antibonding sets */
const PRETTY: Record<SetId, string> = { '1a1g': '1a₁g', '1eg': '1e_g', '1t1u': '1t₁u', '1t2g': 't₂g', '2eg': '2e_g*', '2a1g': '2a₁g*', '2t1u': '2t₁u*' };
/** the same as SVG text with real subscripts */
const svgLabel = (s: string) => {
  const m = s.match(/^(\d?)([a-z])(\d?)([gu])(\*?)$/)!;
  return `${m[1]}${m[2]}<tspan dy="2.5" font-size="7.5">${m[3]}${m[4]}</tspan>${m[5] ? '<tspan dy="-2.5">*</tspan>' : ''}`;
};
const setLabel = (id: SetId) => svgLabel(id === '1t2g' ? 't2g' : id + (id.startsWith('2') ? '*' : ''));
/** metal function by name: s, p(x), d(z²) */
const fnName = (s: MoSet, k: number) => (s.irrep === 'a1g' ? '4s' : `${s.irrep === 't1u' ? 'p' : 'd'}(${s.names[k]})`);
const BOND: Record<SetId, 'moBonding' | 'moAntibonding' | 'mmNon'> = { '1a1g': 'moBonding', '1eg': 'moBonding', '1t1u': 'moBonding', '1t2g': 'mmNon', '2eg': 'moAntibonding', '2a1g': 'moAntibonding', '2t1u': 'moAntibonding' };

export function moleculeView(host: HTMLElement, side: HTMLElement, D: MoleculeData): VizInstance {
  const problems = checkMolecule(D);
  if (problems.length) throw new Error(problems.join('; '));
  const stage = orbitalScene(host, { dist: 11 });
  const { cv } = stage;

  let v = { mo: '2eg' as SetId, k: 1, n: 6, d: D.d[2], HL: D.HL[2], iso: 0.2 };
  let M: Ml6 = ml6(D, v.d, v.HL);
  let version = 0;
  let tris = 0;
  const cur = (): MoSet => M.sets.find((s) => s.id === v.mo)!;

  const constrain = (p: ParamValues): ParamValues => {
    const mo = SETS.includes(p.mo as SetId) ? (p.mo as SetId) : '2eg';
    const deg = mo.includes('a') ? 1 : mo.includes('e') ? 2 : 3;
    return { mo, k: Math.min(deg, Math.max(1, Math.round(num(p.k, 1)))), n: Math.min(10, Math.max(0, Math.round(num(p.n, 6)))), d: clampTo(D.d, p.d), HL: clampTo(D.HL, p.HL), iso: Math.min(0.6, Math.max(0.05, num(p.iso, 0.2))) };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const deg = Number(constrain({ ...p, k: 9 }).k);
    return [
      { id: 'mo', label: t('mmOrbital'), type: 'select', options: SETS.map((s) => ({ value: s, label: `${PRETTY[s]}（${t(BOND[s])}）` })) },
      { id: 'k', label: t('mmPartner'), type: 'int', min: 1, max: deg, step: 1 },
      { id: 'n', label: t('mmD'), type: 'int', min: 0, max: 10, step: 1 },
      { id: 'd', label: t('mmDist'), type: 'range', min: D.d[0], max: D.d[1], step: 0.02 },
      { id: 'HL', label: t('mmHL'), type: 'range', min: D.HL[0], max: D.HL[1], step: 0.1 },
      { id: 'iso', label: t('orbIso'), type: 'range', min: 0.05, max: 0.6, step: 0.01 },
    ];
  };

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    const my = ++version;
    M = ml6(D, v.d, v.HL);
    sideHtml();
    const s = cur();
    const c = s.mos[v.k - 1].c;
    const n = await stage.orbital(M.e.bas, M.atoms, c, v.iso, v.d / BOHR + 4.2);
    if (n === null || my !== version) return;
    tris = n;
    stage.frame(M.atoms.map((a, i) => ({ ...a, r: i ? 0.16 : 0.24 })), M.atoms.slice(1).map((_, i) => [0, i + 1] as [number, number]));
    cv.setAttribute('aria-label', t('mmAria', { c: D.name, o: PRETTY[v.mo], b: t(BOND[v.mo]) }));
  };

  /* ---------- interaction diagram ---------- */
  const sideHtml = () => {
    const W = 360;
    const H = 330;
    const par = D.par[D.metal];
    const lo = Math.min(...M.sets.map((s) => s.E), v.HL) - 0.8;
    // linear up to the metal s level, compressed above: the high antibonding levels have no meaningful value
    const knee = -2;
    const f = (E: number) => (E < knee ? E : knee + 1.6 * Math.log1p((E - knee) / 1.6));
    const top = Math.max(...M.sets.map((s) => f(s.E))) + 0.6;
    const Y = (E: number) => 26 + ((top - f(E)) / (top - lo)) * (H - 58);
    const fillOf = fillMl6(v.n);
    const X = { m: 58, c: 180, l: 306 };
    const seg = (x: number, y: number, n: number, w: number, cls: string) => Array.from({ length: n }, (_, i) => { const x0 = x + (i - (n - 1) / 2) * (w + 4) - w / 2; return `<line class="${cls}" x1="${x0}" x2="${x0 + w}" y1="${y}" y2="${y}"/>`; }).join('');
    const mAo = [{ l: 2, n: 5, lab: '3d' }, { l: 0, n: 1, lab: '4s' }, { l: 1, n: 3, lab: '4p' }].map((o) => ({ ...o, E: par.find((s) => s.l === o.l)!.H }));
    const metalY: Record<string, number> = { a1g: mAo[1].E, t1u: mAo[2].E, eg: mAo[0].E, t2g: mAo[0].E };
    const lines = M.sets
      .map((s) => {
        const a = `<line class="cor" x1="${X.m + 32}" y1="${Y(metalY[s.irrep])}" x2="${X.c - 34}" y2="${Y(s.E)}"/>`;
        const b = s.irrep === 't2g' ? '' : `<line class="cor" x1="${X.c + 34}" y1="${Y(s.E)}" x2="${X.l - 26}" y2="${Y(M.ligandE[s.irrep as 'eg'])}"/>`;
        return (s.irrep === 't2g' || s.metal > 0.06 ? a : '') + b;
      })
      .join('');
    const el = (x: number, y: number, up: boolean) => `<path class="el" d="M${x} ${y + (up ? 6 : -6)}v${up ? -10 : 10}m-2.2 ${up ? 3.4 : -3.4}l2.2 ${up ? -3.4 : 3.4}l2.2 ${up ? 3.4 : -3.4}"/>`;
    const electrons = (s: MoSet) => {
      const n = fillOf[s.id];
      const y = Y(s.E);
      return Array.from({ length: s.deg }, (_, i) => {
        const x = X.c + (i - (s.deg - 1) / 2) * 20;
        const up = i < n;
        const down = i < n - s.deg;
        return (up ? el(x - (down ? 3 : 0), y, true) : '') + (down ? el(x + 3, y, false) : '');
      }).join('');
    };
    const mos = M.sets
      .map((s) => `<g class="ml${s.id === v.mo ? ' on' : ''}" data-mo="${s.id}" role="button" tabindex="0" aria-label="${esc(PRETTY[s.id])}"><rect class="hit" x="${X.c - 36}" y="${Y(s.E) - 9}" width="112" height="18"/>${seg(X.c, Y(s.E), s.deg, 16, 'lv')}${electrons(s)}<text x="${X.c + 38}" y="${Y(s.E) + 3.5}" class="kn-ax">${setLabel(s.id)}</text></g>`)
      .join('');
    // ligand labels are spread so that close levels stay readable
    const lg = (['a1g', 'eg', 't1u'] as const).map((k) => ({ k, y: Y(M.ligandE[k]) })).sort((a, b) => a.y - b.y);
    let last = -99;
    const lig = lg.map(({ k, y }) => { const ty = Math.max(y + 3.5, last + 11); last = ty; return `${seg(X.l - 10, y, k === 'a1g' ? 1 : k === 'eg' ? 2 : 3, 8, 'lv')}<text x="${X.l + 12}" y="${ty}" class="kn-ax">${svgLabel(k)}</text>`; }).join('');
    const y1 = Y(M.sets.find((s) => s.id === '1t2g')!.E);
    const y2 = Y(M.sets.find((s) => s.id === '2eg')!.E);
    side.innerHTML = `<svg class="mmsvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(t('mmDiagram', { c: D.name }))}">
      <text x="8" y="12" class="kn-ax">E（${esc(t('knQualitativeShort'))}）</text>${lines}
      ${mAo.map((o) => `${seg(X.m, Y(o.E), o.n, o.n === 5 ? 9 : 12, 'lv')}<text x="${X.m - 36}" y="${Y(o.E) + 3.5}" text-anchor="end" class="kn-ax">${o.lab}</text>`).join('')}
      ${mos}${lig}
      <path class="dq" d="M${X.c - 42} ${y1}V${y2}"/><text x="${X.c - 46}" y="${(y1 + y2) / 2 + 3}" text-anchor="end" class="dqt">Δₒ</text>
      <text x="${X.m}" y="${H - 6}" text-anchor="middle" class="kn-ax">${esc(D.metal)}</text><text x="${X.c}" y="${H - 6}" text-anchor="middle" class="kn-ax">${esc(D.name)}</text><text x="${X.l}" y="${H - 6}" text-anchor="middle" class="kn-ax">${esc(t('mmLigands'))}</text>
    </svg><p class="kfig">${esc(t('mmLine', { o: PRETTY[v.mo], m: Math.round(cur().metal * 100), l: 100 - Math.round(cur().metal * 100), g: M.delta.toFixed(1) }))}</p><p class="note">${esc(t('mmAxisNote'))}</p>`;
  };
  // a level chosen in the diagram goes through the page's own control, so both stay in step
  const pick = (e: Event) => {
    const g = (e.target as Element).closest<SVGGElement>('[data-mo]');
    if (!g || (e instanceof KeyboardEvent && e.key !== 'Enter' && e.key !== ' ')) return;
    if (e instanceof KeyboardEvent) e.preventDefault();
    const sel = document.querySelector<HTMLSelectElement>('.kparams [data-p="mo"]');
    if (!sel) return;
    sel.value = g.dataset.mo!;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
  };
  side.addEventListener('click', pick);
  side.addEventListener('keydown', pick);

  const conclusion = () => {
    const s = cur();
    const total = 12 + v.n;
    const parts = [
      t(s.id === '1t2g' ? 'mmNonText' : BOND[s.id] === 'moBonding' ? 'mmBondText' : 'mmAntiText', { o: PRETTY[s.id], f: fnName(s, v.k - 1), m: Math.round(s.metal * 100) }),
      t('mmDelta', { g: M.delta.toFixed(1) }),
      t(v.n < 6 ? 'mmCountLow' : v.n === 6 ? 'mmCount18' : 'mmCountHigh', { n: v.n, t: total, e: Math.max(0, v.n - 6) }),
    ];
    return parts.join(' ');
  };

  return {
    params,
    constrain,
    set,
    conclusion,
    legend: () => `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${esc(D.metal)}：${t('mmCentre')}　${esc(D.ligand)}：${t('mmSix')}</div><div>${t('mmZ')}</div>`,
    canvas: () => {
      stage.render();
      return cv;
    },
    debug: () => ({ ...v, tris, delta: M.delta, E: cur().E, metal: cur().metal, op: cur().op, order: M.sets.map((s) => s.id).join(',') }),
    destroy() {
      version++;
      stage.destroy();
      side.removeEventListener('click', pick);
      side.removeEventListener('keydown', pick);
      side.innerHTML = '';
    },
  };
}
