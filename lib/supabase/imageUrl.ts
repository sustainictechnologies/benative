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

/** Runs in the page: a smaller copy that fails to load is replaced by the original photo */
export const SHOW_ORIGINAL_ON_ERROR = `document.addEventListener('error', function (e) {
  var img = e.target
  if (img.tagName !== 'IMG' || img.src.indexOf('/_next/image?') < 0) return
  var original = new URL(img.src).searchParams.get('url')
  if (original) img.src = original
}, true)`

/**
 * A small JPEG of a stored photo for link previews: WhatsApp and others can skip big or WebP photos.
 * Supabase's resizing is used for these previews and for thumbnails (below); the pages use supabaseImgUrl above.
 */
export function sharePreviewImgUrl(url: string): string {
  const storagePath = '/storage/v1/object/public/'
  return url.includes(storagePath)
    ? `${url.replace(storagePath, '/storage/v1/render/image/public/')}?width=1200&height=630&resize=cover&quality=70`
    : url
}

/**
 * A small version of a stored photo (4:3, about 15 KB) for thumbnails up to 112 px wide, sharp on phones.
 * Show the original when it cannot be loaded.
 */
export function thumbnailImgUrl(url: string): string {
  const storagePath = '/storage/v1/object/public/'
  return url.includes(storagePath)
    ? `${url.replace(storagePath, '/storage/v1/render/image/public/')}?width=336&height=252&resize=cover&quality=70`
    : url
}
