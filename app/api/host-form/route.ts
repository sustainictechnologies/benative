// Receives the hosts' Google Form responses and saves each as a draft (Admin → Drafts). Only the form's script
// (scripts/google-form-to-builder.gs) may call it, with the secret code in HOST_FORM_SECRET; without that setting
// it is switched off. It only ever creates drafts: nothing here can publish or change a homestay.

import { createHash, timingSafeEqual } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { draftFromAnswers, readHostAnswers } from '@/lib/hostForm'
import { EMPTY_SEO } from '@/lib/homestaySeo'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_BYTES  = 300_000
const MIN_SECRET = 24

const sha256 = (s: string) => createHash('sha256').update(s).digest()
const answer = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status })

export async function POST(req: NextRequest) {
  const secret = process.env.HOST_FORM_SECRET?.trim() ?? ''
  if (secret.length < MIN_SECRET) return answer(503, { error: 'The form link is switched off: HOST_FORM_SECRET is not set (24 characters or more).' })

  const given = req.headers.get('x-form-secret')?.trim() ?? ''
  if (!timingSafeEqual(sha256(given), sha256(secret))) return answer(403, { error: 'Wrong secret code.' })

  if (Number(req.headers.get('content-length') ?? 0) > MAX_BYTES) return answer(413, { error: 'Too large.' })
  const raw = await req.text()
  if (raw.length > MAX_BYTES) return answer(413, { error: 'Too large.' })

  let body: unknown
  try { body = JSON.parse(raw) } catch { return answer(400, { error: 'Not a form response.' }) }

  // The script's "check the connection" step: nothing is saved
  if ((body as { check?: unknown } | null)?.check === true) return answer(200, { ok: true, connected: true })

  const response = readHostAnswers(body)
  if (!response) return answer(400, { error: 'Not a form response.' })

  // The address of the draft comes from Google's id for the response, and addresses are unique in the database:
  // a response sent twice, even at the same moment, makes one draft
  const slug  = `form-${sha256(response.responseId).toString('hex').slice(0, 16)}`
  const draft = draftFromAnswers(response.answers)

  const { error } = await createAdminClient().from('homestays').insert({
    slug,
    title:             draft.pageName,
    host_name:         '',
    contact_phone:     '',
    village_name:      '',
    location_district: '',
    latitude:          0,
    longitude:         0,
    draft_data: { ...draft, pageHighlights: [], pageLocation: null, seo: EMPTY_SEO, hostAnswers: response },
  })

  if (error?.code === '23505') return answer(200, { ok: true, duplicate: true, slug })
  if (error) {
    console.error('[host-form] draft not saved:', error.code, error.message)   // never the answers: they are private
    return answer(500, { error: 'The draft could not be saved.' })
  }
  return answer(200, { ok: true, slug })
}
