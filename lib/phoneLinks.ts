// Links for a host's phone number, typed in any form ("+91 98765 43210", "9876543210", "098765…").

/** Only the digits, with India's code (91) added to a 10-digit number or in place of a leading 0 */
export function phoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  if (digits.startsWith('0')) return '91' + digits.slice(1)
  if (digits.length === 10) return '91' + digits
  return digits
}

/** Opens the phone's dialer with the number filled in; null when there is no number */
export function telUrl(raw: string): string | null {
  const digits = phoneDigits(raw)
  return digits ? `tel:+${digits}` : null
}

/** Opens a WhatsApp chat with the number, with an optional first message; null when there is no number */
export function waUrl(raw: string, message?: string): string | null {
  const digits = phoneDigits(raw)
  if (!digits) return null
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}
