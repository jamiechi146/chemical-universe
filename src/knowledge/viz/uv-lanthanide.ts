// "lanthanide" mode of uv-vis-spectrum (../lanthanide.ts). Canvas: f–f absorption bands of an Ln³⁺ aqua ion, visible
// range and computed colour of the solution. Side panel: filling of the 4f orbitals and ground term, magnetic moment
// along the series (g√(J(J+1)), van Vleck at T, measured), levels of the ground multiplet with their populations.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { absorbance, asBands, checkLanthanide, ground, half, multiplet, populations, spinOnlyOf, termText, vanVleckMoment, type LanthanideData } from '../lanthanide.ts';
import { colourOf, epsAt, hueName, nmOf, transmitted } from '../uvvis.ts';
import type { ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, FONT, GRID, INK, LINE, MUTED, num, plotCanvas, RED, setControl, tickValues } from './plot2d.ts';

const T = dict({
  zh: {
    ion: '离子', w: 'f–f 谱带半高宽 / cm⁻¹', cl: '浓度 × 光程 / mol L⁻¹ cm', T: '温度 / K（磁矩）', dd: '叠加 d–d 谱带作对比', unit: '横坐标', nm: '波长', cm: '波数',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axNm: '波长 λ / nm', axCm: '波数 / cm⁻¹', seen: '透过的光', legF: 'f–f 谱带', legFd: '4f → 5d 谱带（带宽为示意）', legDd: 'd–d 谱带：{l}', off: '最高的 4f → 5d 谱带超出纵坐标：ε = {e}',
    box: '4f 轨道的填充，m_l 从 +3 到 −3', chart: 'Ln³⁺ 的有效磁矩（μ_B）随 4f 电子数的变化', calc: 'g_J√(J(J+1))', vv: 'van Vleck，{t} K', obs: '实测，295 K', so: '只算自旋', xn: '4f 电子数 n（点一下切换离子）',
    level: '能级', energy: '能量 / cm⁻¹', pop: '{t} K 时的份额', meas: '能量为实测值。', land: '能量由自旋–轨道常数按 Landé 间隔规则算出。', band: '跃迁到', pos: '位置', src: '谱带出处：', msrc: '磁矩出处：', hot: '从第一激发能级出发', fd: '4f → 5d',
    c1: '{i}（4f{n}）：S = {s}，L = {l}，J = {j}，基态是 {t}。', c2: 'g_J = {g}，g_J√(J(J+1)) = {m} μ_B。', c20: 'J = 0，所以一级磁矩为 0。', c3: '{k} K 时 van Vleck 公式给出 {v} μ_B，295 K 的实测值是 {o} μ_B。', c30: '{k} K 时 van Vleck 公式给出 {v} μ_B；没有三价离子的实测值。', none: '在可见区没有明显的 f–f 吸收，溶液无色。', col: '按图中的谱带和当前浓度，溶液呈{h}。', pale: '按图中的谱带和当前浓度，颜色浅到看不出来。', aria: '{i} 水合离子的吸收光谱',
    red: '红色', orange: '橙色', yellow: '黄色', yellowGreen: '黄绿色', green: '绿色', cyan: '青色', blue: '蓝色', violet: '蓝紫色', purple: '紫色', pink: '粉红色', dark: '黑色',
  },
  en: {
    ion: 'Ion', w: 'Width of the f–f bands / cm⁻¹', cl: 'Concentration × path / mol L⁻¹ cm', T: 'Temperature / K (moment)', dd: 'Add a d–d band to compare', unit: 'Horizontal axis', nm: 'wavelength', cm: 'wavenumber',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axNm: 'Wavelength λ / nm', axCm: 'Wavenumber / cm⁻¹', seen: 'transmitted light', legF: 'f–f bands', legFd: '4f → 5d bands (width illustrative)', legDd: 'd–d band: {l}', off: 'The highest 4f → 5d band lies above the axis: ε = {e}',
    box: 'Filling of the 4f orbitals, m_l from +3 to −3', chart: 'Effective moment (μ_B) of Ln³⁺ against the number of 4f electrons', calc: 'g_J√(J(J+1))', vv: 'van Vleck, {t} K', obs: 'measured, 295 K', so: 'spin only', xn: 'number of 4f electrons n (click to change the ion)',
    level: 'Level', energy: 'Energy / cm⁻¹', pop: 'Share at {t} K', meas: 'Measured energies.', land: 'Energies from the spin–orbit constant with the Landé interval rule.', band: 'Transition to', pos: 'Position', src: 'Bands: ', msrc: 'Moments: ', hot: 'from the first excited level', fd: '4f → 5d',
    c1: '{i} (4f{n}): S = {s}, L = {l}, J = {j}; the ground state is {t}.', c2: 'g_J = {g}, g_J√(J(J+1)) = {m} μ_B.', c20: 'J = 0, so the first-order moment is 0.', c3: 'At {k} K the van Vleck equation gives {v} μ_B; measured at 295 K: {o} μ_B.', c30: 'At {k} K the van Vleck equation gives {v} μ_B; there is no measured value for the trivalent ion.', none: 'There is no marked f–f absorption in the visible range; the solution is colourless.', col: 'With the bands drawn and this concentration the solution looks {h}.', pale: 'With the bands drawn and this concentration the colour is too pale to notice.', aria: 'Absorption spectrum of the aqua ion {i}',
    red: 'red', orange: 'orange', yellow: 'yellow', yellowGreen: 'yellow-green', green: 'green', cyan: 'cyan', blue: 'blue', violet: 'violet', purple: 'purple', pink: 'pink', dark: 'black',
  },
  ja: {
    ion: 'イオン', w: 'f–f バンドの半値全幅 / cm⁻¹', cl: '濃度 × 光路長 / mol L⁻¹ cm', T: '温度 / K（磁気モーメント）', dd: '比較のため d–d バンドを重ねる', unit: '横軸', nm: '波長', cm: '波数',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axNm: '波長 λ / nm', axCm: '波数 / cm⁻¹', seen: '透過光', legF: 'f–f バンド', legFd: '4f → 5d バンド（幅は例示）', legDd: 'd–d バンド：{l}', off: '最も強い 4f → 5d バンドは縦軸の範囲外：ε = {e}',
    box: '4f 軌道の占有、m_l は +3 から −3', chart: 'Ln³⁺ の有効磁気モーメント（μ_B）と 4f 電子数', calc: 'g_J√(J(J+1))', vv: 'van Vleck、{t} K', obs: '実測、295 K', so: 'スピンのみ', xn: '4f 電子数 n（クリックでイオンを変更）',
    level: '準位', energy: 'エネルギー / cm⁻¹', pop: '{t} K での割合', meas: 'エネルギーは実測値。', land: 'エネルギーはスピン軌道定数から Landé の間隔則で計算。', band: '遷移先', pos: '位置', src: 'バンドの出典：', msrc: 'モーメントの出典：', hot: '第一励起準位から', fd: '4f → 5d',
    c1: '{i}（4f{n}）：S = {s}、L = {l}、J = {j}、基底状態は {t}。', c2: 'g_J = {g}、g_J√(J(J+1)) = {m} μ_B。', c20: 'J = 0 なので一次のモーメントは 0。', c3: '{k} K で van Vleck の式は {v} μ_B、295 K の実測値は {o} μ_B。', c30: '{k} K で van Vleck の式は {v} μ_B。三価イオンの実測値はない。', none: '可視域に目立つ f–f 吸収はなく、溶液は無色。', col: '図のバンドと現在の濃度では、溶液は{h}に見える。', pale: '図のバンドと現在の濃度では、色は薄くて分からない。', aria: '{i} 水和イオンの吸収スペクトル',
    red: '赤色', orange: '橙色', yellow: '黄色', yellowGreen: '黄緑色', green: '緑色', cyan: 'シアン', blue: '青色', violet: '青紫色', purple: '紫色', pink: 'ピンク色', dark: '黒色',
  },
  fi: {
    ion: 'Ioni', w: 'f–f-vöiden puoliarvoleveys / cm⁻¹', cl: 'Konsentraatio × matka / mol L⁻¹ cm', T: 'Lämpötila / K (momentti)', dd: 'Lisää d–d-vyö vertailuksi', unit: 'Vaaka-akseli', nm: 'aallonpituus', cm: 'aaltoluku',
    axEps: 'ε / L mol⁻¹ cm⁻¹', axNm: 'Aallonpituus λ / nm', axCm: 'Aaltoluku / cm⁻¹', seen: 'läpäissyt valo', legF: 'f–f-vyöt', legFd: '4f → 5d -vyöt (leveys havainnollistava)', legDd: 'd–d-vyö: {l}', off: 'Voimakkain 4f → 5d -vyö jää asteikon yläpuolelle: ε = {e}',
    box: '4f-orbitaalien täyttö, m_l +3:sta −3:een', chart: 'Ln³⁺-ionien efektiivinen momentti (μ_B) 4f-elektronien määrän funktiona', calc: 'g_J√(J(J+1))', vv: 'van Vleck, {t} K', obs: 'mitattu, 295 K', so: 'vain spin', xn: '4f-elektronien määrä n (vaihda ionia napsauttamalla)',
    level: 'Taso', energy: 'Energia / cm⁻¹', pop: 'Osuus, {t} K', meas: 'Mitatut energiat.', land: 'Energiat spin–ratavakiosta Landén välisäännöllä.', band: 'Siirtymä tasolle', pos: 'Paikka', src: 'Vyöt: ', msrc: 'Momentit: ', hot: 'ensimmäiseltä virittyneeltä tasolta', fd: '4f → 5d',
    c1: '{i} (4f{n}): S = {s}, L = {l}, J = {j}; perustila on {t}.', c2: 'g_J = {g}, g_J√(J(J+1)) = {m} μ_B.', c20: 'J = 0, joten ensimmäisen kertaluvun momentti on 0.', c3: 'Lämpötilassa {k} K van Vleckin yhtälö antaa {v} μ_B; mitattu 295 K:ssa {o} μ_B.', c30: 'Lämpötilassa {k} K van Vleckin yhtälö antaa {v} μ_B; kolmenarvoiselle ionille ei ole mitattua arvoa.', none: 'Näkyvällä alueella ei ole selvää f–f-absorptiota; liuos on väritön.', col: 'Piirretyillä vöillä ja tällä konsentraatiolla liuoksen väri on {h}.', pale: 'Piirretyillä vöillä ja tällä konsentraatiolla väri on liian vaalea erottuakseen.', aria: 'Akvaionin {i} absorptiospektri',
    red: 'punainen', orange: 'oranssi', yellow: 'keltainen', yellowGreen: 'kellanvihreä', green: 'vihreä', cyan: 'syaani', blue: 'sininen', violet: 'sinivioletti', purple: 'purppura', pink: 'vaaleanpunainen', dark: 'musta',
  },
});

