// OG-K22 轨道对称守恒与 Woodward–Hoffmann 规则（知识页，可视化类型 huckel）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { HuckelData } from '../../../knowledge/huckel.ts';

const data: HuckelData = { mode: 'wh', nMin: 4, nMax: 8 };

const item: Knowledge = {
  kind: 'knowledge',
  id: 'woodward-hoffmann',
  title: '轨道对称守恒与 Woodward–Hoffmann 规则（Electrocyclic reactions）',
  viz: 'huckel',
  data,
  defaults: { n: 4, light: 'thermal', mode: 'con', p: 1 },
  formulas: [
    {
      tex: String.raw`c_{jk}\propto\sin\frac{jk\pi}{n+1}\quad\Rightarrow\quad c_{1k}\,c_{nk}=(-1)^{k+1}c_{1k}^2`,
      note: '直链多烯第 k 个 Hückel 轨道两端系数的关系：k 为奇数时两端同号，k 为偶数时两端异号。',
    },
    {
      tex: String.raw`c_1c_n<0\Rightarrow\text{顺旋},\qquad c_1c_n>0\Rightarrow\text{对旋}`,
      note: '前线轨道分析：闭环时两端 p 轨道要转动 90° 形成新的 σ 键；只有相遇的两个瓣相位相同（成键）的转动方式是允许的。加热时看基态的 HOMO，光照时看激发态中被一个电子占据的原 LUMO。',
    },
    {
      tex: String.raw`4n\ \pi:\ \Delta\to\text{顺旋},\ h\nu\to\text{对旋};\qquad 4n+2\ \pi:\ \Delta\to\text{对旋},\ h\nu\to\text{顺旋}`,
      note: 'Woodward–Hoffmann 规则（电环化反应）。完整的推导是轨道关联图：顺旋保持 C₂ 轴，对旋保持镜面 σ，按对称性把反应物与产物的轨道一一关联；这里给出的前线轨道判断与之等价。',
    },
  ],
  conventions: [
    '轨道由直链 Hückel 法算出；图中多烯画成侧视的直线，两端 p 轨道在纸面内转动，只是示意，实际转动是绕 C1–C2 和 C(n−1)–Cn 键进行的。',
    '对称标记：轨道 k 在镜面 σ 下 k 为奇数时对称（S）、偶数时反对称（A）；在 C₂ 轴下正好相反。',
    '只讨论电环化反应；环加成和 σ 迁移遵守同一原理，但需要考虑两个组分或迁移基团的轨道。',
  ],
  steps: [
    { title: '4π 电子，加热', text: '丁二烯的 HOMO 是 ψ2，两端系数异号。顺旋时 C1 的上瓣与 C4 的下瓣相遇，相位相同，成键：热顺旋是允许的；改成对旋，两端相遇的瓣相位相反，禁阻。' },
    { title: '4π 电子，光照', text: '光激发把一个电子从 ψ2 送到 ψ3，ψ3 两端同号，于是对旋允许、顺旋禁阻——与加热时正好相反。' },
    { title: '6π 电子', text: '己三烯的 HOMO 是 ψ3，两端同号：热对旋允许；光照时看 ψ4，两端异号：光顺旋允许。' },
    { title: '立体化学的后果', text: '顺旋与对旋给出不同的立体异构体：例如 (2E,4Z,6E)-辛三烯加热对旋闭环得到顺-5,6-二甲基环己二烯，光照顺旋得到反式产物。' },
    { title: '规则', text: '右栏的表由程序对 4、6、8 π 电子体系分别计算得出：4n 体系热顺旋、光对旋；4n + 2 体系热对旋、光顺旋。' },
  ],
  crossLinks: ['organic/pericyclic/electrocyclic-4pi', 'organic/pericyclic/electrocyclic-6pi', 'organic/pericyclic/photo-2plus2', 'organic/pericyclic/cope'],
  prerequisites: ['organic/structure-bonding/huckel-polyenes', 'organic/structure-bonding/frontier-orbitals'],
  sources: [
    'R. B. Woodward, R. Hoffmann, J. Am. Chem. Soc. 1965, 87, 395（电环化反应的立体化学）',
    'R. B. Woodward, R. Hoffmann, The Conservation of Orbital Symmetry, Verlag Chemie / Academic Press, 1970',
    'I. Fleming, Molecular Orbitals and Organic Chemical Reactions, Wiley, 2009（前线轨道分析；章节号待核实）',
  ],
};

export default item;
