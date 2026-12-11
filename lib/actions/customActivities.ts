'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { assertAdmin } from '@/lib/adminAuth'

export async function createCustomActivity(payload: {
  label:       string
  description: string | null
  emoji:       string
  icon_url:    string | null
}) {
  assertAdmin()
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('custom_activities')
    .insert(payload)
    .select()
    .single()

  if (error) return { success: false as const, error: error.message }
  return { success: true as const, data }
}

// Changes a custom activity in the builder's "Add Activity" list. Homestays that already show it keep
// their own copy of the card, so their pages stay as they are.
export async function updateCustomActivity(id: string, payload: {
  label:       string
  description: string | null
  emoji:       string
  icon_url:    string | null
}) {
  assertAdmin()
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('custom_activities')
    .update(payload)
    .eq('id', id)
    .select()
    .single()

  if (error) return { success: false as const, error: error.message }
  return { success: true as const, data }
}
