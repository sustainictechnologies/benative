// Google Analytics 4 (measurement ID G-EBJP3WSXK3), on www.benative.in only.
//
// - Only the live site sends anything. The review site, the site running locally and Vercel's
//   preview addresses never load it.
// - Not on the team's own pages: Admin, the admin sign-in, builder previews and host launch links.
// - Visitors choose in the banner (components/GoogleAnalytics.tsx). Until they accept, Google gets only
//   counts without cookies (Consent Mode). After Accept, GA's cookies are used too.
// - Page views are sent from here, once per page (components/GoogleAnalytics.tsx), so GA's own counting
//   of address changes must stay switched off in GA: Admin → Data streams → Enhanced measurement →
//   Page views → "Page changes based on browser history events". Discover writes the search words
//   into the page address while the visitor types.
// - No visitor details are sent, and no host phone number or email address.

export const GA_ID = 'G-EBJP3WSXK3'

export type ConsentChoice = 'granted' | 'denied'
type Params = Record<string, string | number | undefined>

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

const LIVE_SITE  = /^(www\.)?benative\.in$/
const TEAM_PAGES = /^\/(admin|admin-login|preview|launch)(\/|$)/
const CHOICE_KEY = 'benative-analytics-consent'
// The footer's "Cookie choices" opens the banner again with this
export const COOKIE_CHOICES_EVENT = 'benative:cookie-choices'

export const onLiveSite = () => LIVE_SITE.test(window.location.hostname)
export const countsPage = (pathname: string) => !TEAM_PAGES.test(pathname)

// ── The visitor's choice (Accept / Decline), kept in this browser ──
export function savedChoice(): ConsentChoice | null {
  try {
    const choice = localStorage.getItem(CHOICE_KEY)
    return choice === 'granted' || choice === 'denied' ? choice : null
  } catch {
    return null   // storage blocked: asked again on each visit
  }
}

export function saveChoice(choice: ConsentChoice) {
  try { localStorage.setItem(CHOICE_KEY, choice) } catch { /* storage blocked */ }
  if (started) gtag('consent', 'update', { analytics_storage: choice })
  if (choice === 'denied') removeGaCookies()
}

// GA's cookies (_ga, _ga_…), set by an earlier Accept
function removeGaCookies() {
  const names = document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => n === '_ga' || n.startsWith('_ga_'))
  const host  = window.location.hostname
  for (const name of names) {
    for (const domain of ['', host, `.${host.replace(/^www\./, '')}`]) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`
    }
  }
}

// ── Loading GA, once, at the first page that counts ──
let started = false

function gtag(...args: unknown[]) {
  window.gtag?.(...args)
}

function start() {
  if (started) return
  started = true
  window.dataLayer = window.dataLayer || []
  // gtag.js reads each call as an `arguments` object, the way Google's own snippet passes it
  // eslint-disable-next-line prefer-rest-params
  window.gtag = function () { window.dataLayer!.push(arguments) }
  gtag('consent', 'default', {
    analytics_storage:  savedChoice() === 'granted' ? 'granted' : 'denied',
    ad_storage:         'denied',
    ad_user_data:       'denied',
    ad_personalization: 'denied',
  })
  // Without this `set`, GA still sends a page view of its own when it loads (send_page_view in config alone does not stop it)
  gtag('set', { send_page_view: false })
  gtag('js', new Date())
  gtag('config', GA_ID, { send_page_view: false })
  // Before GA loads, so this runs before GA's own link tracking (see onLinkClick)
  window.addEventListener('click', onLinkClick, true)
  window.addEventListener('auxclick', onLinkClick, true)   // a middle click opens the link in a new tab
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(script)
}

// The page address as sent: without the part after #, and without search words (?q=) that look like an
// email address or a phone number
function pageAddress() {
  const url = new URL(window.location.href)
  url.hash = ''
  const words = url.searchParams.get('q')
  if (words && searchWords(words) === '(hidden)') url.searchParams.set('q', '(hidden)')
  return url.href
}

// ── Page views: one each time the page (its path) changes ──
let lastPath: string | null = null
let lastAddress: string | null = null
let pageNumber = 0

export function pageChanged(pathname: string) {
  if (!onLiveSite()) return
  const counts = countsPage(pathname)
  if (!counts && !started) return   // a team page opened first: GA is not loaded
  start()
  // Opening a team page after a public one: GA sends nothing there, its automatic events included
  ;(window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = !counts
  if (pathname === lastPath) return
  lastPath = pathname
  if (!counts) return
  const address = pageAddress()
  pageNumber++
  // Every event on this page, GA's own included, gives this address (not the one Discover's search
  // words change while the visitor types)
  gtag('set', { page_location: address })
  gtag('event', 'page_view', {
    page_location: address,
    page_title:    document.title,
    // After the first page, the page before it on BeNative
    ...(lastAddress ? { page_referrer: lastAddress } : {}),
  })
  lastAddress = address
}

// ── Events ──
export function trackEvent(name: string, params: Params = {}) {
  if (!started || !onLiveSite() || !countsPage(window.location.pathname)) return
  const filled = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))
  gtag('event', name, filled)
}

// The homestay whose page is open, for the contact clicks on it
let homestay: Params | null = null
let viewSentFor: string | null = null

export interface HomestayDetails {
  id:       string
  name:     string
  district: string | null
  village:  string | null
}

export function homestayOpened({ id, name, district, village }: HomestayDetails) {
  homestay = {
    homestay_id:   id,
    homestay_name: name,
    destination:   district?.trim() || undefined,
    village:       village?.trim() || undefined,
  }
  // Once per page view (React may run this twice while the page opens)
  const key = `${pageNumber}:${id}`
  if (viewSentFor === key) return
  viewSentFor = key
  trackEvent('view_homestay', homestay)
}

export function homestayClosed() {
  homestay = null
}

// What a link does: call, WhatsApp chat or email. A WhatsApp share link (wa.me/?text=…) is not a chat with a host.
export function contactKind(href: string): 'click_phone' | 'click_whatsapp' | 'click_email' | null {
  if (/^tel:/i.test(href)) return 'click_phone'
  if (/^mailto:/i.test(href)) return 'click_email'
  if (/^https:\/\/wa\.me\/\d/i.test(href)) return 'click_whatsapp'
  return null
}

// Every tap on a phone, WhatsApp or email link. The number or address itself is never sent.
function onLinkClick(e: MouseEvent) {
  if (e.type === 'auxclick' && e.button !== 1) return
  if (!countsPage(window.location.pathname)) return
  const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!link) return
  const kind = contactKind(link.getAttribute('href') ?? '')
  if (!kind) return
  trackEvent(kind, { ...homestay, link_position: link.dataset.linkPosition })
  // GA's own outbound-click tracking (Enhanced measurement) would send the whole link, the host's number
  // in it (wa.me/91…), so it does not get to see these taps. The link still opens as usual.
  if (kind === 'click_whatsapp') e.stopImmediatePropagation()
}

// ── Discover ──
// The search words as sent: lower case, at most 100 letters. Words that look like an email address or a
// phone number are not sent.
export function searchWords(term: string): string {
  const words = term.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 100)
  return /@/.test(words) || /\d{7,}/.test(words.replace(/[\s().+-]/g, '')) ? '(hidden)' : words
}

export function trackSearch(term: string, resultsCount: number) {
  trackEvent('search_homestay', { search_term: searchWords(term), results_count: resultsCount })
}

export function trackFilter(type: 'category' | 'sub_category' | 'facility' | 'language', value: string) {
  trackEvent('apply_filter', { filter_type: type, filter_value: value.slice(0, 100) })
}
