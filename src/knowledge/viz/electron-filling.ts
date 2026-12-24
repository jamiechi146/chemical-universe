// Visualization type "electron-filling" (2D canvas): electrons enter the subshells one by one (building-up order,
// Pauli principle, Hund's rule) for any element Z = 1–118 and its ions. The box diagram is computed from
// src/knowledge/aufbau.ts; the vertical order of the levels is the order of filling, not an energy scale.
import { esc } from '../../dom.ts';
import { lang } from '../../i18n/index.ts';
import { dict } from '../../i18n/local.ts';
import { ELEMENTS } from '../../data/tables/elements/elements.generated.ts';
import {
  EXCEPTIONS, ION_EXCEPTIONS, LAST_WITH_DATA, L_NAME, ORDER, atomConf, boxes, cap, cationByRule, chargeRange, conf, confText, electrons, inOrder, name, partial, place, sup, unpaired, unpairedSub, type Conf,
} from '../aufbau.ts';
import { titleBottom } from '../property.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';

const T = dict({
  zh: {
    Z: '原子序数 Z', q: '离子电荷', k: '已填入的电子数', exc: '采用实测排布（含例外）', add: '填入下一个电子', all: '全部填入', clear: '清空',
    aria: '{e} 的轨道填充图：{c}', energy: '填入次序（示意）', last: '红色：刚填入的电子', diff: '虚框：与构造原理的预测不同', order: '自下而上是填入次序，不是能量标度',
    state: '{e}：{c}。框图中有 {u} 个未成对电子。', stateHave: '{e} 已填入 {k} / {n} 个电子：{c}。未成对电子 {u} 个。', none: '还没有填入电子。按“填入下一个电子”开始。', bare: '{e} 没有电子，只剩原子核。',
    first: '第 {k} 个电子进入 {s}：这是一个新的亚层。', hund: '第 {k} 个电子进入 {s} 的空轨道，自旋与前面的电子平行（Hund 规则）。', pair: '第 {k} 个电子进入 {s} 中已有一个电子的轨道，自旋必须相反（Pauli 原理）。',
    qn: '一组可用的量子数：n = {n}，l = {l}，mₗ = {m}，mₛ = {ms}。',
    regular: '排布与构造原理的预测一致。', exception: '例外：构造原理预测 {r}，NIST 的基态是 {c}。', ruleOnly: '现在显示的是构造原理的预测；NIST 的基态是 {c}。', noData: 'NIST 数据库没有这个元素的基态，这里只是构造原理的预测（待核实）。',
    lost: '由原子失去 {q} 个电子：{l}。', gained: '由原子得到 {q} 个电子，进入 {l}。', ns: '先失去最外层的 {s} 电子，而不是最后填入的 {d} 电子。',
    ionExc: '气态离子的基态（NIST）与“先失去最外层电子”的规则不同：规则给出 {r}。', ionRule: '现在只按规则推出；NIST 的基态是 {c}。',
    sub: '亚层', el: '电子', un: '未成对', sep: '、',
  },
  en: {
    Z: 'Atomic number Z', q: 'Charge of the ion', k: 'Electrons placed', exc: 'Observed configuration (with exceptions)', add: 'Add the next electron', all: 'Fill completely', clear: 'Empty',
    aria: 'Orbital box diagram of {e}: {c}', energy: 'order of filling (schematic)', last: 'red: the electron just added', diff: 'dashed: differs from the building-up rule', order: 'bottom to top is the order of filling, not an energy scale',
    state: '{e}: {c}. The box diagram has {u} unpaired electrons.', stateHave: '{e} with {k} of {n} electrons placed: {c}. Unpaired electrons: {u}.', none: 'No electron placed yet. Press “Add the next electron”.', bare: '{e} has no electrons, only the nucleus is left.',
    first: 'Electron {k} enters {s}, a new subshell.', hund: 'Electron {k} enters an empty {s} orbital with its spin parallel to the others (Hund’s rule).', pair: 'Electron {k} enters a {s} orbital that already holds one electron; its spin must be opposite (Pauli principle).',
    qn: 'A possible set of quantum numbers: n = {n}, l = {l}, mₗ = {m}, mₛ = {ms}.',
    regular: 'The configuration agrees with the building-up rule.', exception: 'Exception: the rule predicts {r}, the ground state in NIST is {c}.', ruleOnly: 'Shown is the prediction of the rule; the ground state in NIST is {c}.', noData: 'NIST has no ground state for this element; this is only the prediction of the rule (to be verified).',
    lost: '{q} electrons are removed from the atom: {l}.', gained: '{q} electrons are added to the atom, into {l}.', ns: 'The outer {s} electrons leave first, not the {d} electrons added last.',
    ionExc: 'The ground state of the gaseous ion (NIST) differs from the rule “outermost electrons leave first”, which gives {r}.', ionRule: 'Shown is the result of the rule; the ground state in NIST is {c}.',
    sub: 'Subshell', el: 'Electrons', un: 'Unpaired', sep: ', ',
  },
  ja: {
    Z: '原子番号 Z', q: 'イオンの電荷', k: '入れた電子の数', exc: '実測の配置（例外を含む）', add: '次の電子を入れる', all: 'すべて入れる', clear: '空にする',
    aria: '{e} の軌道図：{c}', energy: '電子が入る順序（模式図）', last: '赤：最後に入れた電子', diff: '破線：構成原理の予測と異なる', order: '下から上は電子が入る順序で、エネルギーの目盛りではない',
    state: '{e}：{c}。軌道図の不対電子は {u} 個です。', stateHave: '{e} に {k} / {n} 個の電子を入れました：{c}。不対電子は {u} 個です。', none: 'まだ電子がありません。「次の電子を入れる」を押してください。', bare: '{e} には電子がなく、原子核だけです。',
    first: '{k} 番目の電子は新しい副殻 {s} に入ります。', hund: '{k} 番目の電子は {s} の空軌道に、スピンを平行にして入ります（Hund の規則）。', pair: '{k} 番目の電子は {s} の電子が 1 個ある軌道に入り、スピンは逆向きです（Pauli の原理）。',
    qn: '可能な量子数の組：n = {n}、l = {l}、mₗ = {m}、mₛ = {ms}。',
    regular: '配置は構成原理の予測と一致します。', exception: '例外：構成原理の予測は {r}、NIST の基底状態は {c} です。', ruleOnly: '表示は構成原理の予測です。NIST の基底状態は {c} です。', noData: 'NIST にこの元素の基底状態がないため、構成原理の予測だけを示します（要確認）。',
    lost: '原子から電子を {q} 個失います：{l}。', gained: '原子に電子が {q} 個加わり、{l} に入ります。', ns: '最後に入った {d} 電子ではなく、最外殻の {s} 電子が先に失われます。',
    ionExc: '気体イオンの基底状態（NIST）は「最外殻から失う」規則と異なります。規則では {r} です。', ionRule: '表示は規則の結果です。NIST の基底状態は {c} です。',
    sub: '副殻', el: '電子', un: '不対', sep: '、',
  },
  fi: {
    Z: 'Järjestysluku Z', q: 'Ionin varaus', k: 'Sijoitetut elektronit', exc: 'Havaittu konfiguraatio (poikkeukset mukana)', add: 'Lisää seuraava elektroni', all: 'Täytä kokonaan', clear: 'Tyhjennä',
    aria: 'Orbitaalikaavio, {e}: {c}', energy: 'täyttymisjärjestys (kaavamainen)', last: 'punainen: viimeksi lisätty elektroni', diff: 'katkoviiva: poikkeaa rakentumisperiaatteesta', order: 'alhaalta ylös on täyttymisjärjestys, ei energia-asteikko',
    state: '{e}: {c}. Kaaviossa on {u} paritonta elektronia.', stateHave: '{e}, sijoitettu {k} / {n} elektronia: {c}. Parittomia elektroneja: {u}.', none: 'Elektroneja ei ole vielä sijoitettu. Paina ”Lisää seuraava elektroni”.', bare: '{e}: ei elektroneja, vain ydin.',
    first: '{k}. elektroni menee uudelle alakuorelle {s}.', hund: '{k}. elektroni menee tyhjälle {s}-orbitaalille, spin samansuuntaisena (Hundin sääntö).', pair: '{k}. elektroni menee {s}-orbitaalille, jolla on jo yksi elektroni; spinin on oltava vastakkainen (Paulin kieltosääntö).',
    qn: 'Eräs mahdollinen kvanttilukujen joukko: n = {n}, l = {l}, mₗ = {m}, mₛ = {ms}.',
    regular: 'Konfiguraatio noudattaa rakentumisperiaatetta.', exception: 'Poikkeus: sääntö ennustaa {r}, NIST:n perustila on {c}.', ruleOnly: 'Näkyvissä on säännön ennuste; NIST:n perustila on {c}.', noData: 'NIST:ssä ei ole tämän alkuaineen perustilaa; tämä on vain säännön ennuste (tarkistettava).',
    lost: 'Atomista poistuu {q} elektronia: {l}.', gained: 'Atomiin lisätään {q} elektronia: {l}.', ns: 'Uloimmat {s}-elektronit poistuvat ensin, eivät viimeksi lisätyt {d}-elektronit.',
    ionExc: 'Kaasumaisen ionin perustila (NIST) poikkeaa säännöstä ”uloimmat elektronit ensin”, joka antaa {r}.', ionRule: 'Näkyvissä on säännön tulos; NIST:n perustila on {c}.',
    sub: 'Alakuori', el: 'Elektronit', un: 'Parittomat', sep: ', ',
  },
});

