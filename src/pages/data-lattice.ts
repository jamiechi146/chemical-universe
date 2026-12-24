// Lattice and hydration enthalpies (docs/proposals/inorganic-data-tables.md, batch 2), sums of ΔfH° of the NBS tables.
// Two tables: crystals and ions. The plot of the first-row M²⁺ ions shows the double hump of the ligand field.
import type { CrystalPick, IonPick } from '../data/tables/nbs/types.ts';
import { CRYSTAL_CLASSES, CRYSTAL_PICKS, ION_CLASSES, ION_PICKS } from '../data/tables/structure/lattice-picks.ts';
import { NBS_SOURCE } from '../data/tables/nbs/source.ts';
import { baseline, dRow, hydration, lattice, saltHydration, solution } from '../tables/lattice.ts';
import { nbs, plain } from '../tables/potentials.ts';
import { esc } from '../dom.ts';
import { t } from '../i18n/index.ts';
import { main, pair, reportLink, sourcesHtml } from './data.ts';
import { folded, head, page, table, type Col } from './data-tables.ts';
import { lanesOf, link, minus } from './data-organic.ts';
import { HINT, card, chartBox, follow, mini, seg, type Page } from './data-parts.ts';

type View = 'cl2' | 'hyd';
const signed = (v: string) => (v.startsWith('-') ? minus(v) : `+${v}`);
/** printed value without the mark of the errata */
const shown = (v: string) => minus(v.replace('*', ''));
const value = (v: string) => +v.replace('*', '');

/** first-row M²⁺ against the number of d electrons, with the constructed baseline through d⁰, d⁵ and d¹⁰ */
function humps(view: View): string {
  const row = dRow(view);
  const base = baseline(row);
  const [W, H, L, B, T] = [1100, 330, 74, 56, 42];
  const [lo, hi, step] = view === 'cl2' ? [2200, 2900, 100] : [-3000, -2400, 100];
  const x = (n: number) => L + 40 + (n / 10) * (W - L - 100);
  const y = (v: number) => H - B - ((v - lo) / (hi - lo)) * (H - B - T);
  let d = '';
  let pen = false;
  let dots = '';
  for (const r of row) {
    if (!r.v) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${x(r.n).toFixed(1)} ${y(r.v.v).toFixed(1)}`;
    pen = true;
    dots += `<circle cx="${x(r.n).toFixed(1)}" cy="${y(r.v.v).toFixed(1)}" r="5" data-id="${r.id}"><title>${esc(`${view === 'cl2' ? `${r.sym}Cl₂` : `${r.sym}²⁺`}，${minus(r.v.text)} kJ/mol`)}</title></circle>`;
  }
  const curve = Array.from({ length: 51 }, (_, i) => `${i ? 'L' : 'M'}${x(i / 5).toFixed(1)} ${y(base(i / 5)).toFixed(1)}`).join('');
  const ticks = Array.from({ length: (hi - lo) / step + 1 }, (_, i) => lo + i * step)
    .map((v) => `<line class="gr" x1="${L}" x2="${W - 14}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${minus(String(v))}</text>`)
    .join('');
  const xt = row.map((r) => `<text x="${x(r.n)}" y="${H - B + 17}" text-anchor="middle">${r.sym}²⁺</text><text x="${x(r.n)}" y="${H - B + 33}" text-anchor="middle">d${'⁰¹²³⁴⁵⁶⁷⁸⁹'[r.n] ?? '¹⁰'}</text>${r.v ? '' : `<text x="${x(r.n)}" y="${y((lo + hi) / 2)}" text-anchor="middle">${esc(t('dtNoData'))}</text>`}`).join('');
  const title = view === 'cl2' ? 'MCl₂ 的晶格焓 / (kJ/mol)' : 'M²⁺ 的 ΔfH°(aq) − ΔfH°(g) / (kJ/mol)';
  return `<div class="dscroll" tabindex="0" role="group" aria-label="${esc(title)}"><div class="dtrend humps"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${title}；数值见下面的表`)}">${ticks}<path class="base" d="${curve}"/><path d="${d}"/>${dots}${xt}<text x="4" y="16">${esc(title)}</text><text x="${W - 14}" y="16" text-anchor="end">虚线：过 d⁰、d⁵、d¹⁰ 三点的抛物线（构造的基线，不是实验值）</text><text x="${(W + L) / 2}" y="${H - 5}" text-anchor="middle">M²⁺ 的 d 电子数</text></svg></div></div>`;
}

const origin = (species: string) => `${esc(nbs(species).state)}，#${nbs(species).row}`;

