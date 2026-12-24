// Mode "symmetry" of the visualization type "ir-spectrum": the normal modes of a small molecule with their symmetry
// species, drawn on the turning molecule, and a stick diagram of the infrared and Raman active fundamentals.
// Species, activity and displacements are computed (src/knowledge/characters.ts, vibmodes.ts); wavenumbers are data.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { basisFunctions, GROUP_LABEL, vibrations } from '../characters.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { vibResult, vibSpecies, type SymmetryIrData, type VibRow } from '../vibmodes.ts';
import { nameIn } from '../chartable.ts';
import type { Vec } from '../symmetry.ts';
import { Turn } from './mol2d.ts';
import { ACCENT, html, INK, LINE, MUTED, plain, plotCanvas, RED, richFill } from './plot2d.ts';

const T = dict({
  zh: {
    mol: '分子', mode: '简正振动', partner: '简并的第几个', phase: '振动相位', play: '播放', pause: '暂停', species: '对称性', type: '近似描述', ir: '红外', raman: '拉曼', yes: '活性', no: '非活性', wave: '波数 / cm⁻¹', all: '全部', trans: '平动', rot: '转动', vib: '振动', silent: '红外、拉曼都不活性',
    leg: '箭头：原子的位移（振幅放大，示意）', leg2: '棒高只表示有无，不表示强度', hint: '拖动或方向键旋转分子',
    c0: '{mol}（{g}）有 {n} 个原子，3N = {m} 种运动，减去平动 3 种、转动 {r} 种，剩 {v} 种振动：{s}。', c1: 'ν{k}（{t}）属于 {s}，基频在 {nu} cm⁻¹。', cIr: '{s} 与 {f} 同对称性，偶极矩随振动改变，红外活性；', cNoIr: 'x、y、z 中没有属于 {s} 的，红外非活性；', cRa: '与 {f} 同对称性，极化率改变，拉曼活性。', cNoRa: '二次函数中没有属于 {s} 的，拉曼非活性。',
    cEx: '分子有对称中心，没有一条谱带同时出现在红外和拉曼中（互斥规则）。', cNo: '分子没有对称中心，有 {k} 个基频在两种光谱中都出现。', aria: '{mol} 的简正振动 ν{k} 和红外、拉曼基频的棒图。',
  },
  en: {
    mol: 'Molecule', mode: 'Normal mode', partner: 'Degenerate partner', phase: 'Phase of the vibration', play: 'Play', pause: 'Pause', species: 'Species', type: 'Approximate description', ir: 'IR', raman: 'Raman', yes: 'active', no: 'inactive', wave: 'Wavenumber / cm⁻¹', all: 'All', trans: 'Translation', rot: 'Rotation', vib: 'Vibration', silent: 'inactive in IR and Raman',
    leg: 'arrows: displacement of the atoms (enlarged, schematic)', leg2: 'sticks show presence only, not intensity', hint: 'Drag or use the arrow keys to turn the molecule',
    c0: '{mol} ({g}) has {n} atoms and 3N = {m} motions; without 3 translations and {r} rotations {v} vibrations remain: {s}.', c1: 'ν{k} ({t}) belongs to {s}, fundamental at {nu} cm⁻¹.', cIr: '{s} has the symmetry of {f}: the dipole moment changes, IR active;', cNoIr: 'none of x, y, z belongs to {s}: IR inactive;', cRa: 'it has the symmetry of {f}: the polarisability changes, Raman active.', cNoRa: 'no quadratic function belongs to {s}: Raman inactive.',
    cEx: 'The molecule has a centre of symmetry: no band appears in both spectra (mutual exclusion).', cNo: 'The molecule has no centre of symmetry: {k} fundamentals appear in both spectra.', aria: 'Normal mode ν{k} of {mol} and stick diagram of its IR and Raman fundamentals.',
  },
  ja: {
    mol: '分子', mode: '基準振動', partner: '縮重の何番目', phase: '振動の位相', play: '再生', pause: '一時停止', species: '対称種', type: 'おおよその記述', ir: '赤外', raman: 'ラマン', yes: '活性', no: '不活性', wave: '波数 / cm⁻¹', all: '全部', trans: '並進', rot: '回転', vib: '振動', silent: '赤外・ラマンとも不活性',
    leg: '矢印：原子の変位（拡大、模式的）', leg2: '棒は有無だけを示し、強度は示さない', hint: 'ドラッグまたは矢印キーで分子を回転',
    c0: '{mol}（{g}）は {n} 原子、3N = {m} 種の運動をもち、並進 3、回転 {r} を除くと {v} 種の振動が残ります：{s}。', c1: 'ν{k}（{t}）は {s} に属し、基本音は {nu} cm⁻¹ です。', cIr: '{s} は {f} と同じ対称性で、双極子モーメントが変化するので赤外活性です。', cNoIr: 'x、y、z に {s} に属するものはなく、赤外不活性です。', cRa: '{f} と同じ対称性で、分極率が変化するのでラマン活性です。', cNoRa: '二次関数に {s} に属するものはなく、ラマン不活性です。',
    cEx: '対称中心があるので、両方のスペクトルに現れる帯はありません（交互禁制律）。', cNo: '対称中心がなく、{k} 個の基本音が両方のスペクトルに現れます。', aria: '{mol} の基準振動 ν{k} と赤外・ラマン基本音の棒図。',
  },
  fi: {
    mol: 'Molekyyli', mode: 'Normaalivärähtely', partner: 'Degeneroitunut pari', phase: 'Värähtelyn vaihe', play: 'Toista', pause: 'Tauko', species: 'Symmetrialaji', type: 'Likimääräinen kuvaus', ir: 'IR', raman: 'Raman', yes: 'aktiivinen', no: 'inaktiivinen', wave: 'Aaltoluku / cm⁻¹', all: 'Kaikki', trans: 'Translaatio', rot: 'Rotaatio', vib: 'Värähtely', silent: 'inaktiivinen IR:ssä ja Ramanissa',
    leg: 'nuolet: atomien siirtymät (suurennettu, kaaviomainen)', leg2: 'pylväs kertoo vain esiintymisen, ei intensiteettiä', hint: 'Käännä molekyyliä vetämällä tai nuolinäppäimillä',
    c0: 'Molekyylissä {mol} ({g}) on {n} atomia ja 3N = {m} liikettä; kun 3 translaatiota ja {r} rotaatiota poistetaan, jää {v} värähtelyä: {s}.', c1: 'ν{k} ({t}) kuuluu lajiin {s}, perustaajuus {nu} cm⁻¹.', cIr: 'Lajilla {s} on sama symmetria kuin {f}: dipolimomentti muuttuu, IR-aktiivinen;', cNoIr: 'mikään x, y, z ei kuulu lajiin {s}: IR-inaktiivinen;', cRa: 'sama symmetria kuin {f}: polarisoituvuus muuttuu, Raman-aktiivinen.', cNoRa: 'mikään neliöfunktio ei kuulu lajiin {s}: Raman-inaktiivinen.',
    cEx: 'Molekyylillä on symmetriakeskus: mikään vyö ei näy molemmissa spektreissä (poissulkusääntö).', cNo: 'Molekyylillä ei ole symmetriakeskusta: {k} perusvärähtelyä näkyy molemmissa spektreissä.', aria: 'Molekyylin {mol} normaalivärähtely ν{k} ja IR- ja Raman-perusvärähtelyjen pylväskuva.',
  },
});
const GREEN = '#1f7a4a';
const AMP = 0.3;
const int = (x: unknown, d: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(typeof x === 'number' && Number.isFinite(x) ? x : d)));

