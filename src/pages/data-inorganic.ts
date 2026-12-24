// Pages of the data tables for inorganic chemistry (docs/proposals/inorganic-data-tables.md). Batch 1: solubility
// products, pKa of aqua cations and stability constants, all from NIST SRD 46.
import type { SectionMeta, TableMeta } from '../data/tables/types.ts';
import type { AquaPick, KspPick, LigandId, Ref, StabilityPick } from '../data/tables/equilibria/srd46-types.ts';
import { KSP_CLASSES, KSP_PICKS } from '../data/tables/equilibria/ksp-picks.ts';
import { AQUA_PICKS, PKW } from '../data/tables/equilibria/aqua-picks.ts';
import { LIGANDS, STABILITY_PICKS } from '../data/tables/equilibria/stability-picks.ts';
import { MINTEQ_SOURCE, SRD46_SOURCE } from '../data/tables/equilibria/srd46-source.ts';
import { ELEMENTS } from '../data/tables/elements/elements.generated.ts';
import { aquaPka, lgKsp, num, power, row, spread, steps, unsure } from '../tables/inorganic.ts';
import { cell } from '../tables/elements.ts';
import { SUBJECTS, entryByPath, reactionHref } from '../registry.ts';
import { esc } from '../dom.ts';
import { reactionName, t, type UiKey } from '../i18n/index.ts';
import { main, pair, reportLink, shade, sourcesHtml, tableHeads } from './data.ts';
import { folded, head, page, table, type Col } from './data-tables.ts';
import { chart, lanesOf, link, minus, type ChartSpec } from './data-organic.ts';

type Page = (root: HTMLElement, sec: SectionMeta, tab: TableMeta, q: string) => ReturnType<typeof page>;

const tbd = (s: string) => esc(s).replace(/待核实|存在争议/g, '<span class="tbd">$&</span>');
/** value with its spread; values in parentheses are the ones the database itself calls less certain */
const valueHtml = (r: Ref) => {
  const s = spread(r[1], row(r).err);
  return `<b>${esc(minus(r[1]))}</b>${s ? ` <small>${esc(s)}</small>` : ''}`;
};
const itemLinks = (list: string[]) =>
  list
    .map((l) => {
      const [s, m, id] = l.split('/');
      const subject = SUBJECTS.find((x) => x.id === s)!;
      const e = entryByPath(subject, m, id)!;
      return `<a href="${reactionHref(subject, e)}">${esc(reactionName(e))}</a>`;
    })
    .join(' · ');
/** what the database says about one value: quotient, conditions, footnote and row number */
const origin = (r: Ref) => {
  const d = row(r);
  return `<p><b>${esc(t('dtCond'))}</b> ${esc(d.T)} °C，I = ${esc(d.I)} mol/L，水${d.foot ? `；${esc(d.foot)}` : ''}</p>
    <p><b>${esc(t('dtDbRow'))}</b> NIST SRD 46，${esc(d.metal)} – ${esc(d.ligand)}，${esc(d.beta)}，#${r[0]}</p>`;
};
const card = (note: string | undefined, body: string, links: string[]) =>
  `<div class="pkd nost"><div>${note ? `<p>${tbd(note)}</p>` : ''}${body}${links.length ? `<p><b>${esc(t('knLinks'))}</b> ${itemLinks(links)}</p>` : ''}</div></div>`;
const chartBox = (c: ChartSpec, id = '') => `<div class="dscroll" tabindex="0" role="group" aria-label="${esc(c.title)}"><div class="dtrend ladder"${id ? ` id="${id}"` : ''}>${chart(c)}</div></div>`;
const seg = (name: string, legend: UiKey, options: [string, string][], on: string) =>
  `<fieldset class="dseg"><legend>${esc(t(legend))}</legend>${options.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</fieldset>`;
/** a click on a mark of a chart opens the row in the table below it */
const follow = (box: Element, go: (id: string) => void) =>
  box.addEventListener('click', (e) => {
    const id = (e.target as Element).closest('[data-id]')?.getAttribute('data-id');
    if (id) go(id);
  });
const HINT = '<p class="dtip">点图上的标记，在下面的表里打开对应的一行。</p>';

