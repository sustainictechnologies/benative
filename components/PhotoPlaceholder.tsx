// A light grey box over a photo while it loads. Put it right after the <img> (or next/image <Image>), inside a box
// with `relative`. When that photo has loaded, FADE_OUT_PHOTO_PLACEHOLDERS (run by app/layout.tsx) fades the box
// out. The box goes after 10 seconds in any case (app/globals.css), so a missed signal never hides a photo.
export default function PhotoPlaceholder() {
  return <span aria-hidden="true" data-photo-placeholder="" className="absolute inset-0 bg-stone-100 pointer-events-none" />
}

/**
 * Runs in the page, before any photo loads: when a photo loads, the grey box right after it fades out.
 * It is animated rather than given a class or attribute, so React's own markup is left exactly as it rendered it.
 */
export const FADE_OUT_PHOTO_PLACEHOLDERS = `document.addEventListener('load', function (e) {
  var img = e.target
  if (img.tagName !== 'IMG') return
  var box = img.nextElementSibling
  if (!box || !box.hasAttribute('data-photo-placeholder')) return
  if (box.animate) box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' })
  else box.style.visibility = 'hidden'
}, true)`
