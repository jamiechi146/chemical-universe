// Sources of the constants and unit tables (content).
import type { TableSource } from '../types.ts';
import { FETCHED } from '../elements/elements.generated.ts';
import { CODATA_YEAR } from './constants.generated.ts';

export const CODATA: TableSource = {
  id: 'codata', what: '物理常数的推荐值',
  cite: `CODATA ${CODATA_YEAR} adjustment, published by NIST: Fundamental Physical Constants, Complete Listing`,
  url: 'https://physics.nist.gov/constants', accessed: FETCHED, rights: 'NIST Standard Reference Database 121; © U.S. Secretary of Commerce on behalf of the United States of America.',
};