/* ---------- solubility products ---------- */
const ksp: Page = (root, sec, tab, q) => {
  const s = page(root, sec, tab);
  const [salts, sulfides] = [KSP_PICKS.filter((p) => p.cls !== 'sulfide'), KSP_PICKS.filter((p) => p.cls === 'sulfide')];
  const classes = Object.fromEntries(Object.entries(KSP_CLASSES).filter(([k]) => k !== 'sulfide'));
  const sulfidePhases = [...new Set(sulfides.map((p) => p.solid))];
  const label = (p: KspPick) => `${p.solid}${p.phase ? `，${p.phase}` : ''}，lg K = ${minus(p.ref[1])}`;
  const mark = (p: KspPick) => ({ id: p.id, x: lgKsp(p), label: label(p), hollow: unsure(p.ref[1]) });
  s.wrap.innerHTML = `${head(sec, tab)}
    ${chartBox({ min: -60, max: 0, step: 4, title: 'lg Ksp（25 °C，I = 0）', lanes: lanesOf(classes, salts, (p) => p.cls, mark) })}${HINT}
    <p class="dnote">越靠左，Ksp 越小。<b>离子个数不同的盐不能直接比 Ksp：</b>AgCl 的 Ksp（10<sup>−9.75</sup>）比 Ag₂CrO₄ 的（10<sup>−11.59</sup>）大，但在纯水中 AgCl 溶得更少，因为 [Ag⁺]²[CrO₄²⁻] 里浓度要乘三次。</p>
    <p class="dnote">也不能只用 Ksp 开方算溶解度：阴离子会水解（CO₃²⁻、PO₄³⁻），阳离子会和 Cl⁻、OH⁻ 生成配合物，离子之间还会成对，这些都使实际溶解度变大。同一化学式有不同晶型时，Ksp 不同，表中写明是哪一种。</p>
    <p class="dnote">“±”后面是数据库给出的几次测定之间的离散程度，没有写就是数据库没有给。</p>
    ${folded(salts.length).replace('class="grid"', 'class="grid" id="kspGrid"')}
    <h2 class="dh2">硫化物：在酸中的溶解 <span class="disp">${esc(t('disputed'))}</span></h2>
    <p class="dnote">教材常写 Ksp = [M²⁺][S²⁻]，但它要用到 HS⁻ 的解离常数，而水中几乎没有自由的 S²⁻，这个常数的文献值从 10<sup>−12</sup> 到 10<sup>−19</sup> 都有，存在争议。所以这里用只含实际物种的平衡：MS(s) + 2 H⁺ ⇌ M²⁺ + H₂S(aq)。数值越大，越容易溶在酸里。它们和上面的 Ksp 不是同一种平衡，不能放在一起比。</p>
    ${chartBox({ min: -36, max: 12, step: 4, title: 'lg K（MS + 2 H⁺ ⇌ M²⁺ + H₂S，或表中写出的平衡式；25 °C，I = 0）', lanes: sulfidePhases.map((f) => ({ name: f, marks: sulfides.filter((p) => p.solid === f).map(mark) })) }, 'sulfides')}
    ${folded(sulfides.length).replace('class="grid"', 'class="grid" id="sulGrid"')}
    ${sourcesHtml([SRD46_SOURCE('溶度积和硫化物的酸溶平衡常数')])}${reportLink()}`;
  const cols: Col<KspPick>[] = [
    { key: 'solid', label: 'dtSolid', val: (p) => p.solid, html: (p) => `<b>${esc(p.solid)}</b> ${esc(main(p))}${p.phase ? `<br><small>${esc(p.phase)}</small>` : ''}` },
    { key: 'eq', label: 'dtEquil', val: (p) => p.eq, html: (p) => esc(p.eq) },
    { key: 'lg', label: 'dtLgK', num: true, val: lgKsp, html: (p) => valueHtml(p.ref) },
  ];
  const k: Col<KspPick> = { key: 'k', label: 'dtKsp', num: true, val: lgKsp, html: (p) => { const [m, e] = power(lgKsp(p)); return `${m} × 10<sup>${minus(e)}</sup>`; } };
  const text = (p: KspPick) => `${p.solid} ${p.zh} ${p.en} ${p.phase ?? ''}`;
  const detail = (p: KspPick, box: HTMLElement) => (box.innerHTML = card(p.note, `<p><b>${esc(t('dtEquil'))}</b> ${esc(p.eq)}</p>${origin(p.ref)}`, p.links));
  // a search result opens the table that holds the row
  const inSulfides = q !== '' && !salts.some((p) => [p.zh, p.en].includes(q)) && sulfides.some((p) => [p.zh, p.en].includes(q));
  const go = table<KspPick>(s.wrap.querySelector('#kspGrid')!, { rows: salts, cols: [...cols, k], id: (p) => p.id, text, detail, group: { label: 'dtClass', options: classes, of: (p) => p.cls } }, inSulfides ? '' : q);
  const goS = table<KspPick>(s.wrap.querySelector('#sulGrid')!, { rows: sulfides, cols, id: (p) => p.id, text, detail }, inSulfides ? q : '');
  s.wrap.querySelectorAll('.ladder').forEach((x) => follow(x, x.id ? goS : go));
  return s;
};