const INK = '#17202a';
const MUTED = '#5a6673';
const FAINT = '#c3ccd5';
const ACCENT = '#155e7a';
const RED = '#c8372d';
const WARN = '#8a5200';
const FONT = '"Segoe UI", system-ui, sans-serif';
const int = (x: unknown, d: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : d);
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const charge = (q: number) => (q ? sup((Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '-')) : '');

export function mount(host: HTMLElement, side: HTMLElement, _item: Knowledge): VizInstance {
  const cv = document.createElement('canvas');
  cv.tabIndex = 0;
  cv.setAttribute('role', 'img');
  cv.style.cursor = 'default';
  host.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let v = { Z: 0, q: 0, k: 0, exc: true };
  let full: Conf = {};
  let now: Conf = {};
  let lastAt: { n: number; l: number; i: number } | null = null;

  const sym = () => ELEMENTS[v.Z - 1].sym + charge(v.q);
  const label = () => {
    const e = ELEMENTS[v.Z - 1];
    const nm = lang() === 'zh' ? e.zh : e.en;
    return `${sym()}（${nm}，Z = ${v.Z}）`.replace(/（(.*)，(.*)）/, lang() === 'zh' || lang() === 'ja' ? '（$1，$2）' : ' ($1, $2)');
  };
  const style = () => (v.q ? 'ion' : 'atom') as 'ion' | 'atom';

  const constrain = (p: ParamValues): ParamValues => {
    const Z = clamp(int(p.Z, 26), 1, 118);
    const [lo, hi] = chargeRange(Z);
    const q = Z !== v.Z && v.Z ? 0 : clamp(int(p.q, 0), lo, hi); // another element starts as the neutral atom
    const N = Z - q;
    // another element or ion is shown completely filled; otherwise the number of placed electrons is kept
    const k = v.Z && (Z !== v.Z || q !== v.q) ? N : clamp(int(p.k, N), 0, N);
    return { Z, q, k, exc: p.exc !== false };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const Z = clamp(int(p.Z, 26), 1, 118);
    const [lo, hi] = chargeRange(Z);
    const N = Z - int(p.q, 0);
    return [
      { id: 'Z', label: T('Z'), type: 'int', min: 1, max: 118, step: 1 },
      { id: 'q', label: T('q'), type: 'int', min: lo, max: hi, step: 1 },
      { id: 'k', label: T('k'), type: 'int', min: 0, max: N, step: 1 },
      { id: 'exc', label: T('exc'), type: 'toggle' },
      { id: 'clear', label: T('clear'), type: 'action', disabled: int(p.k, N) === 0 },
      { id: 'add', label: T('add'), type: 'action', disabled: int(p.k, N) >= N },
      { id: 'all', label: T('all'), type: 'action', disabled: int(p.k, N) >= N },
    ];
  };
  const action = (id: string, p: ParamValues): ParamValues => ({ ...p, k: id === 'clear' ? 0 : id === 'add' ? int(p.k, 0) + 1 : v.Z - v.q });

  /** what the rules alone give for the present atom or ion */
  const rule = () => (v.q > 0 ? cationByRule(v.Z, v.q) : conf(v.Z, v.q, false));

  const draw = () => {
    if (!v.Z) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(280, host.clientWidth || 640);
    const H = Math.max(280, host.clientHeight || 480);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const narrow = W <= 640;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#f7f9fb';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle';
    // levels: every subshell up to the last occupied one, and the following one
    const occ = ORDER.map(({ n, l }, i) => ((full[name(n, l)] ?? 0) > 0 || (rule()[name(n, l)] ?? 0) > 0 ? i : 0));
    const levels = ORDER.slice(0, Math.min(ORDER.length, Math.max(...occ, 2) + 2));
    const lMax = Math.max(...levels.map((s) => s.l));
    const y0 = Math.max(narrow ? 58 : 66, titleBottom(host) + 10);
    const y1 = H - (narrow ? 122 : 40);
    const rh = Math.min(56, (y1 - y0) / levels.length);
    const nBox = [1, 4, 9, 16][lMax];
    const left = narrow ? 26 : 62;
    const gap = narrow ? 26 : 40;
    const bw = Math.min(38, rh * 0.86, (W - left - (narrow ? 10 : 30) - lMax * gap - 26) / nBox);
    const bh = Math.min(rh * 0.78, bw * 1.15);
    const total = nBox * bw + lMax * gap + 26;
    const x0 = left + Math.max(0, (W - left - 20 - total) / 2) * (narrow ? 1 : 0.6);
    const colX = (l: number) => x0 + 26 + [0, 1, 4, 9][l] * bw + l * gap;
    // arrow of the order of filling
    ctx.strokeStyle = FAINT;
    ctx.fillStyle = MUTED;
    ctx.lineWidth = 1.2;
    const ax = narrow ? 14 : 34;
    const bottom = y0 + rh * levels.length;
    ctx.beginPath(); ctx.moveTo(ax, bottom); ctx.lineTo(ax, y0 + 4); ctx.moveTo(ax - 4, y0 + 11); ctx.lineTo(ax, y0 + 4); ctx.lineTo(ax + 4, y0 + 11); ctx.stroke();
    ctx.save();
    ctx.translate(ax - (narrow ? 7 : 12), (y0 + bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.font = `11.5px ${FONT}`;
    ctx.fillText(T('energy'), 0, 0);
    ctx.restore();
    const arrow = (x: number, y: number, h: number, up: boolean, col: string) => {
      const s = up ? 1 : -1;
      const w = Math.max(2, h * 0.17);
      ctx.strokeStyle = col;
      ctx.lineWidth = col === RED ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y + (s * h) / 2); ctx.lineTo(x, y - (s * h) / 2);
      ctx.lineTo(x + (up ? -w : w), y - (s * h) / 2 + s * w * 1.5);
      ctx.stroke();
    };
    const pred = rule();
    levels.forEach(({ n, l }, i) => {
      const s = name(n, l);
      const k = now[s] ?? 0;
      const y = bottom - rh * (i + 0.5);
      const x = colX(l);
      const differs = v.exc && (full[s] ?? 0) !== (pred[s] ?? 0);
      ctx.font = `${k ? '600 ' : ''}${narrow ? 11 : 12.5}px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = k ? INK : MUTED;
      ctx.fillText(s, x - 5, y);
      boxes(l, k).forEach(([up, down], j) => {
        ctx.fillStyle = up ? '#ffffff' : '#f1f4f7';
        ctx.fillRect(x + j * bw, y - bh / 2, bw, bh);
        ctx.strokeStyle = k ? ACCENT : FAINT;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + j * bw, y - bh / 2, bw, bh);
        const at = lastAt && lastAt.n === n && lastAt.l === l ? place(l, lastAt.i) : null;
        const h = bh * 0.68;
        const both = up && down;
        if (up) arrow(x + (j + (both ? 0.32 : 0.5)) * bw, y, h, true, at && at.box === j && at.up ? RED : INK);
        if (down) arrow(x + (j + 0.68) * bw, y, h, false, at && at.box === j && !at.up ? RED : INK);
      });
      if (differs) {
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = WARN;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x - 3, y - bh / 2 - 3, (2 * l + 1) * bw + 6, bh + 6);
        ctx.setLineDash([]);
      }
    });
  };
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const set = async (p: ParamValues) => {
    v = constrain(p) as typeof v;
    full = conf(v.Z, v.q, v.exc);
    now = partial(full, v.k);
    lastAt = null;
    if (v.k > 0) {
      const s = inOrder(now).at(-1)!;
      lastAt = { n: s.n, l: s.l, i: s.k - 1 };
    }
    draw();
    cv.setAttribute('aria-label', T('aria', { e: sym(), c: confText(now, 'full') }));
    side.innerHTML = `<p class="kfig">${esc(confText(now, 'full'))}</p><table class="ktab"><thead><tr><th>${esc(T('sub'))}</th><th>${esc(T('el'))}</th><th>${esc(T('un'))}</th></tr></thead><tbody>${inOrder(now)
      .map((s) => `<tr${lastAt && s.n === lastAt.n && s.l === lastAt.l ? ' class="cur"' : ''}><td>${name(s.n, s.l)}</td><td>${s.k} / ${cap(s.l)}</td><td>${unpairedSub(s.l, s.k)}</td></tr>`)
      .join('')}</tbody></table>`;
  };

  const conclusion = () => {
    const N = v.Z - v.q;
    const e = label();
    if (N === 0) return T('bare', { e });
    const c = confText(now, v.k === N ? style() : 'atom');
    const parts = [v.k === N ? T('state', { e, c, u: unpaired(now) }) : v.k ? T('stateHave', { e, k: v.k, n: N, c, u: unpaired(now) }) : T('none')];
    if (v.k < N || v.q === 0) {
      if (lastAt) {
        const s = name(lastAt.n, lastAt.l);
        const at = place(lastAt.l, lastAt.i);
        parts.push(T(lastAt.i === 0 ? 'first' : at.up ? 'hund' : 'pair', { k: v.k, s }));
        parts.push(T('qn', { n: lastAt.n, l: lastAt.l, m: String(lastAt.l - at.box).replace('-', '−'), ms: at.up ? '+1/2' : '−1/2' }));
      }
    }
    if (v.k < N) return parts.join(' ');
    if (v.q === 0) {
      if (v.Z > LAST_WITH_DATA) parts.push(T('noData'));
      else if (!EXCEPTIONS[v.Z]) parts.push(T('regular'));
      else if (v.exc) parts.push(T('exception', { r: confText(conf(v.Z, 0, false)), c: confText(full) }));
      else parts.push(T('ruleOnly', { c: confText(atomConf(v.Z)) }));
      return parts.join(' ');
    }
    const atom = atomConf(v.Z, v.exc);
    const change = [...new Set([...Object.keys(atom), ...Object.keys(full)])].map((s) => ({ s, d: (full[s] ?? 0) - (atom[s] ?? 0) }));
    const outer = Math.max(...Object.keys(atom).map((s) => +s[0]));
    if (v.q < 0) parts.push(T('gained', { q: -v.q, l: change.filter((x) => x.d > 0).map((x) => x.s + sup(x.d)).join(T('sep')) }));
    else {
      const by = cationByRule(v.Z, v.q, v.exc);
      const gone = Object.keys(atom).map((s) => ({ s, d: atom[s] - (by[s] ?? 0) })).filter((x) => x.d > 0).sort((a, b) => +b.s[0] - +a.s[0] || L_NAME.indexOf(b.s[1]) - L_NAME.indexOf(a.s[1]));
      const special = !!ION_EXCEPTIONS[`${v.Z}+${v.q}`];
      if (special) parts.push(v.exc ? T('ionExc', { r: confText(by, 'ion') }) : T('ionRule', { c: confText(conf(v.Z, v.q), 'ion') }));
      else {
        parts.push(T('lost', { q: v.q, l: gone.map((x) => x.s + sup(x.d)).join(T('sep')) }));
        const inner = `${outer - 1}d`;
        if (gone[0]?.s === `${outer}s` && atom[inner] && atom[inner] < 10) parts.push(T('ns', { s: `${outer}s`, d: inner }));
      }
      if (v.Z > LAST_WITH_DATA) parts.push(T('noData'));
    }
    return parts.join(' ');
  };

  return {
    params, constrain, set, conclusion, action,
    hint: () => '',
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${esc(T('last'))}</div><div><span class="sw" style="border:1.5px dashed ${WARN}"></span>${esc(T('diff'))}</div><div>${esc(T('order'))}</div>`,
    canvas: () => cv,
    debug: () => ({ Z: v.Z, q: v.q, k: v.k, exc: v.exc, electrons: electrons(now), unpaired: unpaired(now), conf: confText(now, style()) }),
    destroy() {
      ro.disconnect();
      cv.remove();
      side.innerHTML = '';
    },
  };
}
