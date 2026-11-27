// OG-K23 ¹H NMR：化学位移与自旋耦合裂分（知识页，可视化类型 nmr-spectrum）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { NmrData } from '../../../knowledge/nmr.ts';

// Typical shifts (CDCl₃) and coupling constants, rounded; marked tbd until checked against a spectral database.
const data: NmrData = {
  mode: 'H',
  molecules: [
    {
      id: 'ethyl-acetate',
      name: '乙酸乙酯 CH₃COOCH₂CH₃',
      tbd: true,
      groups: [
        { id: 'a', label: 'CH₃CO', n: 3, delta: 2.05, couplings: [] },
        { id: 'b', label: 'OCH₂', n: 2, delta: 4.12, couplings: [{ J: 7.1, n: 3 }] },
        { id: 'c', label: 'CH₃', n: 3, delta: 1.26, couplings: [{ J: 7.1, n: 2 }] },
      ],
    },
    {
      id: '2-chloropropane',
      name: '2-氯丙烷 (CH₃)₂CHCl',
      tbd: true,
      groups: [
        { id: 'a', label: 'CH₃', n: 6, delta: 1.52, couplings: [{ J: 6.5, n: 1 }] },
        { id: 'b', label: 'CHCl', n: 1, delta: 4.15, couplings: [{ J: 6.5, n: 6 }] },
      ],
    },
    {
      id: 'propanal',
      name: '丙醛 CH₃CH₂CHO',
      tbd: true,
      groups: [
        { id: 'a', label: 'CHO', n: 1, delta: 9.79, couplings: [{ J: 1.4, n: 2 }] },
        { id: 'b', label: 'CH₂', n: 2, delta: 2.46, couplings: [{ J: 7.4, n: 3 }, { J: 1.4, n: 1 }] },
        { id: 'c', label: 'CH₃', n: 3, delta: 1.13, couplings: [{ J: 7.4, n: 2 }] },
      ],
    },
    {
      id: 'ab',
      name: 'AB 体系（两个相互耦合的质子，示意）',
      groups: [],
      ab: { deltaA: 3.95, deltaB: 3.85, J: 12 },
    },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'proton-nmr',
  title: '¹H NMR：化学位移与自旋耦合裂分（¹H NMR）',
  viz: 'nmr-spectrum',
  data,
  defaults: { mol: 'ethyl-acetate', mhz: 400, w: 1, pick: 2, integ: true },
  formulas: [
    {
      tex: String.raw`\delta=\frac{\nu-\nu_\mathrm{TMS}}{\nu_0}\times10^6\ \ (\mathrm{ppm})`,
      note: '化学位移与仪器频率无关；耦合常数 J 以 Hz 为单位，与仪器频率无关。所以在 ppm 坐标上，多重峰的宽度随仪器频率升高而变窄。',
    },
    {
      tex: String.raw`n\ \text{个等价邻位氢}\ \Rightarrow\ n+1\ \text{重峰，强度比为二项式系数}`,
      note: '一级谱（n + 1 规律）：适用于耦合的两组质子化学位移差远大于耦合常数（Δν ≫ J）的情况。与两组不等价的邻位氢耦合时，依次分裂（如 dd、qd）。',
    },
    {
      tex: String.raw`C=\tfrac12\sqrt{\Delta\nu^2+J^2},\quad \nu=\nu_0\pm\left(C\pm\tfrac J2\right),\quad I_\text{内}:I_\text{外}=(1+\sin2\theta):(1-\sin2\theta),\ \sin2\theta=\frac{J}{2C}`,
      note: 'AB 体系（两个强耦合质子）的精确解：Δν 与 J 相近时内侧两条线变强、外侧变弱（“屋顶效应”），不再符合 n + 1 规律。',
    },
  ],
  conventions: [
    '化学位移与 J 取常见文献的典型值（CDCl₃，室温），已取整，尚未与谱图数据库核对（待核实）；AB 体系的数值是示意。',
    '谱线用 Lorentz 线形，半高半宽可调；积分曲线面积正比于质子数。忽略二级效应（AB 例子除外）、¹³C 卫星峰和溶剂峰。',
    'ppm 坐标从右向左增大（屏蔽 → 去屏蔽），与常规谱图一致。',
  ],
  steps: [
    { title: '化学位移', text: '乙酸乙酯有三组信号：与氧相连的 OCH₂ 去屏蔽最强（约 4.1 ppm），羰基旁的 CH₃ 约 2.0 ppm，末端 CH₃ 约 1.3 ppm。电负性原子和 π 体系的去屏蔽使信号移向低场（左边）。' },
    { title: '积分', text: '积分曲线三段高度之比为 3 : 2 : 3，等于各组质子的个数。' },
    { title: 'n + 1 规律', text: 'OCH₂ 与 3 个 CH₃ 氢耦合，裂分为四重峰（1:3:3:1）；CH₃ 与 2 个 CH₂ 氢耦合，为三重峰（1:2:1）；羰基旁的 CH₃ 没有邻位氢，是单峰。2-氯丙烷的 CH 与 6 个等价 CH₃ 氢耦合，为七重峰。' },
    { title: '两种不同的耦合', text: '丙醛的 CH₂ 同时与 CH₃（J ≈ 7.4 Hz）和 CHO（J ≈ 1.4 Hz）耦合，裂分为 qd（四重峰的每条线再裂分为两条）。' },
    { title: '仪器频率', text: '把仪器频率从 60 MHz 调到 800 MHz：J 不变（Hz），多重峰在 ppm 坐标上越来越窄、相互分得越开。切换到 AB 体系，低频时 Δν/J 小，出现明显的屋顶效应；高频时接近两组二重峰。' },
  ],
  crossLinks: ['organic/structure-determination/carbon-nmr'],
  prerequisites: [],
  sources: [
    'J. Clayden, N. Greeves, S. Warren, Organic Chemistry, 2nd ed., Oxford University Press, 2012：¹H NMR 相关章节（章节号待核实）',
    'R. M. Silverstein, F. X. Webster, D. J. Kiemle, Spectrometric Identification of Organic Compounds, 7th ed., Wiley, 2005（化学位移与耦合常数表）',
  ],
};

export default item;