/* ---------- pKa of aqua cations ---------- */
const roman = (q: number) => `${q > 1 ? q : ''}+`;
const RANGE: [number, number] = [-1, 14];

/** periodic table with the pKa of the ions of one charge; the same colour scale for every charge */
function heat(q: number): string {
  return (
    tableHeads() +
    ELEMENTS.map((e) => {
      const { row: r, col } = cell(e.z);
      const at = `grid-row:${r + 1};grid-column:${col + 1}`;
      const p = AQUA_PICKS.find((x) => x.z === e.z && x.q === q);
      if (!p) return `<span class="el none" style="${at}" aria-hidden="true"><i>${e.z}</i><b>${e.sym}</b></span>`;
      const { v, text } = aquaPka(p);
      const label = `${p.ion} ${pair(p)}，pKa ${minus(text)}`;
      return `<button type="button" class="el" data-id="${p.id}" style="${at};${shade((RANGE[1] - v) / (RANGE[1] - RANGE[0]))}" aria-label="${esc(label)}" title="${esc(label)}"><i>${e.z}</i><b>${esc(p.ion)}</b><em>${esc(minus(text))}</em></button>`;
    }).join('')
  );
}

const aqua: Page = (root, sec, tab, query) => {
  const s = page(root, sec, tab);
  const charges = [...new Set(AQUA_PICKS.map((p) => p.q))].sort();
  const lanes = Object.fromEntries(charges.map((q) => [String(q), `电荷 ${roman(q)}`]));
  const at = (p: AquaPick) => (p.other ? p.other.I : row(p.ref!).I);
  s.wrap.innerHTML = `${head(sec, tab)}
    ${seg('q', 'dtCharge', charges.map((q) => [String(q), roman(q)]), '2')}
    <div class="dlegend"><span>14</span><i aria-hidden="true"></i><span>−1（酸性最强）</span><b class="el none" aria-hidden="true"></b><span>${esc(t('dtNoData'))}</span></div>
    <div class="dscroll" tabindex="0" role="group" aria-label="${esc(main(tab))}"><div class="ptable" id="heat"></div></div>
    <p class="dnote">切换电荷，颜色的标度不变：电荷每增加 1，pKa 大约降低几个单位。</p>
    ${chartBox({ min: -1, max: 14, step: 1, title: 'pKa（25 °C）', lanes: lanesOf(lanes, AQUA_PICKS, (p) => String(p.q), (p) => ({ id: p.id, x: aquaPka(p).v, label: `${p.ion}，pKa ${minus(aquaPka(p).text)}`, hollow: !!p.other || unsure(p.ref![1]) })) })}${HINT}
    <p class="dnote">平衡是 [M(H₂O)ₙ]ᶻ⁺ ⇌ [M(H₂O)ₙ₋₁(OH)]⁽ᶻ⁻¹⁾⁺ + H⁺。金属离子拉走配位水上氧的电子，O–H 键变弱，水就更容易放出质子；电荷越高、离子越小，作用越强。Hg²⁺ 和 Ca²⁺ 电荷相同、半径相近，pKa 却是 3.40 和 12.70，说明只看静电不够，还有共价成分。</p>
    <p class="dnote">数据库给的是生成氢氧根配合物的常数 K₁（M + OH⁻ ⇌ MOH）。本站换算：pKa = pKw − lg K₁，pKw = ${esc(minus(num(PKW[1])).replace('−', ''))}（同一数据库，25 °C，I = 0）。空心点来自另一个来源，或数据库认为不够确定，条件见表。</p>
    <p class="dnote">这是第一步解离，只适用于很稀的溶液。浓度较高时，Fe³⁺、Al³⁺、Cr³⁺ 等会生成含两个以上金属的氢氧根桥连物种，再沉淀出氢氧化物，溶液的 pH 不能只用这个 pKa 计算。</p>
    ${folded(AQUA_PICKS.length)}${sourcesHtml([SRD46_SOURCE('lg K₁ 和 pKw；pKa 由本站换算'), MINTEQ_SOURCE])}${reportLink()}`;
  const go = table<AquaPick>(s.wrap.querySelector('.grid')!, {
    rows: AQUA_PICKS,
    id: (p) => p.id,
    text: (p) => `${p.ion} ${p.zh} ${p.en}`,
    group: { label: 'dtCharge', options: Object.fromEntries(charges.map((q) => [String(q), roman(q)])), of: (p) => String(p.q) },
    cols: [
      { key: 'ion', label: 'dtIon', val: (p) => p.z * 10 + p.q, html: (p) => `<b>${esc(p.ion)}</b> ${esc(pair(p))}` },
      { key: 'q', label: 'dtCharge', num: true, val: (p) => p.q, html: (p) => roman(p.q) },
      { key: 'k', label: 'dtLgK1', num: true, val: (p) => (p.ref ? num(p.ref[1]) : null), html: (p) => (p.ref ? valueHtml(p.ref) : '—') },
      { key: 'pka', label: 'dtPka', num: true, val: (p) => aquaPka(p).v, html: (p) => `<b>${esc(minus(aquaPka(p).text))}</b>` },
      { key: 'I', label: 'dtIonic', num: true, val: (p) => +at(p), html: (p) => esc(at(p)) },
    ],
    detail: (p, box) => (box.innerHTML = card(p.note, p.ref ? `<p><b>${esc(t('dtCalc'))}</b> pKa = ${esc(PKW[1].replace('-', ''))} − ${esc(p.ref[1])} = ${esc(minus(aquaPka(p).text))}</p>${origin(p.ref)}` : `<p><b>${esc(t('dtCond'))}</b> 25 °C，I = ${esc(at(p))} mol/L，水；USGS minteq.v4.dat</p>`, p.links)),
  }, query);
  const draw = () => (s.wrap.querySelector('#heat')!.innerHTML = heat(+s.wrap.querySelector<HTMLInputElement>('[name="q"]:checked')!.value));
  s.wrap.querySelector('.dseg')!.addEventListener('change', draw);
  draw();
  follow(s.wrap.querySelector('#heat')!, go);
  follow(s.wrap.querySelector('.ladder')!, go);
  return s;
};

