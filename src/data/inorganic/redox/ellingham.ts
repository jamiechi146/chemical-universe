// IN-K71 Ellingham 图与金属冶炼（知识页，可视化类型 redox-diagram 的 ellingham 模式）
import type { Knowledge } from '../../../knowledge/types.ts';
import type { Oxide, RedoxData } from '../../../knowledge/redox.ts';

// Brown 12e, Appendix C: ΔHf°, ΔGf° (kJ/mol) and S° (J/(mol·K)) of the oxide, S° of the metal
const ox = (id: string, metal: string, label: string, x: number, y: number, dHf: number, dGf: number, S: number, Sm: number, more: Partial<Oxide> = {}): Oxide => ({ id, metal, label, x, y, dHf, dGf, S, Sm, ...more });

const data: RedoxData = {
  mode: 'ellingham',
  source: '热力学数据：Brown 第 12 版附录 C',
  oxides: [
    ox('ag', 'Ag', 'Ag₂O', 2, 1, -31.05, -11.2, 121.3, 42.55),
    ox('cu', 'Cu', 'Cu₂O', 2, 1, -170.7, -147.9, 92.36, 33.3),
    ox('ni', 'Ni', 'NiO', 1, 1, -239.7, -211.7, 37.99, 29.9),
    ox('fe', 'Fe', 'FeO', 1, 1, -271.9, -255.2, 60.75, 27.15, { tbd: 'FeO 这一行的 ΔH°、S° 与 ΔG° 相差约 4 kJ/mol，互相不完全一致（待核实）；这里用 ΔH° 和 S°。' }),
    ox('zn', 'Zn', 'ZnO', 1, 1, -348.0, -318.2, 43.9, 41.63, { gas: { dHf: 130.7, S: 160.9 } }),
    ox('cr', 'Cr', 'Cr₂O₃', 2, 3, -1139.7, -1058.1, 81.2, 23.6),
    ox('mn', 'Mn', 'MnO', 1, 1, -385.2, -362.9, 59.7, 32.0, { gas: { dHf: 280.7, S: 173.6 } }),
    ox('si', 'Si', 'SiO₂', 1, 2, -910.9, -856.5, 41.84, 18.7),
    ox('ti', 'Ti', 'TiO₂', 1, 2, -944.7, -889.4, 50.29, 30.76),
    ox('al', 'Al', 'Al₂O₃', 2, 3, -1669.8, -1576.5, 51.0, 28.32),
    ox('mg', 'Mg', 'MgO', 1, 1, -601.8, -569.6, 26.8, 32.51, { gas: { dHf: 147.1, S: 148.6 } }),
    ox('ca', 'Ca', 'CaO', 1, 1, -635.5, -604.17, 39.75, 41.4, { gas: { dHf: 179.3, S: 154.8 } }),
  ],
  reductants: [
    // per mole of O₂, from CO −110.5 / 197.9, CO₂ −393.5 / 213.6, C 5.69, H₂ 130.58, H₂O(g) −241.82 / 188.83, O₂ 205.0
    { id: 'c-co', label: '碳，生成 CO', eq: '2C + O₂ → 2CO', dH: -221.0, dS: 2 * 197.9 - 2 * 5.69 - 205.0 },
    { id: 'c-co2', label: '碳，生成 CO₂', eq: 'C + O₂ → CO₂', dH: -393.5, dS: 213.6 - 5.69 - 205.0 },
    { id: 'co', label: '一氧化碳', eq: '2CO + O₂ → 2CO₂', dH: 2 * (-393.5 + 110.5), dS: 2 * 213.6 - 2 * 197.9 - 205.0 },
    { id: 'h2', label: '氢气', eq: '2H₂ + O₂ → 2H₂O(g)', dH: 2 * -241.82, dS: 2 * 188.83 - 2 * 130.58 - 205.0 },
  ],
};

