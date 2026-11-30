// Puts a homestay live on the site: shared by the admin's Publish button (lib/actions/publishLocation.ts)
// and the host's Launch button (lib/actions/launch.ts).
// Not a server action itself: each caller checks who is allowed before calling it.

import { createAdminClient } from '@/lib/supabase/admin'
import type { CanvasBlock } from '@/app/admin/builder/_components/BuilderTypes'
import { serializeBlock } from '@/lib/blockSerializer'
import { placeholdersLeft, listPlaceholders } from '@/lib/homestayTemplate'
import type { HomestaySeo } from '@/lib/homestaySeo'

export interface PublishPayload {
  slug:       string
  draftSlug?: string   // slug of the draft record to clean up (may differ from published slug)
  title:      string
  hostName:   string
  phone:      string
  whatsapp:   string
  email:      string
  address:    string
  languages:  string[]
  latitude:   number
  longitude:  number
  blocks:     CanvasBlock[]
  seo?:       HomestaySeo   // the builder's SEO panel; left out, the homestay keeps the SEO settings it has
}

// The page address comes from the name, so publishing under another homestay's name would
// replace that homestay. Only the homestay being edited may publish to its own address.
export async function nameTakenError(payload: Pick<PublishPayload, 'slug' | 'draftSlug'>): Promise<string | null> {
  if (payload.slug === payload.draftSlug) return null
  const { data: taken, error } = await createAdminClient()
    .from('homestays')
    .select('title')
    .eq('slug', payload.slug)
    .maybeSingle()

  if (error) return error.message
  if (taken) return `A homestay named "${taken.title}" already exists, so publishing would replace it. Change the name, or open that homestay to edit it.`
  return null
}

export async function publishToSite(payload: PublishPayload) {
  // Saved on the server with the private key: the homestay's private fields are admin-only
  const supabase = createAdminClient()

  // A page started from the dummy homestay goes live only once every placeholder has been replaced
  const left = placeholdersLeft(payload)
  if (left.length > 0) return { success: false as const, error: `Replace the placeholders first: ${listPlaceholders(left)}.` }

  const takenErr = await nameTakenError(payload)
  if (takenErr) return { success: false as const, error: takenErr }

  const parts   = payload.address.split(',').map(s => s.trim())
  const village  = parts[0] ?? payload.address
  const district = parts[1] ?? village

  // Extract cover image from the hero block to store directly on homestay row
  const heroBlock     = payload.blocks.find(b => b.type === 'hero')
  const coverImageUrl = heroBlock?.props.images?.['cover'] ?? null

  // 1. Upsert homestay row, get back the id
  const { data: upserted, error: upsertErr } = await supabase
    .from('homestays')
    .upsert(
      {
        slug:              payload.slug,
        title:             payload.title,
        host_name:         payload.hostName,
        contact_phone:     payload.phone,
        languages_spoken:  payload.languages,
        village_name:      village,
        location_district: district,
        latitude:          payload.latitude,
        longitude:         payload.longitude,
        is_verified:       true,
        cover_image_url:   coverImageUrl,
        // Empty fields are saved as nothing: the page then uses its automatic title and description
        ...(payload.seo ? {
          seo_title:       payload.seo.title.trim()       || null,
          seo_description: payload.seo.description.trim() || null,
          focus_keyword:   payload.seo.keyword.trim()     || null,
        } : {}),
      },
      { onConflict: 'slug' }
    )
    .select('id')
    .single()

  if (upsertErr || !upserted) {
    // The SEO columns come with supabase/homestay_seo.sql. Nothing has been changed when this fails.
    if (payload.seo && /seo_title|seo_description|focus_keyword/.test(upsertErr?.message ?? '')) {
      return { success: false as const, error: 'The SEO settings need a database update first: run supabase/homestay_seo.sql in Supabase → SQL Editor, then publish again.' }
    }
    return { success: false as const, error: upsertErr?.message ?? 'Upsert failed' }
  }

  const homestayId = upserted.id

  // 2. Delete existing blocks for this homestay
  await supabase.from('homestay_blocks').delete().eq('homestay_id', homestayId)

  // 3. Insert builder blocks
  const blockRows = payload.blocks.map((block, i) => ({
    homestay_id:  homestayId,
    block_type:   block.type,
    sort_order:   i,
    content_data: serializeBlock(block),
  }))

  if (blockRows.length > 0) {
    const { error: blockErr } = await supabase.from('homestay_blocks').insert(blockRows)
    if (blockErr) return { success: false as const, error: blockErr.message }
  }

  // Clear draft_data on the published record, and delete orphan draft record if slugs differ.
  // Only an empty draft record is deleted: a record with sections or a location is a live homestay.
  await supabase.from('homestays').update({ draft_data: null }).eq('id', homestayId)
  if (payload.draftSlug && payload.draftSlug !== payload.slug) {
    const { data: source } = await supabase
      .from('homestays')
      .select('id, latitude, homestay_blocks ( id )')
      .eq('slug', payload.draftSlug)
      .maybeSingle()

    if (source) {
      const isDraftOnly = source.homestay_blocks.length === 0 && source.latitude === 0
      if (isDraftOnly) await supabase.from('homestays').delete().eq('id', source.id)
      else             await supabase.from('homestays').update({ draft_data: null }).eq('id', source.id)   // its draft is what was just published
    }
  }

  return { success: true as const }
}
