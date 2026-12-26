import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Link from 'next/link'
import MenuDropdown from '@/components/MenuDropdown'
import NavLinks from '@/components/NavLinks'
import UserButton from '@/components/UserButton'
import BeNativeLogo from '@/components/BeNativeLogo'
import PageViewTracker from '@/components/PageViewTracker'
import GoogleAnalytics from '@/components/GoogleAnalytics'
import CookieChoicesButton from '@/components/CookieChoicesButton'
import { SITE_URL, SITE_NAME, HOST_FORM_URL } from '@/lib/site'
import { SHOW_ORIGINAL_ON_ERROR } from '@/lib/supabase/imageUrl'
import { FADE_OUT_PHOTO_PLACEHOLDERS } from '@/components/PhotoPlaceholder'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

// Site-wide defaults. Each public page sets its own title, description, canonical link and
// share card (lib/site.ts → pageMetadata); metadataBase turns their paths into full addresses.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: 'Discover Genuine Homestays in India · BeNative',
  description:
    'Discover genuine family run homestays across India. Explore village stays, nature homes, local food and authentic experiences. Connect directly with hosts through BeNative.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${inter.className} bg-white text-stone-900 antialiased flex flex-col min-h-screen`}>
        {/* First, so it is ready before any photo loads */}
        <script dangerouslySetInnerHTML={{ __html: SHOW_ORIGINAL_ON_ERROR }} />
        <script dangerouslySetInnerHTML={{ __html: FADE_OUT_PHOTO_PLACEHOLDERS }} />
        {/* Without scripts, photos show without the grey boxes */}
        <noscript dangerouslySetInnerHTML={{ __html: '<style>[data-photo-placeholder]{display:none}</style>' }} />

        <header className="sticky top-0 z-[1000] bg-white/95 backdrop-blur-md border-b border-stone-100 shadow-sm">
          <div className="px-4 sm:px-6 h-16 flex items-end pb-2 gap-5">

            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 shrink-0">
              <BeNativeLogo height={36} markOnly={true} />
              <div className="leading-none">
                <p className="text-xl font-bold tracking-tight" style={{ color: '#2d4520', fontFamily: "Georgia, 'Times New Roman', serif" }}>BeNative<span className="relative -top-[0.3em] align-top text-[0.5em] font-normal ml-px">™</span></p>
                <p className="text-[7px] tracking-[0.18em] uppercase" style={{ color: '#2d4520' }}>Travel Beyond the Guidebook</p>
              </div>
            </Link>

            {/* Right: nav links + profile + mobile menu */}
            <div className="ml-auto flex items-center gap-4 shrink-0">
              <NavLinks />
              <UserButton />
              <div className="lg:hidden">
                <MenuDropdown />
              </div>
            </div>

          </div>
        </header>

        <PageViewTracker />
        <GoogleAnalytics />
        <main className="flex-1">{children}</main>

        <footer className="bg-stone-900 text-stone-400">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Logo — full width on mobile */}
            <div className="col-span-2 lg:col-span-1">
              <div className="mb-3">
                <div className="flex items-center gap-2.5 mb-1">
                  <BeNativeLogo height={36} markOnly={true} color="#ffffff" />
                  <span className="text-xl font-bold text-white" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>BeNative<span className="relative -top-[0.3em] align-top text-[0.5em] font-normal ml-px">™</span></span>
                </div>
                <p className="text-[8px] tracking-[0.2em] uppercase text-white/60">Travel Beyond the Guidebook</p>
              </div>
              <p className="text-xs leading-relaxed">India's slow-travel community network. Real homes, real families, no commission.</p>
            </div>

            {/* Nav links */}
            <div>
              <ul className="space-y-2 text-sm">
                <li><Link href="/discover" className="font-semibold text-white hover:text-stone-300 transition-colors">Discover</Link></li>
                <li><Link href="/about" className="font-semibold text-white hover:text-stone-300 transition-colors">About Us</Link></li>
                <li><Link href="/blog" className="font-semibold text-white hover:text-stone-300 transition-colors">Blog</Link></li>
                <li><Link href="/faq" className="font-semibold text-white hover:text-stone-300 transition-colors">FAQ</Link></li>
                <li><Link href="/contact" className="font-semibold text-white hover:text-stone-300 transition-colors">Contact Us</Link></li>
              </ul>
            </div>

            {/* For Hosts */}
            <div>
              <h4 className="text-white text-sm font-semibold mb-3">For Hosts</h4>
              <ul className="space-y-2 text-sm">
                {/* The host form (Google Form), in a new tab */}
                <li><a href={HOST_FORM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">List Your Stay</a></li>
                <li><Link href="/list-your-stay" className="hover:text-white transition-colors">Host Guidelines</Link></li>
                <li><Link href="/recommend" className="hover:text-white transition-colors inline-flex items-center gap-2">Recommend a Homestay <span className="text-[9px] font-bold bg-brand-600 text-white px-1.5 py-0.5 rounded-full uppercase tracking-wide">New</span></Link></li>
              </ul>
            </div>

            {/* Follow Us */}
            <div>
              <h4 className="text-white text-sm font-semibold mb-3">Follow Us</h4>
              <a
                href="https://www.instagram.com/benative.in?igsh=MThmMWJsZzN2eWkwcw=="
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 text-sm text-white transition-colors group"
              >
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="2"/>
                    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2"/>
                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>
                  </svg>
                </span>
                @benative.in
              </a>
            </div>

          </div>

          {/* Donate strip */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 border-t border-stone-800 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-white font-medium">Support the BeNative mission</p>
              <p className="text-[10px] text-stone-500 mt-0.5 hidden sm:block">Help us grow a responsible tourism community.</p>
            </div>
            <Link
              href="/donate"
              className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-4 py-2 rounded-full transition-colors shrink-0"
            >
              Donate
            </Link>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-6 flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="text-xs text-stone-600">© 2026 BeNative</p>
            <Link href="/privacy" className="text-xs hover:text-white transition-colors">Privacy Policy</Link>
            <CookieChoicesButton />
          </div>
        </footer>

      </body>
    </html>
  )
}
