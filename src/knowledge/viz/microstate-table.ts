// Visualization type "microstate-table" (2D canvas): all microstates of pⁿ or dⁿ sorted by M_L and M_S. The table is
// taken apart term by term (../dn.ts); every step removes one microstate from each cell of a rectangle. The cell under
// the cursor position lists its microstates and the true eigenfunctions of the term as combinations of them.
import { esc } from '../../dom.ts';
import { dict } from '../../i18n/local.ts';
import { cellKey, hundTerm, shell, sup, termInCell, type Shell, type Term } from '../dn.ts';
import { checkMicrostateData, type MicrostateData } from '../microstates.ts';
import type { Knowledge, ParamSpec, ParamValues, VizInstance } from '../types.ts';
import { ACCENT, FONT, html, INK, LINE, MUTED, num, plotCanvas, RED, richFill, setControl } from './plot2d.ts';

const T = dict({
  zh: {
    config: '电子组态', step: '第几步取出的谱项', ml: '格子的 M_L', ms: '格子的 M_S', layer: '显示归并',
    legCur: '这一步的谱项', legDone: '前几步已取走', legLeft: '还没有归属', hint: '点击格子，查看其中的微态',
    colTerm: '谱项', colN: '微态数', colE: '能量', ground: '基态', cell: '格子 M_L = {a}，M_S = {b}', colMicro: '微态', colC: '{t} 中的系数', colW: '权重',
    unitB: '能量以 B 为单位，C/B = {r}，零点见“约定”。', unitP: '能量以 F₂ 为单位，零点见“约定”。', none: '{t} 在这一格没有分量。',
    total: '{c} 共有 {n} 个微态，归并成 {k} 个谱项。', stepText: '第 {i} 步：剩下的微态中 M_L 最大为 {l}，此时 M_S 最大为 {s}，所以有 {t}，它占 (2L+1)(2S+1) = {m} 个微态。', left: '取走后还剩 {q} 个。', done: '表格正好取完。',
    hund: 'Hund 规则：S 最大的谱项中取 L 最大的，基态是 {t}。', eig: '在选中的格子里，{t} 的波函数由 {k} 个微态组合而成；单个微态一般不是能量本征态。', eig1: '在选中的格子里，{t} 的波函数就是这一个微态。', aria: '{c} 的微态表，M_L 为行，M_S 为列',
  },
  en: {
    config: 'Configuration', step: 'Term taken out in step', ml: 'M_L of the cell', ms: 'M_S of the cell', layer: 'Show reduction',
    legCur: 'term of this step', legDone: 'removed in earlier steps', legLeft: 'not yet assigned', hint: 'Click a cell to see its microstates',
    colTerm: 'Term', colN: 'Microstates', colE: 'Energy', ground: 'ground', cell: 'Cell M_L = {a}, M_S = {b}', colMicro: 'Microstate', colC: 'coefficient in {t}', colW: 'weight',
    unitB: 'Energies in units of B, C/B = {r}; zero as given under Conventions.', unitP: 'Energies in units of F₂; zero as given under Conventions.', none: '{t} has no component in this cell.',
    total: '{c} has {n} microstates, which reduce to {k} terms.', stepText: 'Step {i}: among the remaining microstates the largest M_L is {l}, and there the largest M_S is {s}. So there is a {t} term with (2L+1)(2S+1) = {m} microstates.', left: '{q} remain.', done: 'The table is now empty.',
    hund: 'Hund’s rules: of the terms with the largest S take the largest L; the ground term is {t}.', eig: 'In the selected cell the wave function of {t} is a combination of {k} microstates; a single microstate is in general not an energy eigenstate.', eig1: 'In the selected cell the wave function of {t} is this one microstate.', aria: 'Microstate table of {c}, M_L in rows, M_S in columns',
  },
  ja: {
    config: '電子配置', step: '何番目に取り出す項', ml: 'マスの M_L', ms: 'マスの M_S', layer: '分解を表示',
    legCur: 'この段階の項', legDone: '前の段階で取り出し済み', legLeft: '未帰属', hint: 'マスをクリックすると中の微視的状態を表示します',
    colTerm: '項', colN: '状態数', colE: 'エネルギー', ground: '基底', cell: 'マス M_L = {a}、M_S = {b}', colMicro: '微視的状態', colC: '{t} での係数', colW: '重み',
    unitB: 'エネルギーの単位は B、C/B = {r}。零点は「約束」を参照。', unitP: 'エネルギーの単位は F₂。零点は「約束」を参照。', none: '{t} はこのマスに成分を持ちません。',
    total: '{c} には {n} 個の微視的状態があり、{k} 個の項にまとまります。', stepText: '第 {i} 段階：残りの状態で M_L の最大は {l}、そこでの M_S の最大は {s}。よって {t} があり、(2L+1)(2S+1) = {m} 個の状態を占めます。', left: '残りは {q} 個。', done: '表はちょうど空になります。',
    hund: 'Hund の規則：S が最大の項のうち L が最大のもの、基底項は {t}。', eig: '選んだマスでは、{t} の波動関数は {k} 個の微視的状態の組み合わせです。一つの微視的状態は一般にエネルギー固有状態ではありません。', eig1: '選んだマスでは、{t} の波動関数はこの一つの微視的状態です。', aria: '{c} の微視的状態の表、行は M_L、列は M_S',
  },
  fi: {
    config: 'Elektronikonfiguraatio', step: 'Vaiheessa poistettava termi', ml: 'Ruudun M_L', ms: 'Ruudun M_S', layer: 'Näytä jako',
    legCur: 'tämän vaiheen termi', legDone: 'poistettu aiemmin', legLeft: 'ei vielä jaettu', hint: 'Napsauta ruutua nähdäksesi sen mikrotilat',
    colTerm: 'Termi', colN: 'Mikrotiloja', colE: 'Energia', ground: 'perustila', cell: 'Ruutu M_L = {a}, M_S = {b}', colMicro: 'Mikrotila', colC: 'kerroin termissä {t}', colW: 'paino',
    unitB: 'Energiat B:n yksiköissä, C/B = {r}; nollakohta: katso sopimukset.', unitP: 'Energiat F₂:n yksiköissä; nollakohta: katso sopimukset.', none: 'Termillä {t} ei ole komponenttia tässä ruudussa.',
    total: 'Konfiguraatiolla {c} on {n} mikrotilaa, jotka jakautuvat {k} termiin.', stepText: 'Vaihe {i}: jäljellä olevien mikrotilojen suurin M_L on {l}, ja siinä suurin M_S on {s}. Siis termi {t}, jolla on (2L+1)(2S+1) = {m} mikrotilaa.', left: 'Jäljellä {q}.', done: 'Taulukko on nyt tyhjä.',
    hund: 'Hundin säännöt: suurimman S:n termeistä suurin L; perustermi on {t}.', eig: 'Valitussa ruudussa termin {t} aaltofunktio on {k} mikrotilan yhdistelmä; yksittäinen mikrotila ei yleensä ole energian ominaistila.', eig1: 'Valitussa ruudussa termin {t} aaltofunktio on juuri tämä mikrotila.', aria: 'Mikrotilataulukko: {c}, rivit M_L, sarakkeet M_S',
  },
});

