'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { readUtmTags } from '@/lib/utm'

export default function PageViewTracker() {
  const pathname = usePathname()

  useEffect(() => {
    // Only visits on benative.in are recorded: the site running locally, the review site and
    // other Vercel test addresses are testing, not visitors
    if (!/(^|\.)benative\.in$/.test(window.location.hostname)) return
    const supabase = createClient()
    // Tags of a shared link (?utm_source=instagram&utm_medium=bio): only the page the link opened has them,
    // so each tagged visit is one arrival from that link. Sent only when there are some.
    const tags = readUtmTags(window.location.search)
    // A signed-in visitor's visit carries their account, so Admin → Analytics can show who opened which page
    supabase.auth.getSession().then(({ data: { session } }) =>
      supabase.from('page_views').insert({
        path: pathname,
        referrer: document.referrer || null,
        user_agent: navigator.userAgent,
        ...tags,
        ...(session ? { user_id: session.user.id } : {}),
      })
    ).then(({ error }) => {
      if (error) console.error('[PageViewTracker] insert error:', error)
    })
  }, [pathname])

  return null
}
