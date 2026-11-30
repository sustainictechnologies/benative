import { createAdminClient } from '@/lib/supabase/admin'
import { assertAdmin } from '@/lib/adminAuth'
import Topbar from './_components/Topbar'
import StatCard from './_components/StatCard'
import AnalyticsChart, { type MonthVisits } from './_components/AnalyticsChart'
import ActivityFeed, { type ActivityItem } from './_components/ActivityFeed'
import QuickActions from './_components/QuickActions'
import PendingTable, { type AttentionItem } from './_components/PendingTable'

export const revalidate = 0

// Dates and months are Indian time, wherever the server runs
const IST = 5.5 * 60 * 60 * 1000
const MINUTE = 60 * 1000

function monthStart(now: Date, monthsBack: number): Date {
  const d = new Date(now.getTime() + IST)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - monthsBack, 1) - IST)
}

const format = (date: string | Date, options: Intl.DateTimeFormatOptions) =>
  new Date(date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', ...options })
const day = (date: string) => format(date, { day: 'numeric', month: 'short', year: 'numeric' })

function timeAgo(date: string, now: Date): string {
  const minutes = Math.max(0, Math.floor((now.getTime() - new Date(date).getTime()) / MINUTE))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  const days = Math.floor(hours / 24)
  return days < 7 ? `${days} ${days === 1 ? 'day' : 'days'} ago` : day(date)
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const list = (...parts: (string | null | undefined)[]) => parts.map(p => p?.trim()).filter(Boolean).join(', ')

// Visits are counted as on the homestay pages (supabase/homestay_view_count.sql): without robots, and without
// visits opened from the site running locally or from Vercel's test addresses
const NOT_ROBOTS  = 'user_agent.is.null,user_agent.not.imatch."bot|crawl|spider|slurp|facebookexternalhit|meta-externalagent|whatsapp|preview|headless|lighthouse|python|curl|wget"'
const NOT_TESTING = 'referrer.is.null,referrer.not.imatch."^https?://(localhost|127[.]0[.]0[.]1|[^/:]*[.]vercel[.]app)(:|/|$)"'
const MONTHS_SHOWN = 12

export default async function AdminDashboard() {
  // Read on the server with the private key: applications and launch links hold private details
  assertAdmin()
  const supabase = createAdminClient()
  const now = new Date()

  const visits = (from: Date, to: Date, homestayPagesOnly: boolean) => {
    const query = supabase.from('page_views').select('id', { count: 'exact', head: true })
      .gte('created_at', from.toISOString()).lt('created_at', to.toISOString())
      .or(NOT_ROBOTS).or(NOT_TESTING)
    return homestayPagesOnly ? query.like('path', '/homestays/%') : query
  }
  const monthsBack = Array.from({ length: MONTHS_SHOWN }, (_, i) => MONTHS_SHOWN - 1 - i)

  const [homestaysRes, withDraftRes, launchesRes, applicationsRes, recommendationsRes, reviewsRes, accountsRes, visitCounts] = await Promise.all([
    supabase.from('homestays').select('id, title, slug, village_name, location_district, latitude, is_verified, created_at, updated_at'),
    supabase.from('homestays').select('id').not('draft_data', 'is', null),
    supabase.from('homestay_launches').select('draft_slug, live_slug, launched_at, expires_at'),
    supabase.from('host_applications').select('id, host_name, phone, email, village, district, state, stay_type, status, created_at').order('created_at', { ascending: true }),
    supabase.from('homestay_recommendations').select('id, homestay_name, address, status, created_at').order('created_at', { ascending: true }),
    supabase.from('reviews').select('id, rating, created_at, homestays ( title )').order('created_at', { ascending: false }).limit(10),
    supabase.from('profiles').select('id, full_name, created_at').order('created_at', { ascending: false }).limit(10),
    Promise.all(monthsBack.map(back => Promise.all([
      visits(monthStart(now, back), monthStart(now, back - 1), false),
      visits(monthStart(now, back), monthStart(now, back - 1), true),
    ]))),
  ])

  // What could not be read is said so, never shown as 0
  const failed = [
    homestaysRes.error || withDraftRes.error ? 'homestays' : null,
    launchesRes.error        ? 'launches'        : null,
    applicationsRes.error    ? 'applications'    : null,
    recommendationsRes.error ? 'recommendations' : null,
    reviewsRes.error         ? 'reviews'         : null,
    accountsRes.error        ? 'accounts'        : null,
    visitCounts.flat().some(r => r.error || r.count === null) ? 'visits' : null,
  ].filter((name): name is string => !!name)
  const ok = (...names: string[]) => !names.some(name => failed.includes(name))

  const homestays = homestaysRes.data ?? []
  const live      = homestays.filter(h => h.latitude !== 0)   // a draft has no location
  const drafts    = homestays.filter(h => h.latitude === 0)
  const verified  = live.filter(h => h.is_verified)
  const bySlug    = new Map(homestays.map(h => [h.slug, h]))
  const withDraft = new Set((withDraftRes.data ?? []).map(h => h.id))
  const launches  = launchesRes.data ?? []
  const newThisMonth = live.filter(h => new Date(h.created_at) >= monthStart(now, 0)).length

  const applications    = (applicationsRes.data ?? []).filter(a => (a.status ?? 'pending') === 'pending')
  const recommendations = (recommendationsRes.data ?? []).filter(r => (r.status ?? 'pending') === 'pending')

  // Visits per month, from the first month with any
  const allMonths: MonthVisits[] = monthsBack.map((back, i) => {
    const start = monthStart(now, back)
    return {
      short: format(start, { month: 'short' }),
      label: format(start, { month: 'long', year: 'numeric' }),
      all:       visitCounts[i][0].count ?? 0,
      homestays: visitCounts[i][1].count ?? 0,
    }
  })
  const firstMonth = allMonths.findIndex(m => m.all > 0)
  const months     = firstMonth < 0 ? [] : allMonths.slice(firstMonth)

  // Needs attention: people waiting for an answer first, then launches and changes not published yet
  const waiting = launches.filter(l => !l.launched_at && bySlug.get(l.draft_slug)?.latitude === 0)
  const attention: AttentionItem[] = [
    ...applications.map(a => ({
      id: `application-${a.id}`, kind: 'application' as const, title: a.host_name,
      detail: [list(a.village, a.district, a.state), a.stay_type].filter(Boolean).join(' · '),
      phone: a.phone, email: a.email, when: day(a.created_at),
    })),
    ...recommendations.map(r => ({
      id: `recommendation-${r.id}`, kind: 'recommendation' as const, title: r.homestay_name || 'A homestay',
      detail: r.address ?? '', href: '/admin/recommendations', when: day(r.created_at),
    })),
    ...waiting.map(l => {
      const expired = new Date(l.expires_at) < now
      return {
        id: `launch-${l.draft_slug}`, kind: expired ? 'expired' as const : 'launch' as const,
        title: bySlug.get(l.draft_slug)?.title ?? '',
        detail: expired ? 'The link has expired: make a new preview for the host' : 'The host has not launched it yet',
        href: `/admin/builder?slug=${encodeURIComponent(l.draft_slug)}`,
        when: `${expired ? 'Ended' : 'Until'} ${day(l.expires_at)}`,
      }
    }),
    ...live.filter(h => withDraft.has(h.id)).map(h => ({
      id: `draft-${h.id}`, kind: 'draft' as const, title: h.title,
      detail: 'Live, with draft changes that are not published',
      href: `/admin/builder?slug=${encodeURIComponent(h.slug)}`, when: day(h.updated_at ?? h.created_at),
    })),
  ]

  // Recent activity, from the dates saved with each record
  const launchOf = new Map(launches.filter(l => l.launched_at && l.live_slug).map(l => [l.live_slug as string, l.launched_at as string]))
  const events: { id: string; kind: ActivityItem['kind']; title: string; description: string; at: string }[] = []
  for (const h of homestays) {
    const isLive   = h.latitude !== 0
    const launched = isLive ? launchOf.get(h.slug) : undefined
    const place    = list(h.village_name, h.location_district !== h.village_name ? h.location_district : null)
    const text     = list(h.title, place)
    if (launched)    events.push({ id: `launched-${h.id}`, kind: 'launch', title: 'Launched by the host', description: text, at: launched })
    else if (isLive) events.push({ id: `added-${h.id}`, kind: 'homestay', title: 'Homestay added', description: text, at: h.created_at })
    // Publishing and launching also change the saved date: not a second event
    const since = new Date(launched ?? h.created_at).getTime()
    if (h.updated_at && new Date(h.updated_at).getTime() - since > 2 * MINUTE) {
      events.push({ id: `updated-${h.id}`, kind: 'update', title: isLive ? 'Homestay updated' : 'Draft saved', description: text, at: h.updated_at })
    }
  }
  for (const a of applicationsRes.data ?? [])    events.push({ id: `application-${a.id}`, kind: 'application', title: 'Host application', description: list(a.host_name, a.village, a.district), at: a.created_at })
  for (const r of recommendationsRes.data ?? []) events.push({ id: `recommendation-${r.id}`, kind: 'recommendation', title: 'Homestay recommended', description: list(r.homestay_name, r.address), at: r.created_at })
  for (const r of reviewsRes.data ?? []) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const title = (r.homestays as any)?.title ?? 'A homestay'
    events.push({ id: `review-${r.id}`, kind: 'review', title: 'New review', description: `${title}, ${plural(r.rating, 'star')}`, at: r.created_at })
  }
  for (const p of accountsRes.data ?? []) events.push({ id: `account-${p.id}`, kind: 'account', title: 'New account', description: p.full_name || 'No name given', at: p.created_at })

  const activity: ActivityItem[] = events
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 8)
    .map(({ at, ...event }) => ({ ...event, time: timeAgo(at, now) }))

  const thisMonth = allMonths[allMonths.length - 1]
  const number = (n: number) => n.toLocaleString('en-IN')

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <Topbar title="Dashboard" subtitle={format(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />

      <main className="flex-1 overflow-y-auto px-6 py-6 space-y-6">

        {failed.length > 0 && (
          <p role="alert" className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            Could not read: {failed.join(', ')}. Reload the page to try again.
          </p>
        )}

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            index={0} icon="home" title="Homestays" href="/admin/homestays"
            value={ok('homestays') ? number(homestays.length) : '–'}
            detail={ok('homestays') ? `${live.length} live, ${plural(drafts.length, 'draft')}` : undefined}
            change={ok('homestays') && newThisMonth > 0 ? `${newThisMonth} this month` : undefined}
          />
          <StatCard
            index={1} icon="verified" title="Verified" href="/admin/homestays"
            value={ok('homestays') ? number(verified.length) : '–'}
            detail={ok('homestays') ? `of ${plural(live.length, 'live homestay')}` : undefined}
          />
          <StatCard
            index={2} icon="pending" title="Waiting for an answer" href="#needs-attention"
            value={ok('applications', 'recommendations') ? number(applications.length + recommendations.length) : '–'}
            detail={ok('applications', 'recommendations') ? `${plural(applications.length, 'application')}, ${plural(recommendations.length, 'recommendation')}` : undefined}
          />
          <StatCard
            index={3} icon="visits" title="Visits this month" href="/admin/analytics"
            value={ok('visits') ? number(thisMonth.all) : '–'}
            detail={ok('visits') ? `${number(thisMonth.homestays)} to homestay pages` : undefined}
          />
        </div>

        {/* Middle row: chart + quick actions */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2">
            <AnalyticsChart months={ok('visits') ? months : null} />
          </div>
          <div>
            <QuickActions />
          </div>
        </div>

        {/* Bottom row: needs attention + activity feed */}
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
          <div id="needs-attention" className="xl:col-span-3 scroll-mt-6">
            <PendingTable items={attention} incomplete={!ok('homestays', 'launches', 'applications', 'recommendations')} />
          </div>
          <div className="xl:col-span-2">
            <ActivityFeed items={activity} />
          </div>
        </div>

      </main>
    </div>
  )
}