export function mountSymmetry(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as SymmetryIrData;
  const { cv, ctx, begin } = plotCanvas(host);
  cv.className = 'lowleg';
  let v = { mol: '', mode: 1, partner: 1, phase: 1 };
  let raf = 0;
  let clock = 0;
  const find = (id: unknown) => data.molecules.find((m) => m.mol === id) ?? data.molecules[0];
  const res = () => vibResult(find(v.mol));
  const row = (): VibRow => res().rows[v.mode - 1];
  const H = (s: string) => html(s, esc);

  const draw = () => {
    if (!v.mol) return;
    const { W, H: h, narrow } = begin();
    const { mol, rows } = res();
    const r = row();
    const d = r.d[v.partner - 1];
    const ph = raf ? Math.sin(clock) : v.phase;
    const top = narrow ? 62 : 84, bottom = h - (narrow ? 54 : 34);
    const sh = Math.min(210, (bottom - top) * 0.42);
    const mh = bottom - top - sh - 40;
    turn.draw(ctx, { x: 10, y: top, w: W - 20, h: mh }, {
      atoms: mol.atoms, bonds: mol.bonds, shift: d.map((u) => u.map((x) => x * AMP * ph) as Vec),
      arrows: d.flatMap((u, i) => { if (Math.hypot(...u) < 0.02) return []; const a = mol.atoms[i]; return [{ from: [a.x + u[0] * AMP * ph, a.y + u[1] * AMP * ph, a.z + u[2] * AMP * ph] as Vec, v: u.map((x) => x * 0.75) as Vec, color: ACCENT }]; }),
    }, 1.05);
    richFill(ctx, `ν_{${v.mode}}　${r.s}　${r.nu} cm^{−1}`, W / 2, top + mh + 14, 15, { align: 'center', bold: true, color: INK });
    // stick diagram: infrared upwards, Raman downwards
    const x0 = narrow ? 44 : 70, x1 = W - (narrow ? 14 : 30), y0 = bottom - sh + 12, y1 = bottom - 32, mid = (y0 + y1) / 2;
    const hi = Math.max(...rows.map((q) => q.nu)) > 2000 ? 4000 : Math.ceil((Math.max(...rows.map((q) => q.nu)) + 150) / 200) * 200;
    const X = (nu: number) => x0 + ((hi - nu) / hi) * (x1 - x0);
    const len = (y1 - y0) / 2 - 18;
    ctx.strokeStyle = LINE; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.strokeStyle = MUTED; ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x1, mid); ctx.stroke();
    richFill(ctx, T('ir'), x0 - 6, (y0 + mid) / 2, 12, { align: 'right', color: ACCENT, bold: true });
    richFill(ctx, T('raman'), x0 - 6, (mid + y1) / 2, 12, { align: 'right', color: GREEN, bold: true });
    const step = hi > 2000 ? (narrow ? 1000 : 500) : 200;
    for (let nu = 0; nu <= hi; nu += step) richFill(ctx, String(nu), X(nu), y1 + 11, 11, { align: 'center', color: MUTED });
    richFill(ctx, T('wave'), (x0 + x1) / 2, y1 + 26, 11.5, { align: 'center', color: MUTED });
    const used: Record<string, number[]> = { ir: [], raman: [] };
    const order = rows.map((_, i) => i).sort((a, b) => Number(b === v.mode - 1) - Number(a === v.mode - 1));
    for (const i of order) {
      const q = rows[i], cur = i === v.mode - 1, x = X(q.nu);
      for (const [key, sign, color] of [['ir', -1, ACCENT], ['raman', 1, GREEN]] as const) {
        if (!q[key]) continue;
        ctx.strokeStyle = cur ? RED : color; ctx.lineWidth = cur ? 4 : 2.2;
        ctx.beginPath(); ctx.moveTo(x, mid); ctx.lineTo(x, mid + sign * len); ctx.stroke();
        if (used[key].every((u) => Math.abs(u - x) > 20)) { used[key].push(x); richFill(ctx, `ν_{${i + 1}}`, x, mid + sign * (len + 9), 11.5, { align: 'center', color: cur ? RED : INK, bold: cur }); }
      }
      if (cur && !q.ir && !q.raman) {
        ctx.strokeStyle = RED; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, mid - len); ctx.lineTo(x, mid + len); ctx.stroke(); ctx.setLineDash([]);
        richFill(ctx, T('silent'), x > (x0 + x1) / 2 ? x - 6 : x + 6, mid - len + 6, 12, { align: x > (x0 + x1) / 2 ? 'right' : 'left', color: RED });
      }
    }
  };
  const turn = new Turn(cv, draw);
  const ro = new ResizeObserver(draw);
  ro.observe(host);
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const loop = (t0: number) => { let last = t0; const f = (t: number) => { clock += Math.min(60, t - last) * 0.0042; last = t; raf = requestAnimationFrame(f); draw(); }; raf = requestAnimationFrame(f); };

  const constrain = (p: ParamValues): ParamValues => {
    const m = find(p.mol);
    const mode = int(p.mode, 1, 1, m.modes.length);
    return { mol: m.mol, mode, partner: int(p.partner, 1, 1, vibResult(m).rows[mode - 1].deg), phase: Math.min(1, Math.max(-1, typeof p.phase === 'number' && Number.isFinite(p.phase) ? p.phase : 1)) };
  };
  const functions = (s: string): [string, string] => {
    const { mol, g } = res();
    const f = basisFunctions(g);
    const lin: string[] = [], quad: string[] = [];
    g.irreps.forEach((_, i) => { if (nameIn(mol, g, i) === s) { lin.push(...f.lin[i].filter((x) => x.length === 1)); quad.push(...f.quad[i]); } });
    const q = mol.linear && s.startsWith('Σ') && quad.length ? ['x^{2}+y^{2}', 'z^{2}'] : quad;
    return [lin.map(plain).join('、'), q.map(sq).join('、')];
  };
  const sq = (s: string) => s.replace(/\^\{2\}/g, '²');
  const counts = () => { const { mol, g } = res(); const c = vibrations(g, mol.atoms, mol.linear); return { ...c, text: (n: number[]) => vibSpecies(mol, n, g) }; };
  const spec = (s: string) => plain(s).replace(/\^\{\+\}|\+$/, '⁺');

  return {
    constrain,
    params: (p) => {
      const c = constrain(p);
      const rows = vibResult(find(c.mol)).rows;
      const out: ParamSpec[] = [
        { id: 'mol', label: T('mol'), type: 'select', options: data.molecules.map((m) => { const r = vibResult(m).mol; return { value: m.mol, label: `${r.name}　${r.linear ? 'D∞h' : plain(GROUP_LABEL[r.group])}` }; }) },
        { id: 'mode', label: T('mode'), type: 'int', min: 1, max: rows.length, step: 1 },
      ];
      const deg = rows[(c.mode as number) - 1].deg;
      if (deg > 1) out.push({ id: 'partner', label: T('partner'), type: 'int', min: 1, max: deg, step: 1 });
      out.push({ id: 'phase', label: T('phase'), type: 'range', min: -1, max: 1, step: 0.05 }, { id: 'play', label: T(raf ? 'pause' : 'play'), type: 'action' });
      return out;
    },
    action: (id, values) => { if (id === 'play') { if (raf) stop(); else loop(performance.now()); } return values; },
    set: async (p) => {
      const old = v.mol;
      const phase = v.phase;
      v = constrain(p) as typeof v;
      if (raf && old === v.mol && phase !== v.phase) stop();
      const { mol, rows } = res();
      if (old !== v.mol) turn.reset(mol.atoms);
      draw();
      const c = counts();
      side.innerHTML = `<table class="ktab"><thead><tr><th>ν</th><th>${esc(T('species'))}</th><th>cm⁻¹</th><th>${esc(T('ir'))}</th><th>${esc(T('raman'))}</th><th>${esc(T('type'))}</th></tr></thead><tbody>${rows
        .map((r, i) => `<tr${i === v.mode - 1 ? ' class="cur"' : ''}><td>${i + 1}</td><td>${H(r.s)}</td><td>${r.nu}</td><td>${r.ir ? '✓' : '—'}</td><td>${r.raman ? '✓' : '—'}</td><td>${esc(r.type)}</td></tr>`).join('')}</tbody></table>
        <p class="kfig">${(['all', 'trans', 'rot', 'vib'] as const).map((k) => `${esc(T(k))}：${H(c.text(c[k]))}`).join('<br>')}</p><p class="kfig">${esc(find(v.mol).source)}</p>`;
      cv.setAttribute('aria-label', T('aria', { mol: mol.name, k: plain(`_{${v.mode}}`) }));
    },
    conclusion: () => {
      const { mol, rows } = res();
      const r = row();
      const c = counts();
      const n = mol.atoms.length, rot = mol.linear ? 2 : 3;
      const [lin, quad] = functions(r.s);
      const s = spec(r.s);
      const centre = mol.linear || mol.group === 'C2h' || mol.group === 'D4h' || mol.group === 'Oh';
      return [
        T('c0', { mol: mol.name, g: mol.linear ? 'D∞h' : plain(GROUP_LABEL[mol.group]), n, m: 3 * n, r: rot, v: 3 * n - 3 - rot, s: c.text(c.vib).split(' + ').map(spec).join(' + ') }), T('c1', { k: plain(`_{${v.mode}}`), t: r.type, s, nu: r.nu }),
        r.ir ? T('cIr', { s, f: lin }) : T('cNoIr', { s }), r.raman ? T('cRa', { s, f: quad }) : T('cNoRa', { s }), centre ? T('cEx') : T('cNo', { k: rows.filter((x) => x.ir && x.raman).length }),
      ].join(' ');
    },
    hint: () => T('hint'),
    legend: () => `<div>${esc(T('leg'))}</div><div>${esc(T('leg2'))}</div>`,
    canvas: () => cv,
    debug: () => { const r = row(); const { rows } = res(); return { mol: v.mol, mode: v.mode, species: r.s, nu: r.nu, ir: r.ir, raman: r.raman, irBands: rows.filter((x) => x.ir).length, ramanBands: rows.filter((x) => x.raman).length, playing: raf > 0 }; },
    destroy() { stop(); ro.disconnect(); turn.destroy(); cv.remove(); side.innerHTML = ''; },
  };
}