/* ---------- stability constants ---------- */
const stability: Page = (root, sec, tab, q) => {
  const s = page(root, sec, tab);
  const last = (p: StabilityPick) => p.betas.at(-1)!;
  const first = (p: StabilityPick) => p.betas.find(([n]) => n === 1);
  const names = Object.fromEntries((Object.keys(LIGANDS) as LigandId[]).filter((l) => STABILITY_PICKS.some((p) => p.ligand === l)).map((l) => [l, LIGANDS[l].formula]));
  const complex = (p: StabilityPick, n: number) => `${p.metal} + ${n > 1 ? `${n} ` : ''}${LIGANDS[p.ligand].formula}`;
  const spec = (view: string): ChartSpec => ({
    min: view === 'k1' ? -2 : -4, max: view === 'k1' ? 28 : 52, step: 4,
    title: view === 'k1' ? 'lg K₁（25 °C；离子强度见表）' : 'lg βₙ，n 为数据库给出的最高一步（25 °C；离子强度见表）',
    lanes: lanesOf(view === 'k1' ? Object.fromEntries(Object.entries(names).filter(([l]) => STABILITY_PICKS.some((p) => p.ligand === l && first(p)))) : names, STABILITY_PICKS.filter((p) => view !== 'k1' || first(p)), (p) => p.ligand, (p) => {
      const [n, ref] = view === 'k1' ? first(p)! : last(p);
      return { id: p.id, x: num(ref[1]), label: `${complex(p, n)}，lg ${n === 1 ? 'K₁' : `β${'₀₁₂₃₄₅₆'[n]}`} = ${minus(ref[1])}（I = ${row(ref).I}）`, hollow: unsure(ref[1]) };
    }),
  });
  s.wrap.innerHTML = `${head(sec, tab)}
    ${seg('view', 'dtShow', [['k1', t('dtFirstStep')], ['beta', t('dtLastStep')]], 'k1')}
    <div id="stabChart">${chartBox(spec('k1'))}</div>${HINT}
    <p class="dnote">K₁ 是接上第一个配体的平衡常数，βₙ 是接上 n 个配体的总常数，βₙ = K₁K₂…Kₙ。越靠右，配合物越稳定。n 不同时 βₙ 的单位不同，所以“最高一步”只适合比较 n 相同的配合物。</p>
    <p class="dnote"><b>离子强度不同的数值不能直接比。</b>离子之间的静电屏蔽会改变活度系数：高价的正、负离子结合时，I 从 0 升到 0.1，lg K 会降低 1–2。每一行都写明了 I。</p>
    <p class="dnote">相邻两步的 K 通常一步比一步小，因为剩下的空位变少，已有的配体又互相排斥。例外往往有原因，例如自旋状态或几何改变。${link('#/inorganic/coordination/chelate-effect', '螯合效应')}可以比较 NH₃ 与 en 两行。</p>
    ${folded(STABILITY_PICKS.length)}${sourcesHtml([SRD46_SOURCE('全部稳定常数；逐级常数 lg Kₙ 由本站从 lg βₙ 相减得到')])}${reportLink()}`;
  const go = table<StabilityPick>(s.wrap.querySelector('.grid')!, {
    rows: STABILITY_PICKS,
    id: (p) => p.id,
    text: (p) => `${p.metal} ${LIGANDS[p.ligand].formula} ${LIGANDS[p.ligand].zh} ${LIGANDS[p.ligand].en} ${p.ligand}`,
    group: { label: 'dtLigand', options: names, of: (p) => p.ligand },
    cols: [
      { key: 'm', label: 'dtMetalIon', val: (p) => p.metal, html: (p) => `<b>${esc(p.metal)}</b>` },
      { key: 'l', label: 'dtLigand', val: (p) => LIGANDS[p.ligand].formula, html: (p) => `<span title="${esc(pair(LIGANDS[p.ligand]))}">${esc(LIGANDS[p.ligand].formula)}</span>` },
      { key: 'k1', label: 'dtLgK1', num: true, val: (p) => (first(p) ? num(first(p)![1][1]) : null), html: (p) => (first(p) ? valueHtml(first(p)![1]) : `<span class="nodata">${esc(t('dtNoData'))}</span>`) },
      { key: 'n', label: 'dtN', num: true, val: (p) => last(p)[0], html: (p) => String(last(p)[0]) },
      { key: 'b', label: 'dtLgBeta', num: true, val: (p) => num(last(p)[1][1]), html: (p) => valueHtml(last(p)[1]) },
      { key: 'I', label: 'dtIonic', num: true, val: (p) => +row(last(p)[1]).I, html: (p) => esc([...new Set(p.betas.map(([, r]) => row(r).I))].join('，')) },
    ],
    detail: (p, box) => {
      const k = steps(p);
      const body = `<p>${esc(p.metal)} + <i>n</i> L，L = ${esc(LIGANDS[p.ligand].formula)}，${esc(pair(LIGANDS[p.ligand]))}</p>
        <table class="dtable mini"><thead><tr>${['n', 'lg βₙ', 'lg Kₙ', 'I / (mol/L)', t('dtDbRow')].map((h) => `<th scope="col"><span class="thp">${esc(h)}</span></th>`).join('')}</tr></thead><tbody>${p.betas
          .map(([n, r], i) => `<tr><td>${n}</td><td>${valueHtml(r)}</td><td>${k[i].lgK === null ? '—' : esc(minus(k[i].lgK!.toFixed(2)))}</td><td>${esc(row(r).I)}</td><td>#${r[0]}${row(r).foot ? `，${esc(row(r).foot)}` : ''}</td></tr>`)
          .join('')}</tbody></table>
        <p><b>${esc(t('dtCond'))}</b> ${esc(row(p.betas[0][1]).T)} °C，水；NIST SRD 46，${esc(row(p.betas[0][1]).metal)} – ${esc(row(p.betas[0][1]).ligand)}</p>`;
      box.innerHTML = card(p.note, body, p.links);
    },
  }, q);
  s.wrap.querySelector('.dseg')!.addEventListener('change', (e) => (s.wrap.querySelector('#stabChart')!.innerHTML = chartBox(spec((e.target as HTMLInputElement).value))));
  follow(s.wrap.querySelector('#stabChart')!, go);
  return s;
};

export const INORGANIC_PAGES: Record<string, Page> = { 'solubility-products': ksp, 'aqua-ion-pka': aqua, 'stability-constants': stability };
