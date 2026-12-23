import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// How long a page waits for Supabase to confirm who is signed in before opening anyway
const SESSION_CHECK_LIMIT_MS = 3000

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Protect /admin routes with separate admin cookie auth. Admin pages do not use the Supabase
  // sign-in, so they skip the session check below.
  if (pathname.startsWith('/admin') && !pathname.startsWith('/admin-login')) {
    const adminAuth   = request.cookies.get('admin_auth')?.value
    const adminSecret = process.env.ADMIN_SECRET   // no default: without it the admin pages stay locked
    if (!adminSecret || adminAuth !== adminSecret) {
      const loginUrl = request.nextUrl.clone()
      loginUrl.pathname = '/admin-login'
      return NextResponse.redirect(loginUrl)
    }
    return NextResponse.next()
  }

  // No session check for Meta's WhatsApp messages, or for pages Next.js loads in the background
  // ahead of a click: the real visit checks the session when it happens
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch' ||
    (request.headers.get('sec-purpose') ?? '').includes('prefetch')
  if (pathname.startsWith('/api/whatsapp') || isPrefetch) return NextResponse.next()

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // A homestay page: does it exist and is it live? Asked at the same time as the session check below.
  const homestaySlug = pathname.match(/^\/homestays\/([^/]+)\/?$/)?.[1]
  const homestayCheck = homestaySlug ? homestayIsMissing(homestaySlug) : Promise.resolve(false)

  // Refreshes the session token so it doesn't expire during the user's visit. If Supabase is slow,
  // the page opens anyway after a few seconds instead of timing out; the page checks the session itself.
  const [, missing] = await Promise.all([
    Promise.race([
      supabase.auth.getUser().catch(() => null),
      new Promise((resolve) => setTimeout(resolve, SESSION_CHECK_LIMIT_MS)),
    ]),
    homestayCheck,
  ])

  // No such homestay, or a draft: the "page not found" page with a real 404 status. The homestay page
  // itself cannot set it: loading.tsx makes it start sending (as 200) before it knows.
  if (missing) {
    return NextResponse.rewrite(new URL('/homestay-not-found', request.url), { status: 404 })
  }

  return supabaseResponse
}

// True only when the database says so: no homestay with this address, or a draft (latitude 0). Read as
// a signed-out visitor, like the sitemap. If the database cannot be reached in time, the page opens as usual.
async function homestayIsMissing(slugInAddress: string): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return false
  try {
    const slug = decodeURIComponent(slugInAddress)   // throws on a broken %-code: the page then handles it
    const res = await fetch(
      `${url}/rest/v1/homestays?select=latitude&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(SESSION_CHECK_LIMIT_MS) },
    )
    if (!res.ok) return false
    const rows = (await res.json()) as { latitude: number | null }[]
    return rows.length === 0 || rows[0].latitude === 0
  } catch {
    return false
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
