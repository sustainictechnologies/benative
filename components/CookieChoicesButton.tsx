'use client'

import { COOKIE_CHOICES_EVENT } from '@/lib/analytics'

// In the footer: opens the cookie banner again, so a visitor can change their Accept / Decline
export default function CookieChoicesButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(COOKIE_CHOICES_EVENT))}
      className="text-xs hover:text-white transition-colors"
    >
      Cookie choices
    </button>
  )
}
