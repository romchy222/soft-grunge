export function normalizePhone(input: unknown) {
  if (typeof input !== 'string' || input.length > 32 || !/^[+\d()\s-]+$/.test(input)) return null
  const digits = input.replace(/\D/g, '').replace(/^8(?=\d{10}$)/, '7')
  return /^77\d{9}$/.test(digits) ? '+' + digits : null
}

export const consentVersion = '2026-11-17'
