// The public address of the site (main keeps it in lib/site.ts, which this branch doesn't have yet)
const SITE_URL = 'https://www.benative.in'

// Shared-link tags ("UTM tags"): https://www.benative.in/homestays/x?utm_source=instagram&utm_medium=bio
// source = where the link was shared, medium = what kind of post, campaign = an optional name for a push.
// The visit counter saves them with the visit (PageViewTracker); Admin → Homestays → Share link makes them.

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const
export type UtmTags = Partial<Record<(typeof UTM_KEYS)[number], string>>

// Lower case, spaces as dashes, only a-z 0-9 . _ -, at most 60 characters (the database's limit)
export function cleanTag(value: string | null | undefined): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 60)
}

// The tags in a link's "?…" part; tags that are missing or empty after cleaning are left out
export function readUtmTags(search: string): UtmTags {
  const params = new URLSearchParams(search)
  const tags: UtmTags = {}
  for (const key of UTM_KEYS) {
    const value = cleanTag(params.get(key))
    if (value) tags[key] = value
  }
  return tags
}

// A full benative.in link to a page with the given tags, for sharing
export function shareLink(path: string, tags: UtmTags): string {
  const url = new URL(path, SITE_URL)
  for (const key of UTM_KEYS) {
    const value = cleanTag(tags[key])
    if (value) url.searchParams.set(key, value)
  }
  return url.toString()
}