const DONE = '#a9c3cf';
const frac = (x: number) => (Number.isInteger(x) ? num(x) : `${x < 0 ? '−' : ''}${Math.abs(2 * x)}/2`);
const signed = (x: number) => (x > 0 ? '+' : '') + frac(x);
const cfgLabel = (l: number, n: number) => `${l === 1 ? 'p' : 'd'}${sup(n)}`;
/** repeated terms get a running number: ²D (2) */
const tl = (s: Shell, t: Term) => t.label + (s.terms.filter((o) => o.label === t.label).length > 1 ? `(${t.k})` : '');

export function mount(host: HTMLElement, side: HTMLElement, item: Knowledge): VizInstance {
  const data = item.data as MicrostateData;
  const bad = checkMicrostateData(data);
  if (bad.length) throw new Error(bad.join('; '));
  const pc = plotCanvas(host);
  const id = ([l, n]: [number, number]) => `${l === 1 ? 'p' : 'd'}${n}`;
  let v = { cfg: id(data.configs[0]), k: 1, ML: 0, MS: 0, layer: true };
  const cfgOf = (x: unknown) => data.configs.find((c) => id(c) === x) ?? data.configs[0];
  const sh = (cfg = v.cfg) => { const [l, n] = cfgOf(cfg); return shell(l, n, data.ratio); };
  const maxes = (s: Shell) => ({ L: Math.max(...s.micro.map((m) => m.ML)), S: Math.max(...s.micro.map((m) => m.MS)) });
  const name = () => { const [l, n] = cfgOf(v.cfg); return cfgLabel(l, n); };
  let geo = { x0: 0, y0: 0, cw: 1, ch: 1, L: 0, S: 0 };

  const constrain = (p: ParamValues): ParamValues => {
    const cfg = id(cfgOf(p.cfg));
    const s = sh(cfg);
    const m = maxes(s);
    const k = Math.min(s.terms.length, Math.max(1, Math.round(Number(p.k ?? 1)) || 1));
    let MS = Number(p.MS ?? m.S);
    if (!Number.isFinite(MS) || Math.abs(MS) > m.S || !Number.isInteger(MS - m.S)) MS = m.S % 1 ? 0.5 : 0;
    const ML = Math.min(m.L, Math.max(-m.L, Math.round(Number(p.ML ?? 0)) || 0));
    return { cfg, k, ML, MS, layer: p.layer !== false };
  };
  const params = (p: ParamValues): ParamSpec[] => {
    const s = sh(String(p.cfg));
    const m = maxes(s);
    return [
      { id: 'cfg', label: T('config'), type: 'select', options: data.configs.map((c) => ({ value: id(c), label: cfgLabel(c[0], c[1]) })) },
      { id: 'k', label: T('step'), type: 'select', options: s.terms.map((t, i) => ({ value: String(i + 1), label: `${i + 1}: ${tl(s, t)}` })) },
      { id: 'ML', label: T('ml'), type: 'int', min: -m.L, max: m.L, step: 1 },
      { id: 'MS', label: T('ms'), type: 'select', options: Array.from({ length: Math.round(2 * m.S) + 1 }, (_, i) => -m.S + i).map((x) => ({ value: String(x), label: signed(x) })) },
      { id: 'layer', label: T('layer'), type: 'toggle' },
    ];
  };

  const draw = () => {
    const { W, H, narrow } = pc.begin();
    const { ctx } = pc;
    const s = sh();
    const { L, S } = maxes(s);
    const cols = Math.round(2 * S) + 1, rows = 2 * L + 1;
    const x0 = narrow ? 50 : 84, y0 = narrow ? 124 : 118, x1 = W - (narrow ? 10 : 60), y1 = H - (narrow ? 122 : 46);
    const cw = Math.min(260, (x1 - x0) / cols), ch = Math.min(72, (y1 - y0) / rows);
    geo = { x0, y0, cw, ch, L, S };
    const most = Math.max(...[...s.cells.values()].map((c) => c.micro.length));
    // chips with the microstate written out if they fit, otherwise small squares
    ctx.font = `11px ${FONT}`;
    const tw = Math.max(...s.micro.map((m) => ctx.measureText(m.text).width)) + 10;
    const perRow = Math.max(1, Math.floor((cw - 8) / (tw + 4)));
    const text = Math.ceil(most / perRow) * 20 <= ch - 4;
    const sq = (() => { for (let a = 15; a > 3; a--) { const r = Math.max(1, Math.floor((cw - 6) / (a + 2))); if (Math.ceil(most / r) * (a + 2) <= ch - 4) return a; } return 3; })();
    const [bw, bh] = text ? [tw, 17] : [sq, sq];
    const gap = text ? 4 : 2;
    const fit = Math.max(1, Math.floor((cw - 6) / (bw + gap)));
    richFill(ctx, 'M_{L}', x0 - 12, y0 - 18, 13, { align: 'right', color: INK });
    for (let c = 0; c < cols; c++) richFill(ctx, `${c === 0 && !narrow ? 'M_{S} = ' : ''}${signed(-S + c)}`, x0 + (c + 0.5) * cw, y0 - 18, narrow ? 11 : 13, { align: 'center', color: MUTED });
    for (let r = 0; r < rows; r++) richFill(ctx, signed(L - r), x0 - 12, y0 + (r + 0.5) * ch, narrow ? 11 : 13, { align: 'right', color: MUTED });
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const ML = L - r, MS = -S + c;
      const cx = x0 + c * cw, cy = y0 + r * ch;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = LINE; ctx.lineWidth = 1;
      ctx.strokeRect(cx, cy, cw, ch);
      const micro = s.cells.get(cellKey(ML, MS))?.micro ?? [];
      // which term every place of the cell is given to: the terms that reach this cell, in the order of the steps
      const owner = s.terms.map((t, i) => ({ t, i })).filter(({ t }) => Math.abs(ML) <= t.L && Math.abs(MS) <= t.S).map((q) => q.i + 1);
      const inRow = Math.min(fit, micro.length), nr = Math.ceil(micro.length / fit);
      micro.forEach((m, j) => {
        const bx = cx + cw / 2 - (inRow * (bw + gap) - gap) / 2 + (j % fit) * (bw + gap);
        const by = cy + ch / 2 - (nr * (bh + (text ? 3 : gap)) - (text ? 3 : gap)) / 2 + Math.floor(j / fit) * (bh + (text ? 3 : gap));
        const o = owner[j];
        const state = !v.layer ? 'left' : o === v.k ? 'cur' : o < v.k ? 'done' : 'left';
        ctx.fillStyle = state === 'cur' ? RED : state === 'done' ? DONE : '#ffffff';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = state === 'cur' ? RED : state === 'done' ? '#7f9fad' : ACCENT;
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
        if (text) { ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = state === 'cur' ? '#ffffff' : INK; ctx.fillText(m.text, bx + bw / 2, by + bh / 2 + 0.5); }
      });
    }
    // selected cell
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.strokeRect(x0 + (v.MS + S) * cw, y0 + (L - v.ML) * ch, cw, ch);
  };
  const onClick = (e: MouseEvent) => {
    const b = pc.cv.getBoundingClientRect();
    const c = Math.floor((e.clientX - b.left - geo.x0) / geo.cw), r = Math.floor((e.clientY - b.top - geo.y0) / geo.ch);
    if (c < 0 || r < 0 || c > 2 * geo.S || r > 2 * geo.L) return;
    setControl('MS', -geo.S + c);
    setControl('ML', geo.L - r);
  };
  const onSide = (e: Event) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-k]');
    if (b) setControl('k', b.dataset.k!);
  };
  pc.cv.style.cursor = 'pointer';
  pc.cv.addEventListener('click', onClick);
  side.addEventListener('click', onSide);
  const ro = new ResizeObserver(() => draw());
  ro.observe(host);

  const coef = () => { const s = sh(); return termInCell(s, s.terms[v.k - 1], v.ML, v.MS, data.ratio); };
  const set = async (p: ParamValues) => {
    v = { ...v, ...(p as Partial<typeof v>) };
    draw();
    const s = sh();
    const t = s.terms[v.k - 1], g = hundTerm(s);
    const cell = s.cells.get(cellKey(v.ML, v.MS));
    const c = coef();
    const list = cell ? `<p class="kfig"><b>${html(T('cell', { a: signed(v.ML), b: signed(v.MS) }).replace('M_L', 'M_{L}').replace('M_S', 'M_{S}'), esc)}</b></p><table class="ktab"><thead><tr><th>${esc(T('colMicro'))}</th>${c ? `<th>${esc(T('colC', { t: tl(s, t) }))}</th><th>${esc(T('colW'))}</th>` : ''}</tr></thead><tbody>${cell.micro.map((m, i) => `<tr><td>${esc(m.text)}</td>${c ? `<td>${num(c[i], 3)}</td><td>${num(c[i] ** 2, 3)}</td>` : ''}</tr>`).join('')}</tbody></table>${c ? '' : `<p class="kfig">${esc(T('none', { t: tl(s, t) }))}</p>`}` : '';
    side.innerHTML = `<table class="ktab"><thead><tr><th>${esc(T('colTerm'))}</th><th>${esc(T('colN'))}</th><th>${esc(T('colE'))}</th></tr></thead><tbody>${s.terms.map((q, i) => `<tr${i === v.k - 1 ? ' class="cur"' : ''}><td><button type="button" class="btn mt-term" data-k="${i + 1}" aria-pressed="${i === v.k - 1}">${i + 1}: ${esc(tl(s, q))}</button>${q === g ? ` <small>${esc(T('ground'))}</small>` : ''}</td><td>${q.count}</td><td>${num(q.E, 1)}</td></tr>`).join('')}</tbody></table><p class="kfig">${esc(s.l === 2 ? T('unitB', { r: num(data.ratio, 1) }) : T('unitP'))}</p>${list}`;
    pc.cv.setAttribute('aria-label', T('aria', { c: name() }));
  };
  const conclusion = () => {
    const s = sh();
    const t = s.terms[v.k - 1];
    const left = s.micro.length - s.terms.slice(0, v.k).reduce((a, q) => a + q.count, 0);
    const out = [T('total', { c: name(), n: s.micro.length, k: s.terms.length })];
    if (v.layer) out.push(T('stepText', { i: v.k, l: t.L, s: frac(t.S), t: tl(s, t), m: t.count }), left ? T('left', { q: left }) : T('done'));
    out.push(T('hund', { t: hundTerm(s).label }));
    const c = coef();
    if (c) { const k = c.filter((x) => Math.abs(x) > 1e-6).length; out.push(T(k > 1 ? 'eig' : 'eig1', { t: tl(s, t), k })); }
    return out.join(' ');
  };
  return {
    params, constrain, set, conclusion,
    canvas: () => pc.cv,
    hint: () => T('hint'),
    legend: () => `<div><span class="sw" style="background:${RED}"></span>${esc(T('legCur'))}</div><div><span class="sw" style="background:${DONE}"></span>${esc(T('legDone'))}</div><div><span class="sw" style="background:#fff;outline:1px solid ${ACCENT}"></span>${esc(T('legLeft'))}</div>`,
    debug: () => {
      const s = sh();
      return { cfg: v.cfg, total: s.micro.length, terms: s.terms.map((t) => t.label), E: s.terms.map((t) => +t.E.toFixed(6)), k: v.k, ground: hundTerm(s).label, coef: coef()?.map((x) => +x.toFixed(6)) ?? [] };
    },
    destroy() {
      ro.disconnect();
      pc.cv.removeEventListener('click', onClick);
      side.removeEventListener('click', onSide);
      pc.cv.remove();
      side.innerHTML = '';
    },
  };
}
