// Orbital names: ids are ASCII digits plus the irreducible representation ("2σg", "1t1u", "1a2''"); shown with
// subscripts and primes.
export const SUB = '₀₁₂₃₄₅₆₇₈₉';
/** number, letter, subscript digit, parity, primes */
export const PARTS = /^(\d*)(σ|π|δ|[abet])(\d?)([gu]?)('*)$/;
/** "1a2''" → 1a₂″, "2σg" → 2σg (plain text) */
export const pretty = (id: string): string => {
  const m = id.match(PARTS);
  return m ? `${m[1]}${m[2]}${m[3] ? SUB[Number(m[3])] : ''}${m[4]}${['', '′', '″'][m[5].length]}` : id;
};
