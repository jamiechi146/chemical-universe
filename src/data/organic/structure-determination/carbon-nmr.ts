// OG-K24 ¹³C NMR 与 DEPT（知识页，可视化类型 nmr-spectrum）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { NmrData } from '../../../knowledge/nmr.ts';

// Typical ¹³C shifts (CDCl₃), rounded; marked tbd until checked against a spectral database.
const data: NmrData = {
  mode: 'C',
  molecules: [
    {
      id: '2-butanone',
      name: '2-丁酮 CH₃COCH₂CH₃',
      tbd: true,
      carbons: [
        { id: 'c1', label: 'C1 (CH₃CO)', delta: 29.4, nH: 3 },
        { id: 'c2', label: 'C2 (C=O)', delta: 209.3, nH: 0 },
        { id: 'c3', label: 'C3 (CH₂)', delta: 36.9, nH: 2 },
        { id: 'c4', label: 'C4 (CH₃)', delta: 7.9, nH: 3 },
      ],
    },
    {
      id: 'ethyl-acetate',
      name: '乙酸乙酯 CH₃COOCH₂CH₃',
      tbd: true,
      carbons: [
        { id: 'co', label: 'C=O', delta: 171.1, nH: 0 },
        { id: 'och2', label: 'OCH₂', delta: 60.4, nH: 2 },
        { id: 'ch3co', label: 'CH₃CO', delta: 21.0, nH: 3 },
        { id: 'ch3', label: 'CH₃', delta: 14.2, nH: 3 },
      ],
    },
    {
      id: 'ethylbenzene',
      name: '乙苯 C₆H₅CH₂CH₃',
      tbd: true,
      carbons: [
        { id: 'ipso', label: 'C1（ipso）', delta: 144.2, nH: 0 },
        { id: 'o', label: 'C2/C6', delta: 127.9, nH: 1, n: 2 },
        { id: 'm', label: 'C3/C5', delta: 128.4, nH: 1, n: 2 },
        { id: 'p', label: 'C4', delta: 125.7, nH: 1 },
        { id: 'ch2', label: 'CH₂', delta: 28.9, nH: 2 },
        { id: 'ch3', label: 'CH₃', delta: 15.6, nH: 3 },
      ],
    },
    {
      id: 'tert-butanol',
      name: '叔丁醇 (CH₃)₃COH',
      tbd: true,
      carbons: [
        { id: 'c', label: 'C–OH', delta: 69.1, nH: 0 },
        { id: 'ch3', label: '(CH₃)₃', delta: 31.3, nH: 3, n: 3 },
      ],
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'carbon-nmr',
  title: '¹³C NMR 与 DEPT（¹³C NMR and DEPT）',
  viz: 'nmr-spectrum',
  data,
  defaults: { mol: '2-butanone', dept: 'bb', pick: 2 },
  formulas: [
    {
      tex: String.raw`\text{宽带去偶：每种化学环境的碳一条单峰（0–220 ppm）}`,
      note: '¹³C 天然丰度约 1.1%，C–C 耦合可以忽略；照射全部质子消去 C–H 耦合后，每种不等价的碳只出一条线。峰高不与碳原子数成正比（NOE 与弛豫时间不同），季碳通常较弱。',
    },
    {
      tex: String.raw`\text{DEPT-90: CH}\ (+);\qquad \text{DEPT-135: CH, CH}_3\ (+),\ \text{CH}_2\ (-),\ \text{C 不出峰}`,
      note: 'DEPT 通过 ¹H→¹³C 极化转移区分与碳相连的氢的数目；季碳没有直接相连的氢，在 DEPT 谱中不出现。',
    },
  ],
  conventions: [
    '化学位移取常见文献的典型值（CDCl₃），已取整，尚未与谱图数据库核对（待核实）。',
    '宽带去偶谱中的峰高只是示意（季碳画得较低）；DEPT 谱中只表示正、负和有无，不表示真实强度。',
  ],
  steps: [
    { title: '化学位移范围', text: '2-丁酮的羰基碳约 209 ppm，sp³ 碳在 0–50 ppm。羰基碳（酮、醛 190–220，羧酸及其衍生物 160–180）、芳香与烯烃碳（110–160）、连氧碳（50–90）各有特征区域。' },
    { title: '等价的碳', text: '乙苯有 8 个碳但只有 6 条线：邻位的两个碳等价，间位的两个碳也等价。叔丁醇的三个甲基等价，只出一条线。' },
    { title: 'DEPT-135', text: '切换到 DEPT-135：CH₃ 和 CH 向上，CH₂ 向下，季碳（2-丁酮的 C=O、乙苯的 ipso 碳）消失。' },
    { title: 'DEPT-90', text: 'DEPT-90 只显示 CH。三张谱对照起来，就能确定每个碳上连有几个氢。' },
  ],
  crossLinks: ['organic/structure-determination/proton-nmr'],
  prerequisites: ['organic/structure-determination/proton-nmr'],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：¹³C NMR 相关章节（章节号待核实）',
    'R. M. Silverstein, F. X. Webster, D. J. Kiemle, Spectrometric Identification of Organic Compounds, 7th ed., Wiley, 2005（¹³C 化学位移与 DEPT）',
  ],
};

export default item;
