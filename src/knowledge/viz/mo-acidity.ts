// "acidity" mode of mo-diagram (../acidity.ts): LUMO and π orbital of BF₃, BCl₃, BBr₃ while the molecule is bent into a
// pyramid; side panel: levels of the three acids next to each other and one chart per explanation of the order of
// acidity (π bonding, LUMO energy, strain, ligand close packing) with the arguments for and against.
import { bx3, checkAcidity, kJ, TILT, type AcidityData, type Halide } from '../acidity.ts';
import { BOHR } from '../eht.ts';
import { elementColor, orbitalScene } from './orbital-scene.ts';
import { dict } from '../../i18n/local.ts';
import { t } from '../../i18n/index.ts';
import { esc } from '../../dom.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, GRID, INK, MUTED, num, RED } from './plot2d.ts';

const T = dict({
  zh: {
    x: '卤化硼', orb: '显示的轨道', lumo: 'LUMO（空轨道）', pi: 'π 成键轨道（已填满）', tilt: '弯成锥形的程度 / °', piOn: '保留 B 2p(z) 与卤素的作用', lcp: 'X···X 距离不变（配体紧密堆积）', why: '解释',
    aria: '{m} 的{o}', chart: '三种卤化硼的 LUMO 与 π 成键轨道（扩展 Hückel，eV，定性示意）', b2p: '单独的 B 2p', homo: 'NH₃ 的孤对电子',
    c1: '{m}：LUMO 在 {e} eV，B 2p(z) 占 {s}%；卤素通过 π 作用给了 B 2p(z) {q} 个电子。', c2: '{m}：关掉 B 2p(z) 与卤素的作用后，LUMO 就是单独的 B 2p(z)，在 {e} eV，三种卤化硼完全相同。',
    flat: '分子是平面的，LUMO 在平面上下对称。', bent: '弯了 {a}° 后，LUMO 比平面时低 {d} eV，并且偏向朝着碱的一侧。', stretch: '保持 X···X 为 {x} pm，B–X 键必须从 {a} 伸长到 {b} pm。',
    sPi: 'π 重叠积分 S', back: 'B 2p(z) 得到的电子', eL: 'LUMO / eV', bond: '键能 ΔE', int: '相互作用', strain: '形变', unit: 'kJ mol⁻¹（DFT，与 NH₃ 成键）', xx: 'X···X / pm', len: 'B–X 伸长 / %',
    for: '论点：', con: '反对意见：', src: '出处：', dispute: '存在争议。', zUp: '碱从上方靠近',
  },
  en: {
    x: 'Boron halide', orb: 'Orbital shown', lumo: 'LUMO (empty)', pi: 'π bonding orbital (filled)', tilt: 'Bending into a pyramid / °', piOn: 'Keep the interaction of B 2p(z) with the halogens', lcp: 'Constant X···X distance (ligand close packing)', why: 'Explanation',
    aria: '{o} of {m}', chart: 'LUMO and π bonding orbital of the three halides (extended Hückel, eV, qualitative)', b2p: 'B 2p alone', homo: 'lone pair of NH₃',
    c1: '{m}: LUMO at {e} eV with {s}% B 2p(z); the halogens give {q} electrons to B 2p(z) by π bonding.', c2: '{m}: without the interaction of B 2p(z) with the halogens the LUMO is the bare B 2p(z) at {e} eV, the same for all three halides.',
    flat: 'The molecule is planar and the LUMO is symmetric above and below the plane.', bent: 'Bent by {a}°, the LUMO lies {d} eV lower than in the planar molecule and points towards the base.', stretch: 'To keep X···X at {x} pm the B–X bonds must stretch from {a} to {b} pm.',
    sPi: 'π overlap integral S', back: 'electrons given to B 2p(z)', eL: 'LUMO / eV', bond: 'bond energy ΔE', int: 'interaction', strain: 'strain', unit: 'kJ mol⁻¹ (DFT, bond to NH₃)', xx: 'X···X / pm', len: 'B–X stretch / %',
    for: 'For: ', con: 'Against: ', src: 'Source: ', dispute: 'Disputed.', zUp: 'the base approaches from above',
  },
  ja: {
    x: 'ハロゲン化ホウ素', orb: '表示する軌道', lumo: 'LUMO（空軌道）', pi: 'π 結合性軌道（占有）', tilt: 'ピラミッド化の角度 / °', piOn: 'B 2p(z) とハロゲンの相互作用を残す', lcp: 'X···X 距離を一定に保つ（配位子最密充填）', why: '説明',
    aria: '{m} の{o}', chart: '三つのハロゲン化ホウ素の LUMO と π 結合性軌道（拡張 Hückel、eV、定性的）', b2p: '単独の B 2p', homo: 'NH₃ の孤立電子対',
    c1: '{m}：LUMO は {e} eV、B 2p(z) の割合は {s}%。ハロゲンは π 結合で B 2p(z) に電子 {q} 個を与える。', c2: '{m}：B 2p(z) とハロゲンの相互作用を切ると、LUMO は単独の B 2p(z)（{e} eV）になり、三つとも同じになる。',
    flat: '分子は平面で、LUMO は面の上下で対称。', bent: '{a}° 曲げると LUMO は平面のときより {d} eV 低くなり、塩基の側に偏る。', stretch: 'X···X を {x} pm に保つには、B–X 結合が {a} から {b} pm に伸びる必要がある。',
    sPi: 'π 重なり積分 S', back: 'B 2p(z) が受け取る電子', eL: 'LUMO / eV', bond: '結合エネルギー ΔE', int: '相互作用', strain: 'ひずみ', unit: 'kJ mol⁻¹（DFT、NH₃ との結合）', xx: 'X···X / pm', len: 'B–X の伸び / %',
    for: '論拠：', con: '反論：', src: '出典：', dispute: '議論がある。', zUp: '塩基は上から近づく',
  },
  fi: {
    x: 'Boorihalidi', orb: 'Näytettävä orbitaali', lumo: 'LUMO (tyhjä)', pi: 'sitova π-orbitaali (täysi)', tilt: 'Taivutus pyramidiksi / °', piOn: 'Säilytä B 2p(z):n vuorovaikutus halogeenien kanssa', lcp: 'X···X-etäisyys vakio (ligandien tiivis pakkaus)', why: 'Selitys',
    aria: 'Molekyylin {m} {o}', chart: 'Kolmen halidin LUMO ja sitova π-orbitaali (laajennettu Hückel, eV, kvalitatiivinen)', b2p: 'pelkkä B 2p', homo: 'NH₃:n vapaa elektronipari',
    c1: '{m}: LUMO on {e} eV:ssa, B 2p(z):n osuus {s} %; halogeenit antavat π-sidoksella B 2p(z):lle {q} elektronia.', c2: '{m}: ilman B 2p(z):n vuorovaikutusta halogeenien kanssa LUMO on pelkkä B 2p(z), {e} eV, sama kaikille kolmelle.',
    flat: 'Molekyyli on tasomainen, ja LUMO on symmetrinen tason molemmin puolin.', bent: 'Kun molekyyliä taivutetaan {a}°, LUMO on {d} eV matalammalla kuin tasomaisessa ja suuntautuu emästä kohti.', stretch: 'Jotta X···X pysyy {x} pm:ssä, B–X-sidosten on venyttävä {a} → {b} pm.',
    sPi: 'π-peittointegraali S', back: 'B 2p(z):n saamat elektronit', eL: 'LUMO / eV', bond: 'sidosenergia ΔE', int: 'vuorovaikutus', strain: 'jännitys', unit: 'kJ mol⁻¹ (DFT, sidos NH₃:een)', xx: 'X···X / pm', len: 'B–X-venymä / %',
    for: 'Puolesta: ', con: 'Vastaan: ', src: 'Lähde: ', dispute: 'Kiistanalainen.', zUp: 'emäs lähestyy ylhäältä',
  },
});
/** level of the lone pair of NH₃ in the same method (eV), see pmo.ts */
const N_LONE = -13.5;
const SUB3 = '₃';

