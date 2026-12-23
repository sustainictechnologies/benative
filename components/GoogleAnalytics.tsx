'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { COOKIE_CHOICES_EVENT, countsPage, onLiveSite, pageChanged, saveChoice, savedChoice, type ConsentChoice } from '@/lib/analytics'

// Google Analytics (lib/analytics.ts): a page view each time the page changes, and the cookie banner.
// The banner shows on the live site until the visitor accepts or declines, and again from the footer's
// "Cookie choices".
export default function GoogleAnalytics() {
  const pathname = usePathname()
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    pageChanged(pathname)
    setAsking(asking => (countsPage(pathname) && (asking || (onLiveSite() && savedChoice() === null))))
  }, [pathname])

  useEffect(() => {
    const open = () => setAsking(true)
    window.addEventListener(COOKIE_CHOICES_EVENT, open)
    return () => window.removeEventListener(COOKIE_CHOICES_EVENT, open)
  }, [])

  function choose(choice: ConsentChoice) {
    saveChoice(choice)
    setAsking(false)
  }

  if (!asking) return null

  return (
    <div
      role="dialog"
      aria-label="Cookie choices"
      className="fixed inset-x-3 bottom-3 sm:inset-x-auto sm:left-4 sm:bottom-4 sm:max-w-sm z-[1050] rounded-2xl bg-white border border-stone-200 shadow-[0_8px_30px_rgba(0,0,0,0.18)] p-4"
    >
      <p className="text-sm text-stone-700 leading-relaxed">
        May we use Google Analytics cookies to see how visitors use BeNative? They are set only if you accept.{' '}
        <Link href="/privacy" className="text-brand-700 underline underline-offset-2 hover:text-brand-800">Privacy Policy</Link>
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => choose('denied')}
          className="text-sm font-semibold px-5 py-2 rounded-full border border-stone-300 text-stone-700 hover:border-stone-400 hover:bg-stone-50 transition-colors"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => choose('granted')}
          className="text-sm font-semibold px-5 py-2 rounded-full bg-brand-700 hover:bg-brand-800 text-white transition-colors"
        >
          Accept
        </button>
      </div>
    </div>
  )
}
