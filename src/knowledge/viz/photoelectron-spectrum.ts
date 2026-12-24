// Visualization type "photoelectron-spectrum" (2D canvas): photoelectron spectrum computed by pes-spectrum.ts with
// the occupied orbitals beside it on the same energy axis (ionization energy downwards, so that the levels stand
// in the order of the orbital diagram). Controls: molecule, band, photon source, resolution, zoom on the band.
import { LAMPS, checkPesSpectrum, character, intensity, lines, shift, strongest, vertical, type Lamp, type PesBand, type PesSpectrumData } from '../pes-spectrum.ts';
import { pretty } from '../orbital-names.ts';
import { dict } from '../../i18n/local.ts';
import { esc } from '../../dom.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    mol: '分子', band: '谱带', lamp: '光源', fwhm: '分辨率（半高全宽，eV）', zoom: '放大所选谱带', he1: 'He I（21.1 eV）', he2: 'He II（40.8 eV）',
    axis: '电离能（eV）', int: '强度', mos: '占据轨道', aria: '{m} 的光电子能谱，左边是占据的分子轨道；所选谱带来自 {o}',
    cOrb: '轨道', cState: '离子的状态', cAd: '绝热（eV）', cVert: '垂直（eV）', cW: '波数变化', note: '点表格中的一行可以选中谱带。',
    line: '所选谱带来自 {o}，离子处于 {s} 态。绝热电离能 {a} eV，垂直电离能约 {v} eV。', ke: '用 {l} 光源时，最强处的光电子动能约 {k} eV。', out: '光子能量只有 {h} eV，打不出这个轨道的电子；请换成 He II。',
    many: '最强的是 v′ = {n} 的峰：离子的平衡构型与分子差别较大。', one: '最强的是第一条峰（v′ = 0）：电离前后构型接近。',
    b: '振动波数从 {x} 降到 {y} cm⁻¹，键变弱，所以这个电子起成键作用。', n: '振动波数从 {x} 变为 {y} cm⁻¹，变化不到一成，所以这个电子接近非键。', a: '振动波数从 {x} 升到 {y} cm⁻¹，键变强，所以这个电子起反键作用。',
    res: '当前分辨率能分开振动峰。', unres: '当前分辨率分不开振动峰，只看到一个宽峰。', legend: '红色：所选谱带。虚线把轨道与谱带的重心相连。', koop: '把谱带位置当作轨道能量，用的是 Koopmans 近似。', koopO: '这是开壳层分子，Koopmans 近似不能直接用。', missing: '{o} 没有画出：{w}。',
  },
  en: {
    mol: 'Molecule', band: 'Band', lamp: 'Light source', fwhm: 'Resolution (FWHM, eV)', zoom: 'Zoom on the band', he1: 'He I (21.1 eV)', he2: 'He II (40.8 eV)',
    axis: 'Ionization energy (eV)', int: 'Intensity', mos: 'Occupied orbitals', aria: 'Photoelectron spectrum of {m} with the occupied molecular orbitals on the left; the selected band comes from {o}',
    cOrb: 'Orbital', cState: 'State of the ion', cAd: 'Adiabatic (eV)', cVert: 'Vertical (eV)', cW: 'Wavenumber', note: 'Click a row to select its band.',
    line: 'The selected band comes from {o}; the ion is left in the state {s}. Adiabatic ionization energy {a} eV, vertical about {v} eV.', ke: 'With {l} the photoelectrons at the maximum have a kinetic energy of about {k} eV.', out: 'The photon energy is only {h} eV and cannot remove an electron from this orbital; switch to He II.',
    many: 'The strongest peak is v′ = {n}: the equilibrium geometry of the ion differs clearly from that of the molecule.', one: 'The first peak (v′ = 0) is the strongest: the geometry hardly changes on ionization.',
    b: 'The vibrational wavenumber falls from {x} to {y} cm⁻¹: the bond is weaker, so this electron is bonding.', n: 'The vibrational wavenumber goes from {x} to {y} cm⁻¹, a change below ten percent, so this electron is nearly non-bonding.', a: 'The vibrational wavenumber rises from {x} to {y} cm⁻¹: the bond is stronger, so this electron is antibonding.',
    res: 'The vibrational peaks are resolved at this resolution.', unres: 'The vibrational peaks are not resolved at this resolution: only a broad band is seen.', legend: 'Red: selected band. Dashed lines connect each orbital with the centre of its band.', koop: 'Reading band positions as orbital energies relies on the Koopmans approximation.', koopO: 'This is an open-shell molecule: the Koopmans approximation does not apply directly.', missing: '{o} is not drawn: {w}.',
  },
  ja: {
    mol: '分子', band: 'バンド', lamp: '光源', fwhm: '分解能（半値全幅、eV）', zoom: '選んだバンドを拡大', he1: 'He I（21.1 eV）', he2: 'He II（40.8 eV）',
    axis: 'イオン化エネルギー（eV）', int: '強度', mos: '占有軌道', aria: '{m} の光電子スペクトル。左は占有分子軌道。選んだバンドは {o} に由来する',
    cOrb: '軌道', cState: 'イオンの状態', cAd: '断熱（eV）', cVert: '垂直（eV）', cW: '波数の変化', note: '表の行をクリックするとバンドを選べる。',
    line: '選んだバンドは {o} に由来し、イオンは {s} 状態になる。断熱イオン化エネルギーは {a} eV、垂直イオン化エネルギーは約 {v} eV。', ke: '{l} を使うと、最も強い位置の光電子の運動エネルギーは約 {k} eV。', out: '光子のエネルギーは {h} eV しかなく、この軌道の電子は放出できない。He II に切り替える。',
    many: '最も強いのは v′ = {n} のピークで、イオンの平衡構造は分子と大きく異なる。', one: '最も強いのは最初のピーク（v′ = 0）で、イオン化の前後で構造はほとんど変わらない。',
    b: '振動波数は {x} から {y} cm⁻¹ に下がり、結合が弱くなる。この電子は結合性である。', n: '振動波数は {x} から {y} cm⁻¹ になり、変化は一割未満なので、この電子はほぼ非結合性である。', a: '振動波数は {x} から {y} cm⁻¹ に上がり、結合が強くなる。この電子は反結合性である。',
    res: 'この分解能では振動ピークが分離する。', unres: 'この分解能では振動ピークは分離せず、幅の広いバンドだけが見える。', legend: '赤：選んだバンド。破線は軌道とバンドの重心を結ぶ。', koop: 'バンドの位置を軌道エネルギーとみなすのは Koopmans の近似による。', koopO: '開殻分子なので Koopmans の近似はそのままでは使えない。', missing: '{o} は描いていない：{w}。',
  },
  fi: {
    mol: 'Molekyyli', band: 'Vyö', lamp: 'Valonlähde', fwhm: 'Erotuskyky (puoliarvoleveys, eV)', zoom: 'Suurenna valittu vyö', he1: 'He I (21,1 eV)', he2: 'He II (40,8 eV)',
    axis: 'Ionisaatioenergia (eV)', int: 'Intensiteetti', mos: 'Miehitetyt orbitaalit', aria: '{m}: fotoelektronispektri, vasemmalla miehitetyt molekyyliorbitaalit; valittu vyö on peräisin orbitaalista {o}',
    cOrb: 'Orbitaali', cState: 'Ionin tila', cAd: 'Adiabaattinen (eV)', cVert: 'Vertikaalinen (eV)', cW: 'Aaltoluku', note: 'Valitse vyö napsauttamalla taulukon riviä.',
    line: 'Valittu vyö on peräisin orbitaalista {o}; ioni jää tilaan {s}. Adiabaattinen ionisaatioenergia on {a} eV ja vertikaalinen noin {v} eV.', ke: 'Lähteellä {l} fotoelektronien liike-energia maksimissa on noin {k} eV.', out: 'Fotonin energia on vain {h} eV eikä riitä irrottamaan elektronia tästä orbitaalista; vaihda lähteeksi He II.',
    many: 'Voimakkain piikki on v′ = {n}: ionin tasapainogeometria poikkeaa selvästi molekyylin geometriasta.', one: 'Ensimmäinen piikki (v′ = 0) on voimakkain: geometria tuskin muuttuu ionisaatiossa.',
    b: 'Värähtelyn aaltoluku laskee arvosta {x} arvoon {y} cm⁻¹: sidos heikkenee, joten elektroni on sitova.', n: 'Värähtelyn aaltoluku muuttuu arvosta {x} arvoon {y} cm⁻¹ eli alle kymmenen prosenttia, joten elektroni on lähes sitomaton.', a: 'Värähtelyn aaltoluku nousee arvosta {x} arvoon {y} cm⁻¹: sidos vahvistuu, joten elektroni on hajottava.',
    res: 'Värähtelypiikit erottuvat tällä erotuskyvyllä.', unres: 'Värähtelypiikit eivät erotu tällä erotuskyvyllä: näkyy vain leveä vyö.', legend: 'Punainen: valittu vyö. Katkoviivat yhdistävät orbitaalin ja vyön painopisteen.', koop: 'Vyön paikan tulkinta orbitaalienergiaksi perustuu Koopmansin approksimaatioon.', koopO: 'Molekyyli on avokuorinen: Koopmansin approksimaatio ei päde suoraan.', missing: '{o} puuttuu kuvasta: {w}.',
  },
});