export function acidityView(host: HTMLElement, side: HTMLElement, D: AcidityData): VizInstance {
  const bad = checkAcidity(D);
  if (bad.length) throw new Error(bad.join('; '));
  const stage = orbitalScene(host, { dist: 9 });
  const { cv } = stage;
  let v = { x: 'F' as Halide['id'], orb: 'lumo' as 'lumo' | 'pi', why: D.views[0].id, tilt: 0, pi: true, lcp: false, iso: 0.14 };
  const run = (x = v.x, tilt = v.tilt, pi = v.pi, lcp = v.lcp) => bx3(D, { x, tilt, pi, lcp });
  let R = run();
  let version = 0;
  let tris = 0;
  let shown = '';
  const name = (x: Halide['id'] = v.x) => `B${x}${SUB3}`;

  const constrain = (p: ParamValues): ParamValues => ({
    x: D.halides.some((h) => h.id === p.x) ? p.x : D.halides[0].id,
    why: D.views.some((w) => w.id === p.why) ? p.why : D.views[0].id,
    orb: p.orb === 'pi' ? 'pi' : 'lumo',
    tilt: typeof p.tilt === 'number' && Number.isFinite(p.tilt) ? Math.min(TILT[1], Math.max(TILT[0], p.tilt)) : 0,
    pi: p.pi !== false, lcp: p.lcp === true,
    iso: typeof p.iso === 'number' ? Math.min(0.6, Math.max(0.04, p.iso)) : 0.14,
  });
  const params = (): ParamSpec[] => [
    { id: 'x', label: T('x'), type: 'select', options: D.halides.map((h) => ({ value: h.id, label: name(h.id) })) },
    { id: 'why', label: T('why'), type: 'select', options: D.views.map((w) => ({ value: w.id, label: w.title })) },
    { id: 'orb', label: T('orb'), type: 'select', options: [{ value: 'lumo', label: T('lumo') }, { value: 'pi', label: T('pi') }] },
    { id: 'tilt', label: T('tilt'), type: 'int', min: TILT[0], max: TILT[1], step: TILT[2] },
    { id: 'pi', label: T('piOn'), type: 'toggle' },
    { id: 'lcp', label: T('lcp'), type: 'toggle' },
    { id: 'iso', label: t('orbIso'), type: 'range', min: 0.04, max: 0.6, step: 0.01 },
  ];

  /** LUMO and π level of the three acids, with B 2p and the lone pair of NH₃ for reference */
  const levels = (): string => {
    const [W, H, top, bot] = [340, 236, 16, 196];
    const [lo, hi] = [-21, -4];
    const Y = (e: number) => bot - ((e - lo) / (hi - lo)) * (bot - top);
    const ref = (e: number, text: string, c: string) => `<line x1="34" x2="334" y1="${Y(e)}" y2="${Y(e)}" stroke="${c}" stroke-width="1.2" stroke-dasharray="4 3"/><text x="36" y="${Y(e) - 4}" font-size="10.5" fill="${c}">${esc(text)}</text>`;
    const cols = D.halides.map((h, i) => {
      const r = run(h.id);
      const x = 150 + i * 68;
      const on = h.id === v.x;
      const lv = (e: number, sel: boolean, n: number) => `<line x1="${x - 20}" x2="${x + 20}" y1="${Y(e)}" y2="${Y(e)}" stroke="${sel ? ACCENT : INK}" stroke-width="${sel ? 3.2 : 2}"/><text x="${x}" y="${Y(e) + (n ? 18 : -6)}" font-size="11" text-anchor="middle" fill="${INK}">${num(e, 1)}</text>${n ? `<path d="M${x - 4} ${Y(e) + 6}v-11m-2.5 3l2.5-3 2.5 3" stroke="${RED}" stroke-width="1.4" fill="none"/><path d="M${x + 4} ${Y(e) - 6}v11m-2.5 -3l2.5 3 2.5 -3" stroke="${RED}" stroke-width="1.4" fill="none"/>` : ''}`;
      return `${on ? `<rect x="${x - 30}" y="${top - 8}" width="60" height="${bot - top + 30}" fill="${ACCENT}" fill-opacity=".08"/>` : ''}${lv(r.lumo.E, on && v.orb === 'lumo', 0)}${lv(r.pi.E, on && v.orb === 'pi', 2)}<text x="${x}" y="${bot + 16}" font-size="12" text-anchor="middle" font-weight="${on ? 700 : 400}" fill="${INK}">${name(h.id)}</text>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T('chart'))}">${[-20, -16, -12, -8, -4].map((e) => `<line x1="34" x2="334" y1="${Y(e)}" y2="${Y(e)}" stroke="${GRID}"/><text x="28" y="${Y(e) + 4}" font-size="10.5" text-anchor="end" fill="${MUTED}">${num(e)}</text>`).join('')}${ref(-8.3, T('b2p'), MUTED)}${ref(N_LONE, T('homo'), RED)}${cols}</svg><p class="kfig">${esc(T('chart'))}</p>`;
  };
  /** groups of bars, one group per halide; every series has its own scale */
  const bars = (series: { label: string; color: string; val: number[]; d: number }[], unit = '', shared = false): string => {
    const [W, a, b] = [340, 118, 330];
    const row = 19;
    const top = shared ? Math.max(...series.flatMap((s) => s.val.map(Math.abs))) : 0;
    let y = 6;
    const body = series.map((s) => {
      const m = shared ? top : Math.max(...s.val.map(Math.abs), 1e-9);
      const head = `<text x="4" y="${y + 11}" font-size="11.5" font-weight="600" fill="${INK}">${esc(s.label)}</text>`;
      y += 17;
      const r = s.val.map((q, i) => { const w = Math.max(1, (Math.abs(q) / m) * (b - a - 56)); const out = `<text x="${a - 8}" y="${y + 12}" font-size="11.5" text-anchor="end" fill="${D.halides[i].id === v.x ? ACCENT : MUTED}" font-weight="${D.halides[i].id === v.x ? 700 : 400}">${name(D.halides[i].id)}</text><rect x="${a}" y="${y + 2}" width="${w}" height="13" fill="${s.color}" fill-opacity="${D.halides[i].id === v.x ? 1 : 0.55}"/><text x="${a + w + 5}" y="${y + 12.5}" font-size="11.5" fill="${INK}">${num(q, s.d)}</text>`; y += row; return out; }).join('');
      y += 6;
      return head + r;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${y + (unit ? 14 : 2)}" role="img" aria-label="${esc(series.map((s) => s.label).join(', '))}">${body}${unit ? `<text x="4" y="${y + 10}" font-size="11" fill="${MUTED}">${esc(unit)}</text>` : ''}</svg>`;
  };
  const chart = (): string => {
    const all = D.halides.map((h) => run(h.id));
    if (v.why === 'pi') return bars([{ label: T('sPi'), color: ACCENT, val: D.halides.map((h) => run(h.id, 0, true, false).Spi), d: 3 }, { label: T('back'), color: '#8a5200', val: all.map((r) => r.back), d: 2 }]);
    if (v.why === 'lumo') return bars([{ label: T('eL'), color: ACCENT, val: all.map((r) => r.lumo.E), d: 2 }]);
    if (v.why === 'strain') return bars([{ label: T('int'), color: ACCENT, val: D.halides.map((h) => kJ(h.dInt)), d: 0 }, { label: T('strain'), color: RED, val: D.halides.map((h) => kJ(h.dStrain)), d: 0 }, { label: T('bond'), color: '#4d5966', val: D.halides.map((h) => kJ(h.dE)), d: 0 }], T('unit'), true) + `<p class="kfig">${esc(T('src') + D.dftSrc)}</p>`;
    return bars([{ label: T('xx'), color: ACCENT, val: D.halides.map((h) => 100 * h.r * Math.sqrt(3)), d: 0 }, { label: T('len'), color: RED, val: D.halides.map(() => 100 * (1 / Math.cos((v.tilt * Math.PI) / 180) - 1)), d: 1 }]);
  };
  const sideHtml = () => {
    const w = D.views.find((q) => q.id === v.why)!;
    side.innerHTML = `${levels()}<p class="kfig"><b>${esc(w.title)}</b></p>${chart()}<p class="kfig"><b>${esc(T('for'))}</b>${esc(w.text)}</p><p class="kfig"><b>${esc(T('con'))}</b>${esc(w.con)}</p><p class="kfig">${esc(T('src') + w.src)}</p>`;
  };

  const set = async (p: ParamValues) => {
    v = { ...v, ...(constrain(p) as typeof v) };
    const my = ++version;
    R = run();
    sideHtml();
    const c = (v.orb === 'pi' ? R.pi : R.lumo).mos[0];
    const far = Math.max(...R.atoms.map((a) => Math.hypot(...a.at)));
    const n = await stage.orbital(R.bas, R.atoms, c, v.iso, far / BOHR + 6);
    if (n === null || my !== version) return;
    tris = n;
    stage.frame(R.atoms.map((a) => ({ ...a, r: a.el === 'B' ? 0.2 : 0.26 })), [[0, 1], [0, 2], [0, 3]]);
    if (shown !== v.x) { shown = v.x; stage.fit(Math.max(stage.radius(), far + 0.4), [0.3, 0.42, 1]); }
    cv.setAttribute('aria-label', T('aria', { m: name(), o: T(v.orb) }));
  };
  const conclusion = () => {
    const w = D.views.find((q) => q.id === v.why)!;
    const flat = run(v.x, 0, v.pi, false);
    const h = D.halides.find((q) => q.id === v.x)!;
    const out = [v.pi ? T('c1', { m: name(), e: num(R.lumo.E, 2), s: num(100 * R.share), q: num(R.back, 2) }) : T('c2', { m: name(), e: num(flat.lumo.E, 2) })];
    out.push(v.tilt === 0 ? T('flat') : T('bent', { a: v.tilt, d: num(flat.lumo.E - R.lumo.E, 2) }));
    if (v.lcp && v.tilt > 0) out.push(T('stretch', { x: num(100 * R.xx), a: num(100 * h.r, 1), b: num(100 * R.r, 1) }));
    out.push(T('dispute'), `${w.title}：${w.text}`);
    return out.join(' ');
  };
  const els = ['B', ...D.halides.map((h) => h.id)];
  return {
    params, constrain, set, conclusion,
    legend: () => `<div><span class="sw" style="background:var(--ph-a)"></span>${t('knPhasePlus')}　<span class="sw" style="background:var(--ph-b)"></span>${t('knPhaseMinus')}</div><div>${els.map((e) => `<span class="sw" style="background:#${elementColor(e).toString(16).padStart(6, '0')};border:1px solid var(--muted)"></span>${e}`).join('　')}</div><div>${esc(T('zUp'))}</div>`,
    canvas: () => { stage.render(); return cv; },
    debug: () => ({ ...v, tris, lumo: R.lumo.E, share: R.share, back: R.back, Spi: R.Spi, r: R.r, xx: R.xx }),
    destroy() { version++; stage.destroy(); side.innerHTML = ''; },
  };
}
