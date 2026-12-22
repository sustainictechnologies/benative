import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { NO_INDEX } from '@/lib/site'
import { createClient } from '@/lib/supabase/server'
import { toDiscoverCard } from '@/lib/discoverStays'
import FavoritesList from './FavoritesList'

export const metadata: Metadata = {
  title: 'Favourites · BeNative',
  robots: NO_INDEX,
}

// The homestays the visitor saved with the heart (supabase/favorites.sql), last saved first
export default async function FavoritesPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login?next=/favorites')

  // Until supabase/favorites.sql has run this fails, and the page shows "No favourites yet"
  const { data } = await supabase
    .from('favorites')
    .select('created_at, homestays(id, title, slug, location_district, village_name, host_name, is_verified, latitude, longitude, calling_window, languages_spoken, cover_image_url)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  // A homestay taken off the site (no place on the map) is left out, as on Discover
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stays = (data ?? []).map((row: any) => row.homestays).filter((h: any) => h && h.latitude !== 0).map(toDiscoverCard)

  return (
    <div className="min-h-[70vh] bg-[#f8f7f2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">Favourites</h1>
        <p className="text-sm text-stone-500 mt-1">The homestays you saved with the heart.</p>
        <FavoritesList stays={stays} />
      </div>
    </div>
  )
}