export const lattices: Page = (root, sec, tab, q) => {
  const s = page(root, sec, tab);
  const inIons = q !== '' && !CRYSTAL_PICKS.some((p) => [p.zh, p.en].includes(q)) && ION_PICKS.some((p) => [p.zh, p.en].includes(q));
  const na = solution(CRYSTAL_PICKS.find((p) => p.id === 'NaCl')!)!;
  s.wrap.innerHTML = `${head(sec, tab)}
    ${chartBox({ min: 500, max: 3200, step: 300, title: '晶格焓 / (kJ/mol)（298.15 K）', lanes: lanesOf(CRYSTAL_CLASSES, CRYSTAL_PICKS, (p) => p.cls, (p) => ({ id: p.id, x: lattice(p).v, label: `${p.solid}，${lattice(p).text} kJ/mol` })) }, 'latChart')}${HINT}
    <p class="dnote">晶格焓在这里指 MXₙ(s) → Mⁿ⁺(g) + n X⁻(g) 的焓变，取正值：把晶体拆成相距无限远的气态离子需要的热。站内${link('#/inorganic/solids/born-haber', 'Born–Haber 循环')}写的是相反的过程，所以符号相反。</p>
    <p class="dnote">这些是<b>由生成焓算出的实验循环值</b>，不依赖离子模型。它与离子模型（${link('#/inorganic/solids/lattice-energy', '晶格能')}中的 Born–Landé、Kapustinskii 公式）的差别越大，说明键的共价成分越明显，例如银盐。晶格焓也不等于 0 K 的晶格能，NaCl 两者相差几 kJ/mol。</p>
    <p class="dnote">没有氧化物和硫化物：O²⁻(g)、S²⁻(g) 会自发放出电子，不能直接测量，它们的晶格焓要靠模型推出。</p>
    ${folded(CRYSTAL_PICKS.length).replace('class="grid"', 'class="grid" id="crystalGrid"')}
    <h2 class="dh2">第 4 周期的 M²⁺</h2>
    ${seg('humps', 'dtShow', [['cl2', t('dtViewCl2')], ['hyd', t('dtViewHyd')]], 'cl2')}
    <div id="humpChart">${humps('cl2')}</div>${HINT}
    <p class="dnote">如果只看离子半径，从 Ca²⁺ 到 Zn²⁺ 应该平滑变化。实际出现两个“驼峰”，Mn²⁺（d⁵）和两端没有偏离：高自旋的 d⁰、d⁵、d¹⁰ 没有晶体场稳定化能，其他离子因为它而更稳定，见${link('#/inorganic/ligand-field/lfse', '晶体场稳定化能')}。基线只是把这三个离子连起来，偏离量不能精确当作稳定化能。</p>
    <p class="dnote">CaCl₂ 到 CuCl₂ 中金属都是六配位（CrCl₂、CuCl₂ 因 Jahn–Teller 效应而畸变），ZnCl₂ 中是四面体，所以右端的基线会受结构影响。Sc²⁺、Ti²⁺ 没有数据；水溶液中的 V²⁺ 在 NBS 表中也没有。</p>
    <h2 class="dh2">离子的水合焓</h2>
    <p class="dnote"><b>单个离子的水合焓测不出来，</b>因为溶液总是电中性的。“相对于 H⁺”一列把 H⁺ 的水合焓规定为 0，用来比较电荷相同的离子；差值一列对阳离子对应 Mᶻ⁺(g) + z H⁺(aq) + z e⁻(g) → Mᶻ⁺(aq) + z/2 H₂(g)。对整个盐求和时，这些约定全部抵消，得到的是可以测量的量。</p>
    <p class="dnote">例：NaCl 的晶格焓 ${lattice(CRYSTAL_PICKS.find((p) => p.id === 'NaCl')!).text}，两种离子的水合焓之和 ${minus(saltHydration(CRYSTAL_PICKS.find((p) => p.id === 'NaCl')!)!.text)}，相加得溶解焓 ${signed(na.text)} kJ/mol。两个很大的数几乎抵消，所以 NaCl 溶解时温度变化很小。</p>
    ${folded(ION_PICKS.length).replace('class="grid"', 'class="grid" id="ionGrid"')}
    ${sourcesHtml([NBS_SOURCE('全部 ΔfH°；晶格焓、水合焓和溶解焓由本站计算')])}${reportLink()}`;
  const num = <R>(key: string, label: Col<R>['label'], val: (r: R) => string, bold = false): Col<R> => ({ key, label, num: true, val: (r) => value(val(r)), html: (r) => (bold ? `<b>${shown(val(r))}</b>` : shown(val(r))) });
  const go = table<CrystalPick>(s.wrap.querySelector('#crystalGrid')!, {
    rows: CRYSTAL_PICKS,
    id: (p) => p.id,
    text: (p) => `${p.solid} ${plain(p.solid)} ${p.zh} ${p.en}`,
    group: { label: 'dtClass', options: CRYSTAL_CLASSES, of: (p) => p.cls },
    cols: [
      { key: 's', label: 'dtSolid', val: (p) => p.solid, html: (p) => `<b>${esc(p.solid)}</b>` },
      { key: 'name', label: 'dtName', val: (p) => main(p), html: (p) => `<span class="wrapc">${esc(pair(p))}</span>` },
      num('c', 'dtHcat', (p) => lattice(p).cation), num('a', 'dtHan', (p) => lattice(p).anion), num('h', 'dtHsolid', (p) => lattice(p).solid),
      num('v', 'dtLattice', (p) => lattice(p).text, true),
    ],
    detail: (p, box) => {
      const l = lattice(p);
      const [w, sol] = [saltHydration(p), solution(p)];
      const two = p.n > 1 ? `${p.n} ` : '';
      box.innerHTML = card(p.note, `<p>${esc(p.solid)}(s) → ${esc(p.cation)}(g) + ${two}${esc(p.anion)}(g)</p>
        ${mini(['物种', 'ΔfH° / (kJ/mol)', 'NBS 表中的状态与行号'], ([[`${p.cation}(g)`, l.cation], [`${p.anion}(g)`, l.anion], [`${p.solid}(s)`, l.solid]] as const).map(([k, v]) => [esc(k), shown(v), origin(k)]))}
        <p>晶格焓 = ${shown(l.cation)} + ${p.n > 1 ? `${p.n} × ` : ''}(${shown(l.anion)}) − (${shown(l.solid)}) = <b>${l.text} kJ/mol</b>（298.15 K）</p>
        ${w && sol ? `<p>离子水合焓之和 ${minus(w.text)} kJ/mol；溶解焓（无限稀）= ${signed(sol.text)} kJ/mol</p>` : ''}`, p.links);
    },
  }, inIons ? '' : q);
  const goIon = table<IonPick>(s.wrap.querySelector('#ionGrid')!, {
    rows: ION_PICKS,
    id: (p) => p.id,
    text: (p) => `${p.ion} ${plain(p.ion)} ${p.zh} ${p.en}`,
    group: { label: 'dtCharge', options: ION_CLASSES, of: (p) => String(p.z) },
    cols: [
      { key: 'i', label: 'dtIon', val: (p) => p.ion, html: (p) => `<b>${esc(p.ion)}</b>` },
      { key: 'name', label: 'dtName', val: (p) => main(p), html: (p) => `<span class="wrapc">${esc(pair(p))}</span>` },
      { key: 'z', label: 'dtCharge', num: true, val: (p) => p.z, html: (p) => ION_CLASSES[p.z] },
      num('g', 'dtHgas', (p) => hydration(p).gas), num('q', 'dtHaq', (p) => hydration(p).aq), num('d', 'dtHdiff', (p) => hydration(p).raw.text), num('r', 'dtHrel', (p) => hydration(p).rel.text, true),
    ],
    detail: (p, box) => {
      const h = hydration(p);
      const per = `${Math.abs(p.z) > 1 ? `${Math.abs(p.z)} × ` : ''}1536.202`;
      box.innerHTML = card(p.note, `${mini(['物种', 'ΔfH° / (kJ/mol)', 'NBS 表中的状态与行号'], ([[`${p.ion}(g)`, h.gas], [`${p.ion}(aq)`, h.aq]] as const).map(([k, v]) => [esc(k), shown(v), origin(k)]))}
        <p>差值 = ${shown(h.aq)} − (${shown(h.gas)}) = ${minus(h.raw.text)} kJ/mol；相对于 H⁺ = ${minus(h.raw.text)} ${p.z > 0 ? '+' : '−'} ${per} = <b>${minus(h.rel.text)} kJ/mol</b>（298.15 K）</p>
        <p>1536.202 kJ/mol 是 ΔfH°(H⁺, g)；ΔfH°(H⁺, aq) 规定为 0。</p>`, p.links);
    },
  }, inIons ? q : '');
  follow(s.wrap.querySelector('#latChart')!, go);
  const hump = s.wrap.querySelector('#humpChart')!;
  s.wrap.querySelector('.dseg')!.addEventListener('change', (e) => (hump.innerHTML = humps((e.target as HTMLInputElement).value as View)));
  follow(hump, (id) => (CRYSTAL_PICKS.some((p) => p.id === id) ? go : goIon)(id));
  return s;
};
