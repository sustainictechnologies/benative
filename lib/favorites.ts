// Favourites: which homestays the signed-in visitor has saved with the heart (supabase/favorites.sql).
//
// Read once per visit, the first time a heart shows, and shared by every heart on the page, so they all
// agree. A heart tapped while signed out goes to sign-in; once signed in (back on the same page), that
// homestay is saved for them.

import { useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'

export type FavoritesState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'ready'; userId: string; ids: ReadonlySet<string> }

const LOADING: FavoritesState = { status: 'loading' }
let state: FavoritesState = LOADING
const listeners = new Set<() => void>()

function setState(next: FavoritesState) {
  state = next
  listeners.forEach(listener => listener())
}

// ── A heart tapped before signing in, kept in this browser for an hour ──
const PENDING_KEY = 'benative-favourite-after-sign-in'
const PENDING_FOR = 60 * 60 * 1000

function keepPending(homestayId: string) {
  try { localStorage.setItem(PENDING_KEY, JSON.stringify({ id: homestayId, at: Date.now() })) } catch { /* storage blocked */ }
}

function takePending(): string | null {
  try {
    const saved = localStorage.getItem(PENDING_KEY)
    localStorage.removeItem(PENDING_KEY)
    const { id, at } = JSON.parse(saved ?? 'null') ?? {}
    return typeof id === 'string' && Date.now() - at < PENDING_FOR ? id : null
  } catch {
    return null
  }
}

// ── Reading the saved homestays ──
let supabase: ReturnType<typeof createClient> | null = null
let loaded: Promise<void> | null = null
let loadNumber = 0

function start() {
  if (supabase) return
  supabase = createClient()
  loaded = load()
  // Signing out (or in, in another tab) changes whose favourites these are
  supabase.auth.onAuthStateChange((_event, session) => {
    // Supabase asks that its other calls wait until this callback has finished
    setTimeout(() => {
      if (!session) { if (state.status !== 'signed-out') setState({ status: 'signed-out' }); return }
      if (state.status === 'signed-out' || (state.status === 'ready' && state.userId !== session.user.id)) loaded = load()
    }, 0)
  })
}

async function load() {
  const mine = ++loadNumber
  const { data: { session } } = await supabase!.auth.getSession()
  if (mine !== loadNumber) return
  if (!session) { setState({ status: 'signed-out' }); return }
  // Until supabase/favorites.sql has run this fails, and nothing shows as saved
  const { data } = await supabase!.from('favorites').select('homestay_id')
  if (mine !== loadNumber) return
  const ids = new Set((data ?? []).map(row => row.homestay_id as string))
  setState({ status: 'ready', userId: session.user.id, ids })
  const pending = takePending()
  if (pending && !ids.has(pending)) await save(pending)
}

// ── Saving and removing (the heart changes at once, and changes back if the database refuses) ──
async function save(homestayId: string) {
  if (state.status !== 'ready') return
  const before = state
  setState({ ...before, ids: new Set(before.ids).add(homestayId) })
  const { error } = await supabase!.from('favorites').insert({ user_id: before.userId, homestay_id: homestayId })
  if (error && error.code !== '23505') {   // 23505: saved already (another tab)
    console.error('[favorites] save failed:', error.message)
    if (state.status === 'ready' && state.userId === before.userId) {
      const ids = new Set(state.ids); ids.delete(homestayId); setState({ ...state, ids })
    }
  }
}

async function remove(homestayId: string) {
  if (state.status !== 'ready') return
  const before = state
  const ids = new Set(before.ids); ids.delete(homestayId)
  setState({ ...before, ids })
  const { error } = await supabase!.from('favorites').delete().eq('user_id', before.userId).eq('homestay_id', homestayId)
  if (error) {
    console.error('[favorites] remove failed:', error.message)
    if (state.status === 'ready' && state.userId === before.userId) setState({ ...state, ids: new Set(state.ids).add(homestayId) })
  }
}

export async function toggleFavorite(homestayId: string) {
  start()
  if (state.status === 'loading') await loaded
  if (state.status === 'signed-out') {
    keepPending(homestayId)
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)
    return
  }
  if (state.status !== 'ready') return
  if (state.ids.has(homestayId)) await remove(homestayId)
  else await save(homestayId)
}

// ── For components ──
function subscribe(listener: () => void) {
  listeners.add(listener)
  start()
  return () => { listeners.delete(listener) }
}

export function useFavorites(): FavoritesState {
  return useSyncExternalStore(subscribe, () => state, () => LOADING)
}
