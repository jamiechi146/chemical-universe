// Example knowledge item for the example page #/dev/knowledge (not in any catalogue). Real items are added
// as src/data/<subject>/<module>/<item>.ts once a knowledge catalogue has been approved.
import type { Knowledge } from './types.ts';

const demo: Knowledge = {
  kind: 'knowledge',
  id: 'hydrogen-like-orbitals',
  title: '类氢原子轨道（Hydrogen-like orbitals）',
  viz: 'atomic-orbital',
  defaults: { n: 3, l: 2, m: 0, Z: 1, iso: 0.2, nodes: true },
  formulas: [
    {
      tex: String.raw`\psi_{nlm}(r,\theta,\varphi)=R_{nl}(r)\,S_{lm}(\theta,\varphi)`,
      note: '适用于类氢原子（只有一个电子）：非相对论薛定谔方程，原子核看作不动的点电荷。多电子原子只能近似使用。',
    },
    {
      tex: String.raw`R_{nl}(r)=N_{nl}\,e^{-\rho/2}\rho^{\,l}\,L^{(2l+1)}_{n-l-1}(\rho),\qquad \rho=\frac{2Zr}{na_0}`,
      note: '广义拉盖尔多项式 L；归一化常数 N 使 ∫₀^∞ R² r² dr = 1。',
    },
    {
      tex: String.raw`P(r)=r^{2}R_{nl}(r)^{2}`,
      note: '径向分布函数：在半径 r 到 r + dr 的球壳内找到电子的概率为 P(r) dr。',
    },
    {
      tex: String.raw`N_{\text{径向}}=n-l-1,\qquad N_{\text{角向}}=l,\qquad N_{\text{总}}=n-1`,
      note: '径向节面是球面（R = 0），角向节面是过原子核的平面或锥面（S = 0）。',
    },
    {
      tex: String.raw`\langle r\rangle=\frac{a_0}{2Z}\left[3n^{2}-l(l+1)\right],\qquad E_n=-\frac{Z^{2}}{2n^{2}}\,E_\mathrm{h}`,
      note: '类氢原子的能量只与 n 有关（同一 n 的各轨道简并）；E_h 为哈特里能量。',
    },
  ],
  conventions: [
    '使用实函数形式的轨道（实球谐函数 S_lm）：m > 0 取 cos(mφ)，m < 0 取 sin(|m|φ)。',
    '缔合勒让德函数不含 Condon–Shortley 相位因子 (−1)^m，所以 m = +1 对应 p_x，m = −1 对应 p_y。改用其他约定时，部分轨道的整体符号会相反，形状和节面不变。',
    '长度以玻尔半径 a₀ 为单位。',
    '等值面取网格上 |ψ| 最大值的一个比例（示意），不是包含固定概率的包络面。',
  ],
  steps: [
    { title: '选择量子数', text: 'n = 1, 2, …；l = 0 … n − 1；m = −l … l。轨道的形状由 l 和 m 决定，大小主要由 n 和 Z 决定。' },
    { title: '径向节面', text: '把 n 增大而 l 不变，内层会多出球形节面；右栏 R(r) 曲线在节面处过零、改变符号。' },
    { title: '角向节面', text: 'l 决定过原子核的节面数：p 轨道一个平面，d 轨道两个（平面或锥面），f 轨道三个。d_z² 的两个锥面与 z 轴夹角为 54.7°。' },
    { title: '相位', text: '蓝色为 ψ > 0，橙色为 ψ < 0；相位相反的区域被节面隔开。成键时只有相位匹配的重叠才是有利的。' },
    { title: '核电荷 Z', text: 'Z 增大时轨道按 1/Z 收缩（右栏的半径刻度随之变小），形状和节面数不变。' },
  ],
  crossLinks: ['organic/substitution/sn2'],
  prerequisites: [],
  sources: [],
};

export default demo;