const DD = '#8a5200';
const FD = '#6a4c93';
const L0 = 220;
const L1 = 1340;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).replace(/\d/g, (d) => SUP[+d]);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function lanthanideView(host: HTMLElement, side: HTMLElement, D: LanthanideData): VizInstance {
  const bad = checkLanthanide(D);
  if (bad.length) throw new Error(bad.join('; '));
  const pc = plotCanvas(host);
  let v = { ion: D.ions[0].id, w: 400, cl: 0.3, T: 295, dd: false, unit: 'nm' };
  const ion = () => D.ions.find((i) => i.id === v.ion) ?? D.ions[0];

  const constrain = (p: ParamValues): ParamValues => {
    const n = (x: unknown, d: number, a: number, b: number) => clamp(typeof x === 'number' && Number.isFinite(x) ? x : d, a, b);
    return { ion: D.ions.some((i) => i.id === p.ion) ? p.ion : D.ions[0].id, w: n(p.w, 400, 100, 1000), cl: n(p.cl, 0.3, 0.05, 2), T: n(p.T, 295, 5, 600), dd: p.dd === true, unit: p.unit === 'cm' ? 'cm' : 'nm' };
  };
  const params = (): ParamSpec[] => [
    { id: 'ion', label: T('ion'), type: 'select', options: D.ions.map((i) => ({ value: i.id, label: `${i.el}³⁺ · 4f${sup(i.n)}` })) },
    { id: 'w', label: T('w'), type: 'int', min: 100, max: 1000, step: 20 },
    { id: 'cl', label: T('cl'), type: 'range', min: 0.05, max: 2, step: 0.05 },
    { id: 'T', label: T('T'), type: 'int', min: 5, max: 600, step: 5 },
    { id: 'dd', label: T('dd'), type: 'toggle' },
    { id: 'unit', label: T('unit'), type: 'select', options: [{ value: 'nm', label: T('nm') }, { value: 'cm', label: T('cm') }] },
  ];
  /** colour of the solution; bands of ligands or of the 4f → 5d kind lie in the ultraviolet */
  const colour = () => transmitted(absorbance(ion(), v.w, v.cl));

  const draw = () => {
    const { W, H, narrow } = pc.begin();
    const { ctx } = pc;
    const i = ion();
    const B = asBands(i);
    const nmAxis = v.unit === 'nm';
    const [x0, x1, y0, y1] = [narrow ? 46 : 70, W - (narrow ? 12 : 36), narrow ? 116 : 128, H - (narrow ? 118 : 104)];
    const [n0, n1] = [1e7 / L1, 1e7 / L0];
    const X = (nm: number) => x0 + (nmAxis ? (nm - L0) / (L1 - L0) : (1e7 / nm - n0) / (n1 - n0)) * (x1 - x0);
    const at = (px: number) => { const f = (px - x0) / (x1 - x0); return nmAxis ? L0 + f * (L1 - L0) : 1e7 / (n0 + f * (n1 - n0)); };
    const total = (nm: number) => epsAt(B, nmOf(nm), v.w);
    const dd = (nm: number) => epsAt([D.dd], nmOf(nm), v.w);
    const ff = B.filter((_, k) => !i.bands[k].fd);
    const top = Math.max(0.05, ...ff.map((b) => total(nmOf(b.nu))), v.dd ? D.dd.eps : 0, ...(ff.length ? [] : B.map((b) => b.eps))) * 1.18;
    const Y = (e: number) => y1 - Math.min(1.02, e / top) * (y1 - y0);
    const [va, vb] = [X(380), X(740)].sort((a, b) => a - b);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(va, y0, vb - va, y1 - y0);
    ctx.font = `12px ${FONT}`;
    ctx.lineWidth = 1;
    for (const t of tickValues(0, top, 5)) {
      ctx.strokeStyle = GRID;
      ctx.beginPath(); ctx.moveTo(x0, Y(t)); ctx.lineTo(x1, Y(t)); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.textAlign = 'right';
      ctx.fillText(num(t, top < 0.5 ? 2 : top < 5 ? 1 : 0), x0 - 6, Y(t));
    }
    for (let px = va; px < vb; px++) {
      const l = at(px);
      const c = colourOf((q) => Math.exp(-(((q - l) / 7) ** 2)), true).rgb;
      const f = clamp(Math.min((l - 370) / 50, (760 - l) / 90), 0.15, 1);
      ctx.fillStyle = `rgb(${c.map((q) => Math.round(q * f)).join(',')})`;
      ctx.fillRect(px, y1 + 2, 1.5, 8);
    }
    ctx.textAlign = 'center';
    for (const t of nmAxis ? tickValues(L0, L1, narrow ? 4 : 10) : tickValues(n0, n1, narrow ? 4 : 8)) {
      const px = X(nmAxis ? t : 1e7 / t);
      ctx.strokeStyle = LINE;
      ctx.beginPath(); ctx.moveTo(px, y1 + 10); ctx.lineTo(px, y1 + 15); ctx.stroke();
      ctx.fillStyle = MUTED;
      ctx.fillText(num(t), clamp(px, x0 + 8, x1 - 14), y1 + 24);
    }
    ctx.strokeStyle = MUTED;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.fillText(T(nmAxis ? 'axNm' : 'axCm'), (x0 + x1) / 2, y1 + 42);
    ctx.textAlign = 'left';
    ctx.fillText(T('axEps'), 8, y0 - 14);
    const plot = (g: (nm: number) => number, color: string, lw: number, dash: number[] = []) => {
      ctx.save();
      ctx.beginPath(); ctx.rect(x0, y0 - 2, x1 - x0, y1 - y0 + 3); ctx.clip();
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash);
      ctx.beginPath();
      const dx = narrow ? 0.1 : 0.2; // narrow bands: a coarse step would cut the peaks
      for (let px = x0; px <= x1; px += dx) { const y = Y(g(at(px))); px === x0 ? ctx.moveTo(px, y) : ctx.lineTo(px, y); }
      ctx.stroke();
      ctx.restore();
    };
    const fdB = B.filter((_, k) => i.bands[k].fd);
    if (fdB.length) plot((nm) => epsAt(fdB, nmOf(nm), v.w), FD, 1.8, [5, 3]);
    if (v.dd) plot(dd, DD, 1.8, [6, 4]);
    plot(total, ACCENT, 2);
    // labels of the strongest bands, as many as fit without touching each other
    const put: [number, number, number, number][] = [];
    ctx.lineJoin = 'round';
    for (const b of [...i.bands].sort((p, q) => q.eps - p.eps)) {
      if (b.fd && b.eps > top) continue;
      const lines = [`${num(b.nm)} nm`, b.to];
      ctx.font = `12px ${FONT}`;
      const tw = Math.max(...lines.map((s) => ctx.measureText(s).width)) + 6;
      const cx = clamp(X(b.nm), x0 + tw / 2 + 2, x1 - tw / 2);
      const base = Y(total(b.nm)) - 8;
      for (const up of [0, 16, 32]) {
        const y = base - up;
        const box: [number, number, number, number] = [cx - tw / 2, y - 26, cx + tw / 2, y + 4];
        if (y - 30 < y0 - 34 || put.some((q) => box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1])) continue;
        put.push(box);
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#f7f9fb'; ctx.lineWidth = 3; ctx.fillStyle = b.fd ? FD : b.hot ? RED : ACCENT;
        lines.forEach((s, k) => { ctx.strokeText(s, cx, y - 16 + 13 * k); ctx.fillText(s, cx, y - 16 + 13 * k); });
        break;
      }
    }
    const over = Math.max(0, ...fdB.map((b) => b.eps));
    ctx.textAlign = 'left';
    ctx.font = `12px ${FONT}`;
    if (over > top) { ctx.fillStyle = FD; ctx.fillText(T('off', { e: num(over) }), narrow ? 8 : x0 + 130, narrow ? y0 - 32 : y0 - 14); }
    // colour of the solution
    const sy = y1 + 58;
    ctx.fillStyle = colour().css;
    ctx.fillRect(x0, sy, 120, 26);
    ctx.strokeStyle = MUTED; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, sy + 0.5, 119, 25);
    ctx.fillStyle = INK;
    ctx.fillText(T('seen'), x0 + 128, sy + 13);
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  /* ---------- side panel ---------- */
  const boxes = () => {
    const f = ground(ion().n).fill;
    const cell = (ml: number, k: number) => {
      const x = 30 + k * 38;
      const ar = (up: boolean) => { const cx = x + (up ? 11 : 23); return `<path d="M${cx} ${up ? 40 : 22}V${up ? 24 : 38}" stroke="${RED}" stroke-width="1.6"/><path d="M${cx} ${up ? 20 : 42}l-3.4 ${up ? 6 : -6}h6.8z" fill="${RED}"/>`; };
      return `<rect x="${x}" y="16" width="34" height="30" fill="#fff" stroke="${MUTED}"/>${f.filter((e) => e.ml === ml).map((e) => ar(e.up)).join('')}<text x="${x + 17}" y="60" text-anchor="middle" font-size="11" fill="${MUTED}">${ml > 0 ? '+' : ml < 0 ? '−' : ''}${Math.abs(ml)}</text>`;
    };
    return `<svg viewBox="0 0 320 68" role="img" aria-label="${esc(T('box'))}">${[3, 2, 1, 0, -1, -2, -3].map(cell).join('')}</svg><p class="kfig">${esc(T('box'))}</p>`;
  };
  const chart = () => {
    const [W, H, a, b, c, d] = [340, 236, 28, 330, 14, 176];
    const X = (n: number) => a + 12 + ((n - 1) / 12) * (b - a - 20);
    const Y = (m: number) => d - (m / 11.5) * (d - c);
    const line = (g: (n: number) => number) => D.ions.map((i, k) => `${k ? 'L' : 'M'}${X(i.n).toFixed(1)} ${Y(g(i.n)).toFixed(1)}`).join('');
    const pts = D.ions.map((i) => {
      const on = i.id === v.ion;
      const m = vanVleckMoment(i, v.T);
      const obs = i.mu ? `<line x1="${X(i.n)}" x2="${X(i.n)}" y1="${Y(i.mu[1]) - 2}" y2="${Y(i.mu[0]) + 2}" stroke="${RED}" stroke-width="5" stroke-linecap="round" opacity=".55"/>` : '';
      return `<g data-ion="${i.id}" style="cursor:pointer"><rect x="${X(i.n) - 11}" y="${c}" width="22" height="${d - c + 18}" fill="${on ? '#155e7a' : '#fff'}" fill-opacity="${on ? 0.12 : 0}"/>${obs}<circle cx="${X(i.n)}" cy="${Y(m)}" r="3.6" fill="#fff" stroke="${ACCENT}" stroke-width="2"/><text x="${X(i.n)}" y="${d + 13}" text-anchor="middle" font-size="11" fill="${on ? INK : MUTED}"${on ? ' font-weight="700"' : ''}>${i.el}</text></g>`;
    }).join('');
    const key = [[`<line x1="0" x2="18" y1="0" y2="0" stroke="${ACCENT}" stroke-width="1.8"/>`, T('calc')], [`<circle cx="9" cy="0" r="3.6" fill="#fff" stroke="${ACCENT}" stroke-width="2"/>`, T('vv', { t: v.T })], [`<line x1="9" x2="9" y1="-4" y2="4" stroke="${RED}" stroke-width="5" stroke-linecap="round" opacity=".55"/>`, T('obs')], [`<line x1="0" x2="18" y1="0" y2="0" stroke="${MUTED}" stroke-width="1.4" stroke-dasharray="4 3"/>`, T('so')]];
    return `<svg class="ln-mu" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T('chart'))}">${[0, 2, 4, 6, 8, 10].map((t) => `<line x1="${a}" x2="${b}" y1="${Y(t)}" y2="${Y(t)}" stroke="${GRID}"/><text x="${a - 5}" y="${Y(t) + 4}" text-anchor="end" font-size="11" fill="${MUTED}">${t}</text>`).join('')}<path d="${line(spinOnlyOf)}" fill="none" stroke="${MUTED}" stroke-width="1.4" stroke-dasharray="4 3"/><path d="${line((n) => ground(n).mu)}" fill="none" stroke="${ACCENT}" stroke-width="1.8"/>${pts}${key.map(([g, t], k) => `<g transform="translate(${a + (k % 2) * 160} ${d + 32 + Math.floor(k / 2) * 18})">${g}<text x="24" y="4" font-size="11" fill="${INK}">${esc(t)}</text></g>`).join('')}</svg><p class="kfig">${esc(T('chart'))}。${esc(T('xn'))}</p>`;
  };
  const sideHtml = () => {
    const i = ion();
    const { S, L } = ground(i.n);
    const m = multiplet(i);
    const p = populations(m, v.T);
    side.innerHTML = `${boxes()}${chart()}
      <table class="ktab"><thead><tr><th>${esc(T('level'))}</th><th>${esc(T('energy'))}</th><th>${esc(T('pop', { t: v.T }))}</th></tr></thead><tbody>${m.map((x, k) => `<tr${k ? '' : ' class="cur"'}><td>${termText(S, L, x.J)}</td><td>${num(Math.round(x.E / 10) * 10)}</td><td>${num(100 * p[k], 1)}%</td></tr>`).join('')}</tbody></table>${m.length > 1 ? `<p class="kfig">${esc(i.levels ? T('meas') + D.levelSrc : T('land'))}</p>` : ''}
      ${i.bands.length ? `<table class="ktab"><thead><tr><th>${esc(T('band'))}</th><th>${esc(T('pos'))}</th><th>ε</th></tr></thead><tbody>${i.bands.map((b) => `<tr><td>${esc(b.to)}${b.hot ? `<br><small>${esc(T('hot'))}</small>` : ''}</td><td>${b.nm} nm<br>${num(1e7 / b.nm)} cm⁻¹</td><td>${b.eps}</td></tr>`).join('')}</tbody></table>` : ''}
      <p class="kfig">${esc(T('src') + i.src)}</p><p class="kfig">${esc(T('msrc') + D.muSrc)}</p>`;
  };
  const pick = (e: Event) => { const g = (e.target as Element).closest<SVGGElement>('[data-ion]'); if (g) setControl('ion', g.dataset.ion!); };
  side.addEventListener('click', pick);

  const conclusion = () => {
    const i = ion();
    const g = ground(i.n);
    const out = [T('c1', { i: `${i.el}³⁺`, n: sup(i.n), s: half(g.S), l: g.L, j: half(g.J), t: g.term })];
    out.push(g.J === 0 ? T('c20') : T('c2', { g: num(g.g, 3), m: num(g.mu, 2) }));
    const o = i.mu ? (i.mu[0] === i.mu[1] ? String(i.mu[0]) : i.mu.join('–')) : '';
    out.push(T(i.mu ? 'c3' : 'c30', { k: v.T, v: num(vanVleckMoment(i, v.T), 2), o }));
    if (i.bands.length) {
      const c = colour();
      const h = hueName(c);
      out.push(!i.bands.some((b) => b.nm > 400 && b.nm < 720 && b.eps > 0.1) ? T('none') : h === 'none' || c.C < 3 ? T('pale') : T('col', { h: T(h) }));
    }
    out.push(i.note);
    return out.join(' ');
  };
  return {
    params, constrain, conclusion,
    set: async (p) => { v = { ...v, ...(p as Partial<typeof v>) }; draw(); sideHtml(); pc.cv.setAttribute('aria-label', T('aria', { i: `${ion().el}³⁺` })); },
    canvas: () => pc.cv,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${ACCENT}"></span>${esc(T('legF'))}　<span class="sw" style="background:${FD}"></span>${esc(T('legFd'))}</div><div><span class="sw" style="background:${DD}"></span>${esc(T('legDd', { l: D.dd.label }))}</div>`,
    debug: () => { const i = ion(); const g = ground(i.n); const c = colour(); return { mode: 'lanthanide', ion: i.id, term: g.term, g: g.g, mu: g.mu, vv: vanVleckMoment(i, v.T), rgb: c.rgb, hue: hueName(c), chroma: c.C, bands: i.bands.length }; },
    destroy() {
      ro.disconnect();
      side.removeEventListener('click', pick);
      pc.cv.remove();
      side.innerHTML = '';
    },
  };
}
