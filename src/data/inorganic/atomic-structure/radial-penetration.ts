// IN-K04 径向分布、钻穿与屏蔽（知识页，可视化类型 atomic-orbital 的 radial-compare 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { RadialData } from '../../../knowledge/radial-compare.ts';

const data: RadialData = { mode: 'radial-compare' };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'radial-penetration',
  title: '径向分布、钻穿与屏蔽（Radial distribution, penetration and shielding）',
  viz: 'atomic-orbital',
  data,
  defaults: { set: 'n3', Z: 11, model: 'same', r0: 0.25, zoom: 1, core: true },
  formulas: [
    {
      tex: String.raw`P_{nl}(r)=r^{2}R_{nl}(r)^{2},\qquad \int_0^\infty P_{nl}(r)\,dr=1`,
      note: '径向分布函数。这里用类氢原子的 R(r)，把核电荷 Z 换成有效核电荷 Z*。它有 n − l 个峰。',
    },
    {
      tex: String.raw`w(r_0)=\int_0^{r_0}P_{nl}(r)\,dr`,
      note: '在半径 r₀ 以内找到电子的概率。r₀ 很小时，R 正比于 r 的 l 次方，所以 w 正比于 r₀ 的 2l + 3 次方：l 越小，越容易到达核附近。',
    },
    {
      tex: String.raw`\begin{aligned}\Delta E&=-\left\langle \frac{N_c}{r}-V_c(r)\right\rangle\\ V_c(r)&=\frac{Q_c(r)}{r}+\int_r^\infty\frac{\rho_c(r')}{r'}\,dr'\end{aligned}`,
      note: '钻穿带来的稳定化（原子单位，一级近似）。下标 c 表示内层：N 是内层电子总数，ρ 是它们的径向分布，Q(r) 是半径 r 以内的内层电子数，V(r) 是它们产生的排斥势能。电子完全在内层以外时，ΔE = 0，内层电子完全屏蔽。',
    },
    {
      tex: String.raw`E_{ns}<E_{np}<E_{nd}<E_{nf}`,
      note: '多电子原子中，同一主层的次序。类氢原子没有内层电子，这几个亚层简并。n 不同时没有固定次序，例如 4s 与 3d。',
    },
  ],
  conventions: [
    '有效核电荷用 Slater 规则（Miessler 2.2.4 的分组）计算。空的亚层按“把一个外层电子移到那里”处理。',
    '内层电子指被比较的轨道以外的所有电子。内层半径是包含 90% 内层电子的半径，这个比例是人为选定的（示意）。',
    '径向函数保留整数 n，没有使用 Slater 的有效主量子数 n*，也没有交换作用和自洽计算。所以只看相对大小，不要引用数值。',
    '不同 Z* 的类氢函数彼此不严格正交；“全部取同一个值”时没有这个问题。',
  ],
  steps: [
    { title: '看靠近核的小峰', text: '默认比较 Na 的 3s、3p、3d，三者取相同的有效核电荷。把横轴范围调到 0.2：3s 在灰色的内层区域里有两个小峰，3p 有一个，3d 没有。' },
    { title: '钻穿的次序', text: '竖线 r₀ 取内层半径的 0.25 倍时，线内的概率是 3s > 3p > 3d。l 越大，离心作用越强，电子越难靠近核。' },
    { title: '半径取得大一些', text: '把 r₀ 调到 1：3p 在线内的概率反而超过 3s，因为 3p 的内峰正好落在内层边缘。所以“钻穿”不能只看总概率；越靠近核，吸引越强，右栏的吸引能仍是 3s 最大。' },
    { title: '屏蔽与能级分裂', text: '钻进内层的电子不再被完全屏蔽，能量降低。3s 降得最多，3d 几乎不降，所以能量 3s < 3p < 3d。这就是同一主层分裂成亚层的原因。' },
    { title: '4s 与 3d', text: '比较“4s / 3d”，有效核电荷选“各自的 Slater 值”，把 Z 从 21 调到 30：3d 迅速收缩，最可几半径远小于 4s。所以 3d 电子受核吸引更强，阳离子先失去 4s。' },
    { title: '4f 深埋在内部', text: '比较“6s / 5d / 4f”，选“各自的 Slater 值”：4f 的峰在内层半径以内，6s 在很远的外面。这解释了镧系元素的化学性质为什么相近。' },
  ],
  crossLinks: ['inorganic/atomic-structure/effective-charge', 'inorganic/atomic-structure/relativistic-lanthanide'],
  prerequisites: ['inorganic/atomic-structure/atomic-orbitals'],
  sources: [
    'G. L. Miessler, P. J. Fischer, D. A. Tarr, Inorganic Chemistry, 5th ed., Pearson, 2014：第 2 章，2.2.2（Radial Functions）、2.2.4 Shielding',
    'T. L. Brown 等, Chemistry: The Central Science, 12th ed., Pearson, 2012：第 7 章，7.2 Effective Nuclear Charge',
  ],
};

export default item;
