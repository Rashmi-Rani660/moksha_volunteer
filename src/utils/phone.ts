/** Country code shown before every contact number in the app (India only). */
export const COUNTRY_CODE = '+91';

/**
 * Keeps only what can be part of an Indian mobile number: digits, no "+91" / "91" / "0" prefix
 * (a pasted number is cleaned), the first digit 6-9, and at most 10 digits.
 */
export const sanitizeIndianMobile = (input: string): string => {
  let digits = input.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/^0+/, '');
  // An Indian mobile number cannot start with 0-5.
  digits = digits.replace(/^[0-5]+/, '');
  return digits.slice(0, 10);
};

export const isIndianMobile = (value: string): boolean => /^[6-9]\d{9}$/.test(value.trim());

/** A number ready to dial, e.g. "+919876543210". */
export const dialNumber = (value: string): string => {
  const cleaned = value.replace(/[\s-]/g, '');
  return /^[6-9]\d{9}$/.test(cleaned) ? `${COUNTRY_CODE}${cleaned}` : cleaned;
};
