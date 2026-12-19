import type { HomestayBlock } from '@/types/blocks.types'

// The homestay's card photo (its cover, the photo on the Discover cards) opens its photo gallery on the page,
// unless it is already one of the gallery's photos. Only the page shows it: the saved gallery, and the builder's
// list of gallery photos, stay as they are. The description written under the card photo in the builder goes with it.
export function withCoverFirst(
  gallery: HomestayBlock,
  coverUrl: string | null | undefined,
  coverDescription?: string | null,
): HomestayBlock {
  if (!coverUrl) return gallery
  const d = (gallery.content_data ?? {}) as { items?: { url?: string }[]; images?: (string | null)[] }
  const urls = [...(d.items ?? []).map(item => item?.url), ...(d.images ?? [])]
  if (urls.includes(coverUrl)) return gallery
  const description = coverDescription?.trim()
  const content_data = d.items
    ? { ...d, items: [{ url: coverUrl, ...(description ? { description } : {}) }, ...d.items] }
    : { ...d, images: [coverUrl, ...(d.images ?? [])] }
  return { ...gallery, content_data } as HomestayBlock
}
