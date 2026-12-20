const UNSPLASH = 'https://images.unsplash.com/'

/**
 * An Unsplash photo in several widths, for an <img srcSet>: with `sizes` (how wide the photo shows), the browser picks
 * the width that fits the screen. The largest is the width the address asks for, so no screen gets a bigger file than
 * before. Unsplash makes each width itself: no Vercel or Supabase copies.
 * Other addresses, or one without a width: undefined (their one address is used).
 */
export function unsplashSrcSet(url: string | null | undefined, widths: number[]): string | undefined {
  if (!url?.startsWith(UNSPLASH)) return undefined
  const address = new URL(url)
  const full = Number(address.searchParams.get('w'))
  if (!full) return undefined
  return [...widths.filter(w => w < full), full]
    .map(w => {
      address.searchParams.set('w', String(w))
      return `${address.href} ${w}w`
    })
    .join(', ')
}
