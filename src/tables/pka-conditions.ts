// Short form of the dataset's remark for the pKa table: ionic strength if given, otherwise concentration, plus the
// kind of constant. The full remark is shown unchanged in the detail of the row.
export function conditions(remark: string): string {
  const r = remark.replace(/\s+/g, ' ');
  const out: string[] = [];
  const I = r.match(/\bI\s*([=<~])\s*([\d.]+(?:\s*(?:to|-)\s*[\d.]+)?)\s*(\([A-Za-z0-9,\s]+\))?/);
  const C = r.match(/\b(C|m)\s*=\s*([\d.x^-]+(?:\s*(?:to|-)\s*[\d.]+)?)/);
  const range = (s: string) => s.replace(/\s*(?:to|(?<=\d)-(?=[\d.]))\s*/, '–').replace(/x10-(\d)/, ' × 10⁻$1').replace(/⁻(\d)/, (_, d: string) => '⁻' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
  if (I) out.push(`I ${I[1]} ${range(I[2])}${I[3] ? ` ${I[3]}` : ''}`);
  else if (C) out.push(`${C[1] === 'C' ? 'c' : 'm'} = ${range(C[2])} mol/${C[1] === 'C' ? 'L' : 'kg'}`);
  if (/mixed/i.test(r)) out.push('混合常数');
  else if (/concentration constant/i.test(r)) out.push('浓度常数');
  if (/thermodynamic data/i.test(r)) out.push('由热力学数据计算');
  if (/activity corrections/i.test(r)) out.push('含活度校正');
  return out.join('；') || '—';
}
