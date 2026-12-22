// Sources of the periodic table (content). The rights lines repeat what each source states about itself.
import type { TableSource } from '../types.ts';
import { FETCHED } from './elements.generated.ts';

export const SOURCES: TableSource[] = [
  {
    id: 'ciaaw', what: '标准原子量、英文名、元素符号',
    cite: 'IUPAC Commission on Isotopic Abundances and Atomic Weights (CIAAW), Standard Atomic Weights; T. Prohaska et al., Pure Appl. Chem. 2022, 94, 573–600，并含 2024 年对 Gd、Lu、Zr 的修订',
    url: 'https://www.ciaaw.org/atomic-weights.htm', accessed: FETCHED, rights: '© CIAAW',
  },
  {
    id: 'ciaaw-abridged', what: '简化原子量（最多五位数字）',
    cite: 'CIAAW, Abridged Standard Atomic Weights',
    url: 'https://www.ciaaw.org/abridged-atomic-weights.htm', accessed: FETCHED, rights: '© CIAAW',
  },
  {
    id: 'ciaaw-iso', what: '同位素丰度',
    cite: 'CIAAW, Isotopic Compositions of the Elements; J. Meija et al., Pure Appl. Chem. 2016, 88, 293–306，并含之后的修订',
    url: 'https://www.ciaaw.org/isotopic-abundances.htm', accessed: FETCHED, rights: '© CIAAW',
  },
  {
    id: 'nist-asd', what: '基态电子排布、第一电离能',
    cite: 'NIST Atomic Spectra Database, Ground States and Ionization Energies (NIST Standard Reference Database 78)',
    url: 'https://physics.nist.gov/asd', accessed: FETCHED, rights: '© U.S. Secretary of Commerce on behalf of the United States of America. All rights reserved.',
  },
  {
    id: 'wikidata', what: '中文名（尚未逐个对照全国科学技术名词审定委员会的公告，待核实）',
    cite: 'Wikidata',
    url: 'https://www.wikidata.org/', accessed: FETCHED, rights: 'CC0 1.0',
  },
];
