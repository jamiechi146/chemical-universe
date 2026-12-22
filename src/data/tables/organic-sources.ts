// Sources of tables T07-T15 (content). Values are quoted individually; arrangement, grouping and names are ours.
import type { TableSource } from './types.ts';
const D = '2026-12-22';
const REUSCH = 'W. Reusch, Virtual Textbook of Organic Chemistry, hosted by the ACS Division of Organic Chemistry';
const OCD = '© ACS Division of Organic Chemistry';
const NIST = 'NIST Computational Chemistry Comparison and Benchmark Database (CCCBDB), NIST Standard Reference Database 101, Release 22, May 2022, R. D. Johnson III (ed.)';
const NISTR = '© U.S. Secretary of Commerce on behalf of the United States of America. All rights reserved.';
export const SRC = {
  fulmer: { id: 'fulmer', what: '全部化学位移（表 S1、S2 的 CDCl₃ 一列）', cite: 'G. R. Fulmer, A. J. M. Miller, N. H. Sherden, H. E. Gottlieb, A. Nudelman, B. M. Stoltz, J. E. Bercaw, K. I. Goldberg, Organometallics 2010, 29, 2176–2179 (doi:10.1021/om100106e), Supporting Information', url: 'https://www.stoltz2.caltech.edu/publications/103-s-2010.pdf', accessed: D, rights: '© American Chemical Society' },
  duke: { id: 'duke', what: '偶合常数的范围', cite: 'The Duke NMR Center, Duke University, Coupling constants', url: 'https://sites.duke.edu/nmrcenter/coupling-constants/', accessed: D, rights: '© Duke University' },
  ir: { id: 'reusch-ir', what: '吸收范围与强度', cite: `${REUSCH}: Infrared Spectroscopy`, url: 'https://organicchemistrydata.org/reusch/virtualtext/spectroscopy/infrared-spectroscopy/', accessed: D, rights: OCD },
  ms: { id: 'reusch-ms', what: '碎片离子与中性丢失的分子式；备注由本站补充', cite: `${REUSCH}: Mass Spectrometry (additional information), Common Small Ions, Common Neutral Fragments`, url: 'https://organicchemistrydata.org/reusch/virtualtext/spectroscopy/mass-spectrometry-additional-info/', accessed: D, rights: OCD },
  hf: { id: 'cccbdb-hf', what: '298.15 K 的实验生成焓；键解离能由本站计算', cite: NIST, url: 'https://cccbdb.nist.gov/', accessed: D, rights: NISTR },
  geo: { id: 'cccbdb-geo', what: '实验键长', cite: `${NIST}: Experimental Geometries`, url: 'https://cccbdb.nist.gov/expgeom1x.asp', accessed: D, rights: NISTR },
  lmu: { id: 'lmu', what: '12 个取代基的 σm、σp、σp⁺', cite: 'Zipse group, LMU München, Hammett Substituenten-Konstanten; 引自 C. Hansch, A. Leo, R. W. Taft, Chem. Rev. 1991, 91, 165–195 (doi:10.1021/cr00002a004)', url: 'https://zipse.cup.uni-muenchen.de/site/assets/files/1480/hammett_19_06_02.pdf', accessed: D, rights: '© LMU München' },
  wired: { id: 'wired', what: '其余 9 个取代基的 σm、σp（二手汇编，待核实）', cite: 'The Wired Chemist, Hammett Sigma Constants; 引自 C. Hansch, A. Leo, Substituent Constants for Correlation Analysis in Chemistry and Biology, Wiley-Interscience, 1979', url: 'https://wiredchemist.com/chemistry/data/hammett-sigma-constants', accessed: D, rights: '网站未说明' },
  ubc: { id: 'ubc', what: '全部 A 值（课程讲义，没有注明原始文献，待核实）', cite: 'University of British Columbia, CHEM 330 handout, Table of A-Values', url: 'https://groups.chem.ubc.ca/chem330/A-values.pdf', accessed: D, rights: '网站未说明' },
} satisfies Record<string, TableSource>;
