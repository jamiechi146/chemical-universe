// Standard electrode potentials (docs/proposals/inorganic-data-tables.md, batch 2). Every value is computed here from
// ΔfG° of the NBS tables, or from lg K of minteq.v4.dat, so the detail card can show the whole calculation.
import type { CoupleGroup, CouplePick, Medium } from '../data/tables/nbs/types.ts';
import { COUPLE_GROUPS, COUPLE_PICKS } from '../data/tables/electrochemistry/couple-picks.ts';
import { MINTEQ_E, NBS_SOURCE } from '../data/tables/nbs/source.ts';
import { coupleName, nbs, plain, potential } from '../tables/potentials.ts';
import { esc } from '../dom.ts';
import { t } from '../i18n/index.ts';
import { reportLink, sourcesHtml } from './data.ts';
import { folded, head, page, table } from './data-tables.ts';
import { lanesOf, link, minus, type ChartSpec } from './data-organic.ts';
import { HINT, card, chartBox, follow, mini, seg, type Page } from './data-parts.ts';

const medium = (m: Medium) => t(m === 'acid' ? 'dtAcid' : 'dtBase');
const V = (p: CouplePick) => minus(potential(p).text);

/** how the value follows from the source, term by term */
function working(p: CouplePick): string {
  const { eq, n, terms, dG } = potential(p);
  const first = `<p><b>${esc(t('dtHalf'))}</b> ${esc(eq)}</p><p><b>${esc(t('dtStd'))}</b> 298.15 K，1 bar，${esc(medium(p.medium))}</p>`;
  if (p.lgK)
    return `${first}${mini(['minteq.v4.dat 中的反应', '系数', 'lg K'], p.lgK.map(([k, r, v]) => [esc(r), minus(String(k)), minus(v)]))}
      <p>E° = (RT ln 10 / F) × Σ(系数 × lg K) / n = 0.05916 V × (${esc(p.lgK.map(([k, , v]) => `${k < 0 ? '−' : ''}${Math.abs(k) === 1 ? '' : `${Math.abs(k)} × `}${+v < 0 ? `(${minus(v)})` : v}`).join(' + '))}) / ${n} = <b>${V(p)} V</b></p>`;
  const row = ([k, s, g]: [number, string, string]) => {
    const r = nbs(s);
    return [minus(`${k > 0 ? '+' : ''}${k}`), esc(s), minus(g.replace('*', '')) + (g.includes('*') ? '（1989 年勘误值）' : ''), `${esc(r.state)}，#${r.row}`];
  };
  return `${first}${mini(['系数（右侧为正）', '物种', 'ΔfG° / (kJ/mol)', 'NBS 表中的状态与行号'], terms.map(row))}
    <p>ΔrG° = Σ(系数 × ΔfG°) = ${esc(minus((dG + 0).toFixed(2)))} kJ/mol（e⁻ 按约定不计入）；E° = −ΔrG° / (nF)，n = ${n}，得 <b>${V(p)} V</b></p>`;
}

export const potentials: Page = (root, sec, tab, q) => {
  const s = page(root, sec, tab);
  const spec = (m: Medium): ChartSpec => ({
    min: -3.2, max: 3.2, step: 0.4, title: `E° / V（298.15 K，1 bar，${medium(m)}）`,
    lanes: lanesOf(COUPLE_GROUPS, COUPLE_PICKS.filter((p) => p.medium === m), (p) => p.group, (p) => ({ id: p.id, x: potential(p).E, label: `${coupleName(p)}，E° = ${V(p)} V` })).filter((l) => l.marks.length),
  });
  // a search result names a couple; the chart starts with its medium
  const start: Medium = COUPLE_PICKS.find((p) => coupleName(p) === q)?.medium ?? 'acid';
  s.wrap.innerHTML = `${head(sec, tab)}
    ${seg('medium', 'dtMedium', [['acid', t('dtAcid')], ['base', t('dtBase')]], start)}
    <div id="potChart">${chartBox(spec(start))}</div>${HINT}
    <p class="dnote">写成还原反应。越靠右，左边的物种（氧化型）越容易得电子，氧化性越强；越靠左，右边的物种（还原型）还原性越强。这是热力学判断，不说明反应快慢。</p>
    <p class="dnote"><b>E° 不能相加，nE° 才能相加，</b>因为与 ΔG° 成正比的是 nE°。例如 Cu²⁺/Cu = (1 × 0.161 + 1 × 0.518) / 2 = 0.339 V，不是两者之和 0.679 V。${link('#/inorganic/redox/latimer-frost', 'Latimer 图与 Frost 图')}就是这样算的。</p>
    <p class="dnote"><b>和课本数值常有差别。</b>表中的值都由本站用同一套热力学数据算出，所以彼此一致；教材的数值来自不同年代的测量，相差几 mV 到几十 mV 很常见，差别较大的在备注中写明。标准压力取 1 bar 还是 1 atm，影响不到 1 mV。</p>
    <p class="dnote">标准态中 H⁺（或 OH⁻）的活度为 1，即 pH 0（或 pH 14）。半反应含 H⁺ 或 OH⁻ 时，改变 pH 会改变电势，见${link('#/inorganic/redox/pourbaix', 'Pourbaix 图')}。</p>
    <p class="dnote">暂无数据：钛的各电对，以及含 NH₃OH⁺、H₃PO₃、H₃PO₂ 的电对，没有找到可以公开使用的可靠来源。</p>
    ${folded(COUPLE_PICKS.length)}${sourcesHtml([NBS_SOURCE('除铬、钒、锰的 7 个电对以外，全部电对所用的 ΔfG°；电势由本站计算'), MINTEQ_E])}${reportLink()}`;
  const go = table<CouplePick>(s.wrap.querySelector('.grid')!, {
    rows: COUPLE_PICKS,
    id: (p) => p.id,
    text: (p) => [coupleName(p), plain(coupleName(p)), potential(p).eq, plain(potential(p).eq), p.el, medium(p.medium)].join(' '),
    group: { label: 'dtClass', options: COUPLE_GROUPS, of: (p) => p.group as CoupleGroup },
    cols: [
      { key: 'c', label: 'dtCouple', val: (p) => coupleName(p), html: (p) => `<b>${esc(coupleName(p))}</b>` },
      { key: 'eq', label: 'dtHalf', val: (p) => potential(p).eq, html: (p) => `<span class="wrapc">${esc(potential(p).eq)}</span>` },
      { key: 'm', label: 'dtMedium', val: (p) => p.medium, html: (p) => esc(medium(p.medium)) },
      { key: 'n', label: 'dtN', num: true, val: (p) => potential(p).n, html: (p) => String(potential(p).n) },
      { key: 'E', label: 'dtE', num: true, val: (p) => potential(p).E, html: (p) => `<b>${V(p)}</b>` },
      { key: 'src', label: 'dtSource', val: (p) => (p.lgK ? 'minteq' : 'NBS'), html: (p) => (p.lgK ? 'minteq.v4' : 'NBS') },
    ],
    detail: (p, box) => (box.innerHTML = card(p.note, working(p), p.links)),
  }, q);
  const chartEl = s.wrap.querySelector('#potChart')!;
  s.wrap.querySelector('.dseg')!.addEventListener('change', (e) => (chartEl.innerHTML = chartBox(spec((e.target as HTMLInputElement).value as Medium))));
  follow(chartEl, go);
  return s;
};