const item: Knowledge = {
  kind: 'knowledge',
  id: 'ellingham',
  title: 'Ellingham 图与金属冶炼（Ellingham diagrams）',
  viz: 'redox-diagram',
  data,
  defaults: { ox: 'fe', red: 'c-co', T: 1000, vap: true },
  formulas: [
    { tex: String.raw`\frac{2x}{y}\,\mathrm{M}+\mathrm{O_2}\to\frac{2}{y}\,\mathrm{M}_x\mathrm{O}_y,\qquad \Delta G^\circ(T)=\Delta H^\circ-T\,\Delta S^\circ`, note: '都按 1 mol O₂ 计算，这样不同的线才能直接相减。假定 ΔH° 和 ΔS° 不随温度变化，取 25 °C 的值，所以每段都是直线。' },
    { tex: String.raw`\text{斜率}=-\Delta S^\circ`, note: '固体金属生成固体氧化物要消耗 1 mol 气体，ΔS° ≈ −200 J·K⁻¹，所以这些线几乎平行地向上。生成 CO 时气体变多，ΔS° > 0，线向下。' },
    { tex: String.raw`\Delta G^\circ_{\text{还原}}=\Delta G^\circ(\text{还原剂}+\mathrm{O_2})-\Delta G^\circ(\text{金属}+\mathrm{O_2})<0`, note: '还原剂的线在金属的线下方时，标准状态下还原才是自发的。两线的交点就是最低（或最高）还原温度。' },
    { tex: String.raw`p_{\mathrm{O_2}}/p^\circ=e^{\Delta G^\circ/RT}`, note: '金属与氧化物共存时的平衡 O₂ 分压，固体活度取 1。' },
    { tex: String.raw`\Delta G^\circ=\min\left\{\Delta G^\circ(\mathrm{M,s}),\ \Delta G^\circ(\mathrm{M,g})\right\}\ \text{（对金属取更稳定的状态）}`, note: '金属汽化后，生成氧化物要消耗更多气体，线变陡，在沸点处出现折点。' },
  ],
  conventions: [
    'ΔG° 的单位是每摩尔 O₂ 的千焦；气体的标准状态是 1 bar。',
    '折点只计入 Mg、Ca、Zn、Mn 的汽化，位置由同一张表中气态金属的数据算出，比实测沸点低几十到一百多度。没有计入熔化（折点很小），也没有计入氧化物的熔化。',
    '因为以上近似，交点温度只取到 10 °C，和实测值可能相差几十到一百多度。',
  ],
  steps: [
    { title: '看高低', text: '线越低，氧化物越稳定。Ag₂O 在最上面，加热就会分解；CaO、MgO、Al₂O₃ 在最下面，最难还原。' },
    { title: '看斜率', text: '大多数线向上倾斜，斜率相近，因为都消耗 1 mol O₂。“碳，生成 CO”的线向下，所以温度越高，碳的还原能力越强。' },
    { title: '用碳炼铁', text: '默认是 FeO 与碳。红点是交点，约 740 °C：高于它，碳就能还原 FeO。拖动温度，看红色竖线（还原的 ΔG°）怎样变号。' },
    { title: '一氧化碳的作用', text: '把还原剂换成“一氧化碳”：低温时它比碳更有效，高温时不如碳。两种碳的线与 CO 的线在约 700 °C 相交，这是 C + CO₂ ⇌ 2CO 的转折温度。' },
    { title: '锌、镁的折点', text: '选 ZnO，打开和关闭“计入金属汽化”：锌在沸点以上变成蒸气，线变陡，与碳的交点从约 980 °C 降到约 920 °C，还原得到的是锌蒸气。' },
    { title: '为什么铝用电解', text: '选 Al₂O₃ 和碳：交点在 2000 °C 左右或更高，实际上还会生成碳化物，所以工业上用电解。Al 的线很低，因此铝能还原 Cr₂O₃（还原剂选 Al）。' },
    { title: '图不能告诉你什么', text: '它只说明标准状态下的方向，不说明快慢。改变气体的分压（例如及时移走 CO），实际的还原温度会降低。' },
  ],
  crossLinks: ['inorganic/redox/pourbaix'],
  prerequisites: [],
  sources: [
    'T. L. Brown, H. E. LeMay Jr., B. E. Bursten, C. J. Murphy, P. M. Woodward, Chemistry: The Central Science, 12th ed., Pearson, 2012：附录 C（全部热力学数据）',
    'D. R. Gaskell, Metal Production: Ellingham Diagrams, in Encyclopedia of Materials: Science and Technology, Elsevier, 2001, doi:10.1016/B0-08-043152-6/00956-6（只读到摘要：直线的截距是 ΔH°，斜率是 −ΔS°）',
    'M. Hasegawa, Ellingham Diagram, in Treatise on Process Metallurgy, Elsevier, 2014, doi:10.1016/B978-0-08-096986-2.00032-1（只读到摘要）',
  ],
};

export default item;