const INK = '#17202a';
const MUTED = '#5a6673';
const RED = '#b02a21';
const FONT = '"Segoe UI", system-ui, sans-serif';
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const D = item.data as PesSpectrumData;
  const problems = checkPesSpectrum(D);
  if (problems.length) throw new Error(problems.join('; '));
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { mol: D.molecules[0].id, band: D.molecules[0].bands[0].id, lamp: 'HeI' as Lamp, fwhm: D.fwhm[2], zoom: false };
  const mol = () => D.molecules.find((m) => m.id === v.mol) ?? D.molecules[0];
  const band = () => mol().bands.find((b) => b.id === v.band) ?? mol().bands[0];
  const hv = () => LAMPS[v.lamp];

  const constrain = (p: ParamValues): ParamValues => {
    const m = D.molecules.find((x) => x.id === p.mol) ?? D.molecules[0];
    return {
      mol: m.id,
      band: m.bands.some((b) => b.id === p.band) ? p.band : m.bands[0].id,
      lamp: p.lamp === 'HeII' ? 'HeII' : 'HeI',
      fwhm: Math.min(D.fwhm[1], Math.max(D.fwhm[0], num(p.fwhm, D.fwhm[2]))),
      zoom: p.zoom === true,
    };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const m = D.molecules.find((x) => x.id === p.mol) ?? D.molecules[0];
    return [
      { id: 'mol', label: T('mol'), type: 'select', options: D.molecules.map((x) => ({ value: x.id, label: x.name })) },
      { id: 'band', label: T('band'), type: 'select', options: m.bands.map((b) => ({ value: b.id, label: `${pretty(b.orbital)} → ${b.state}` })) },
      { id: 'lamp', label: T('lamp'), type: 'select', options: [{ value: 'HeI', label: T('he1') }, { value: 'HeII', label: T('he2') }] },
      { id: 'fwhm', label: T('fwhm'), type: 'range', min: D.fwhm[0], max: D.fwhm[1], step: 0.01 },
      { id: 'zoom', label: T('zoom'), type: 'toggle' },
    ];
  };

  /** energy window */
  const range = (): [number, number] => {
    const m = mol();
    if (v.zoom) {
      const l = lines(m, band()).filter((x) => x.I > 0.004);
      const w = 3 * Math.hypot(v.fwhm, band().width ?? 0) * 0.6 + 0.15;
      return [l[0].E - w, l[l.length - 1].E + w];
    }
    return [Math.min(...m.bands.map((b) => b.ie)) - 0.8, v.lamp === 'HeII' ? 41 : 21.3];
  };

  const draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(300, host.clientWidth || 640);
    const H = Math.max(300, host.clientHeight || 480);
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
    const m = mol();
    const sel = band();
    const [e0, e1] = range();
    const y0 = 118;
    const y1 = H - 62;
    const narrow = W < 520;
    const xo = narrow ? 44 : 90; // centre of the orbital column
    const xa = narrow ? 128 : 220; // energy axis = zero intensity
    const x1 = W - (narrow ? 12 : 36);
    const Y = (e: number) => y0 + ((e - e0) / (e1 - e0)) * (y1 - y0);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'left';
    ctx.fillText(T('mos'), 8, y0 - 16);
    ctx.textAlign = 'right';
    ctx.fillText(`${T('int')} →`, x1, y0 - 16);
    ctx.textAlign = 'left';
    ctx.fillText(T('axis'), xa - 34, y1 + 18);
    // axis with ticks
    ctx.strokeStyle = '#8b97a3';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xa, y0);
    ctx.lineTo(xa, y1);
    ctx.stroke();
    const step = [0.1, 0.2, 0.5, 1, 2, 5].find((s) => ((y1 - y0) * s) / (e1 - e0) > 26) ?? 5;
    ctx.textAlign = 'right';
    for (let e = Math.ceil(e0 / step - 1e-9) * step; e <= e1 + 1e-9; e += step) {
      ctx.strokeStyle = '#e1e7ed';
      ctx.beginPath();
      ctx.moveTo(xa - 4, Y(e));
      ctx.lineTo(x1, Y(e));
      ctx.stroke();
      ctx.fillStyle = MUTED;
      ctx.fillText(step < 1 ? e.toFixed(1) : e.toFixed(0), xa - 7, Y(e));
    }
    // spectrum; sampled finely enough for the narrowest line
    const n = Math.min(9000, Math.max(1200, Math.ceil(((e1 - e0) / v.fwhm) * 7)));
    const E = Array.from({ length: n + 1 }, (_, i) => e0 + ((e1 - e0) * i) / n);
    const all = E.map((e) => intensity(m, v.fwhm, hv(), e));
    const one = E.map((e) => intensity(m, v.fwhm, hv(), e, sel.id));
    const max = Math.max(...all, 1e-9);
    const X = (q: number) => xa + (q / max) * (x1 - xa - 12);
    const path = (q: number[]) => { ctx.beginPath(); q.forEach((s, i) => (i ? ctx.lineTo(X(s), Y(E[i])) : ctx.moveTo(X(s), Y(E[i])))); };
    path(all);
    ctx.lineTo(xa, y1);
    ctx.lineTo(xa, y0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(21,94,122,0.10)';
    ctx.fill();
    path(all);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (Math.max(...one) > 1e-6) {
      ctx.beginPath();
      let down = false;
      one.forEach((q, i) => {
        const on = q > max * 0.002;
        if (on) { if (down) ctx.lineTo(X(q), Y(E[i])); else ctx.moveTo(X(q), Y(E[i])); }
        down = on;
      });
      ctx.strokeStyle = RED;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // photon energy limit
    if (hv() < e1 && !v.zoom) {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = MUTED;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xa, Y(hv()));
      ctx.lineTo(x1, Y(hv()));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = MUTED;
      ctx.fillText('hν', x1, Y(hv()) - 8);
    }
    // orbitals: one level per band, labels kept apart
    const shown = m.bands.map((b) => ({ b, e: vertical(lines(m, b)) })).filter((q) => q.e <= e1 && q.e >= e0).sort((a, b) => a.e - b.e);
    let last = -99;
    ctx.font = `13px ${FONT}`;
    for (const { b, e } of shown) {
      const on = b.id === sel.id;
      const y = Y(e);
      const deg = /π|e/.test(b.orbital) ? 2 : 1;
      ctx.strokeStyle = on ? RED : INK;
      ctx.lineWidth = on ? 3 : 2;
      for (let i = 0; i < deg; i++) {
        const x = xo + (i - (deg - 1) / 2) * 20;
        ctx.beginPath();
        ctx.moveTo(x - 8, y);
        ctx.lineTo(x + 8, y);
        ctx.stroke();
      }
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.strokeStyle = on ? RED : '#9aa5b0';
      ctx.beginPath();
      ctx.moveTo(xo + (deg === 2 ? 21 : 11), y);
      ctx.lineTo(xa - 30, y);
      ctx.stroke();
      ctx.setLineDash([]);
      const ty = Math.max(y - 11, last + 15);
      last = ty;
      ctx.fillStyle = on ? RED : INK;
      ctx.textAlign = 'center';
      ctx.fillText(pretty(b.orbital), xo, ty);
    }
    // state of the ion at the strongest line of each visible band
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'right';
    let lastY = -99;
    for (const { b } of shown) {
      const s = strongest(lines(m, b));
      if (s.E > hv() || s.E < e0 || s.E > e1) continue;
      const y = Math.max(Y(s.E) - 11, lastY + 15);
      lastY = y;
      ctx.strokeStyle = '#f7f9fb';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeText(b.state, x1, y);
      ctx.fillStyle = b.id === sel.id ? RED : MUTED;
      ctx.fillText(b.state, x1, y);
    }
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const change = (b: PesBand) => { const s = shift(mol(), b); return s === undefined ? '—' : `${s < 0 ? '−' : '+'}${Math.abs(s * 100).toFixed(0)}%`; };
  const sideHtml = () => {
    const m = mol();
    side.innerHTML = `<table class="ktab"><thead><tr>${(['cOrb', 'cState', 'cAd', 'cVert', 'cW'] as const).map((k) => `<th>${esc(T(k))}</th>`).join('')}</tr></thead><tbody>${m.bands
      .map((b) => `<tr data-b="${b.id}"${b.id === v.band ? ' class="cur"' : ''} style="cursor:pointer"><td>${esc(pretty(b.orbital))}</td><td>${esc(b.state)}</td><td>${b.ie.toFixed(2)}</td><td>${vertical(lines(m, b)).toFixed(1)}</td><td>${change(b)}</td></tr>`)
      .join('')}</tbody></table><p class="note">${esc(T('note'))}</p>`;
  };
  // the page's own control does the change (it is also the keyboard way)
  const pick = (e: Event) => {
    const r = (e.target as Element).closest<HTMLElement>('[data-b]');
    const sel = document.querySelector<HTMLSelectElement>('.kparams [data-p="band"]');
    if (!r || !sel) return;
    sel.value = r.dataset.b!;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
  };
  side.addEventListener('click', pick);

  return {
    params,
    constrain,
    set: async (p: ParamValues) => {
      v = constrain(p) as typeof v;
      draw();
      sideHtml();
      cv.setAttribute('aria-label', T('aria', { m: mol().name, o: pretty(band().orbital) }));
    },
    conclusion: () => {
      const m = mol();
      const b = band();
      const l = lines(m, b);
      const top = strongest(l);
      const out = [T('line', { o: pretty(b.orbital), s: b.state, a: b.ie.toFixed(2), v: vertical(l).toFixed(1) })];
      if (b.ie > hv()) out.push(T('out', { h: hv() }));
      else {
        out.push(T('ke', { l: v.lamp === 'HeI' ? 'He I' : 'He II', k: (hv() - top.E).toFixed(1) }));
        if (b.w) {
          out.push(top.v ? T('many', { n: top.v }) : T('one'));
          out.push(T(Math.hypot(v.fwhm, b.width ?? 0) < (0.8 * b.w) / 8065.544 ? 'res' : 'unres'));
        }
      }
      const s = shift(m, b);
      if (s !== undefined) out.push(T(character(s), { x: Math.round(m.w0!), y: Math.round(b.w!) }));
      out.push(b.note, m.note, T(m.openShell ? 'koopO' : 'koop'));
      for (const q of m.missing ?? []) out.push(T('missing', { o: pretty(q.orbital), w: q.why }));
      return out.join(' ');
    },
    hint: () => '',
    legend: () => `<div>${esc(T('legend'))}</div>`,
    canvas: () => cv,
    debug: () => {
      const l = lines(mol(), band());
      return { ...v, ie: band().ie, vertical: vertical(l), vmax: strongest(l).v, hv: hv(), peak: intensity(mol(), v.fwhm, hv(), strongest(l).E) };
    },
    destroy() {
      ro.disconnect();
      side.removeEventListener('click', pick);
      cv.remove();
      side.innerHTML = '';
    },
  };
}
