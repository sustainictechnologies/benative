import type { Metadata } from 'next'

// The public address of the site: used for canonical links, the sitemap and robots.txt
export const SITE_URL  = 'https://www.benative.in'
export const SITE_NAME = 'BeNative'

// The one way to apply as a host: the Google Form "Join the BeNative Community" (its answers become
// builder drafts, scripts/google-form-to-builder.gs). Opened from the footer and the List Your Stay page.
export const HOST_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScFR3SXNZmrniwseKRlLTG8iQv7BsbkocTXY29V9e2poIUG1g/viewform'

// The picture on a shared link's preview card when the page has no photo of its own: the BeNative card
// (logo, name and tagline). A full address: share cards are read by other sites, which cannot follow a path.
const DEFAULT_SHARE_IMAGE = `${SITE_URL}/share.png`

interface PageSeo {
  title: string
  description: string
  /** The page's own address, from the site root: '/about' */
  path: string
  image?: { url: string; alt: string }
}

// Title, description, canonical link and share-card details of a public page.
// Each page sets its own: a page without them would inherit the homepage's share card.
export function pageMetadata({ title, description, path, image }: PageSeo): Metadata {
  const shareImage = image ?? { url: DEFAULT_SHARE_IMAGE, alt: 'BeNative: homestays across India' }
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_IN',
      images: [shareImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [shareImage.url],
    },
  }
}

// For pages that need an account or are not ready yet: kept out of search results
export const NO_INDEX: Metadata['robots'] = { index: false, follow: false }
