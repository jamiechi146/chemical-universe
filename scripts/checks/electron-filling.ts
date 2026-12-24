// Checks of the visualization type "electron-filling": all 118 neutral atoms agree with the periodic table (data
// table T01, NIST), the list of exceptions is complete and holds nothing superfluous, Pauli and Hund hold at every
// stage of filling, and ions keep the electron count.
import type { Knowledge } from '../../src/knowledge/types.ts';
import { EXCEPTIONS, ION_EXCEPTIONS, LAST_WITH_DATA, ORDER, atomConf, boxes, cap, cationByRule, chargeRange, conf, confText, electrons, name, partial, place, ruleConf, unpaired, type Conf } from '../../src/knowledge/aufbau.ts';
import { ELEMENTS } from '../../src/data/tables/elements/elements.generated.ts';
import { isIrregular, occupation } from '../../src/tables/elements.ts';

const same = (a: Conf, b: Conf) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every((s) => (a[s] ?? 0) === (b[s] ?? 0));

export default function check(items: [string, Knowledge][]): string[] {
  const out: string[] = [];
  if (ELEMENTS.length !== 118) out.push('周期表应有 118 种元素');
  if (ORDER.map(({ n, l }) => name(n, l)).join(' ') !== '1s 2s 2p 3s 3p 4s 3d 4p 5s 4d 5p 6s 4f 5d 6p 7s 5f 6d 7p') out.push('填入次序不对');
  for (const e of ELEMENTS) {
    const c = atomConf(e.z);
    if (electrons(c) !== e.z) out.push(`${e.sym}: 电子数 ${electrons(c)} 不等于 ${e.z}`);
    if (e.conf) {
      if (!same(c, Object.fromEntries(occupation(e.conf)))) out.push(`${e.sym}: ${confText(c)} 与周期表 ${e.conf} 不一致`);
      if (isIrregular(e.z, e.conf) !== e.z in EXCEPTIONS) out.push(`${e.sym}: 例外表与周期表不一致`);
      if (e.z > LAST_WITH_DATA) out.push(`${e.sym}: 周期表已有数据，LAST_WITH_DATA 需要更新`);
    } else {
      if (e.z <= LAST_WITH_DATA) out.push(`${e.sym}: 周期表没有数据，界面却显示有`);
      if (!same(c, ruleConf(e.z))) out.push(`${e.sym}: 没有数据时只能显示规则的结果`);
    }
    // every stage of filling and every charge offered
    const [lo, hi] = chargeRange(e.z);
    for (let q = lo; q <= hi; q++) {
      const ion = conf(e.z, q);
      if (electrons(ion) !== e.z - q) out.push(`${e.sym} ${q}: 离子的电子数不对`);
      if (q > 0 && electrons(cationByRule(e.z, q)) !== e.z - q) out.push(`${e.sym} ${q}: 规则给出的电子数不对`);
      for (const [s, k] of Object.entries(ion)) if (k < 0 || k > cap('spdf'.indexOf(s[1]))) out.push(`${e.sym} ${q}: ${s} 的电子数超出容量`);
      // d-block ions of charge 2 and 3 (Sc-Zn, Y-Cd, Hf-Hg) have lost their outer s electrons
      if ((q === 2 || q === 3) && ((e.z >= 21 && e.z <= 30) || (e.z >= 39 && e.z <= 48) || (e.z >= 72 && e.z <= 80))) {
        const n = e.z <= 30 ? 4 : e.z <= 48 ? 5 : 6;
        if (ion[name(n, 0)]) out.push(`${e.sym}${q}+: d 区离子仍有 ${n}s 电子`);
      }
    }
    for (let k = 0; k <= e.z; k++) if (electrons(partial(c, k)) !== k) out.push(`${e.sym}: 填入 ${k} 个电子时总数不对`);
  }
  for (const key of Object.keys(ION_EXCEPTIONS)) {
    const [Z, q] = key.split('+').map(Number);
    if (same(conf(Z, q), cationByRule(Z, q))) out.push(`离子例外 ${key} 是多余的`);
  }
  // Hund and Pauli in every subshell
  for (let l = 0; l <= 3; l++) for (let k = 0; k <= cap(l); k++) {
    const b = boxes(l, k);
    const up = b.filter((x) => x[0]).length;
    const down = b.filter((x) => x[1]).length;
    if (up + down !== k || up !== Math.min(k, 2 * l + 1)) out.push(`l = ${l}, k = ${k}: 方框图违反 Hund 规则`);
    if (k) { const p = place(l, k - 1); if (!b[p.box][p.up ? 0 : 1]) out.push(`l = ${l}, k = ${k}: 最后一个电子的位置不对`); }
  }
  // textbook values
  for (const [Z, q, text, u] of [[24, 0, '[Ar] 3d⁵ 4s¹', 6], [26, 2, '[Ar] 3d⁶', 4], [26, 3, '[Ar] 3d⁵', 5], [29, 0, '[Ar] 3d¹⁰ 4s¹', 1], [46, 0, '[Kr] 4d¹⁰', 0], [64, 3, '[Xe] 4f⁷', 7], [28, 1, '[Ar] 3d⁹', 1], [50, 2, '[Kr] 4d¹⁰ 5s²', 0], [17, -1, '[Ar]', 0]] as const) {
    const c = conf(Z, q);
    if (confText(c, q ? 'ion' : 'atom') !== text || unpaired(c) !== u) out.push(`Z = ${Z}, q = ${q}: 得到 ${confText(c, q ? 'ion' : 'atom')}，${unpaired(c)} 个未成对电子，应为 ${text}，${u} 个`);
  }
  for (const [id, k] of items) {
    const v = k.defaults ?? {};
    const Z = Number(v.Z);
    if (!(Z >= 1 && Z <= 118) || !(Number(v.k) >= 0 && Number(v.k) <= Z - Number(v.q))) out.push(`${id}: 默认参数超出范围`);
  }
  return out;
}
