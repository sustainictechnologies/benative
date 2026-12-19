interface TransformOptions {
  width: number
  quality?: number
}

// Keep the same as imageSizes + deviceSizes in next.config.mjs: any other width is refused
const WIDTHS = [96, 400, 640, 1200, 1600]

const PHOTOS = new URL('/storage/v1/object/public/', process.env.NEXT_PUBLIC_SUPABASE_URL).href

/**
 * The address of a smaller copy of a stored photo, at least `width` wide (the photo's own size if that is
 * smaller, 1600 at most). Photos from other sites are returned as they are.
 * If a copy can't be made, the script in app/layout.tsx shows the original instead.
 */
export function supabaseImgUrl(url: string | null | undefined, { width, quality = 75 }: TransformOptions): string {
  if (!url?.startsWith(PHOTOS)) return url ?? ''
  const w = WIDTHS.find(allowed => allowed >= width) ?? WIDTHS[WIDTHS.length - 1]
  return `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=${quality}`
}

/**
 * The same photo in several sizes, for an <img srcSet>: with `sizes` (how wide the photo shows), the browser picks
 * the copy that fits the screen, so phones and computers each get what they need. Give copies that are already in
 * use where possible: each new width and quality is one more copy for Vercel to make.
 * Photos from other sites: undefined (their one address is used).
 */
export function supabaseImgSrcSet(url: string | null | undefined, copies: TransformOptions[]): string | undefined {
  if (!url?.startsWith(PHOTOS)) return undefined
  return copies
    .map(copy => `${supabaseImgUrl(url, copy)} ${WIDTHS.find(allowed => allowed >= copy.width) ?? WIDTHS[WIDTHS.length - 1]}w`)
    .join(', ')
}

/** Runs in the page: a smaller copy that fails to load is replaced by the original photo */
export const SHOW_ORIGINAL_ON_ERROR = `document.addEventListener('error', function (e) {
  var img = e.target
  if (img.tagName !== 'IMG') return
  var shown = img.currentSrc || img.src
  if (shown.indexOf('/_next/image?') < 0) return
  var original = new URL(shown).searchParams.get('url')
  if (!original) return
  img.removeAttribute('srcset')
  img.src = original
}, true)`

/**
 * A small JPEG of a stored photo for link previews: WhatsApp and others can skip big or WebP photos.
 * Only these previews use Supabase's resizing; the pages use supabaseImgUrl above.
 */
export function sharePreviewImgUrl(url: string): string {
  const storagePath = '/storage/v1/object/public/'
  return url.includes(storagePath)
    ? `${url.replace(storagePath, '/storage/v1/render/image/public/')}?width=1200&height=630&resize=cover&quality=70`
    : url
}
