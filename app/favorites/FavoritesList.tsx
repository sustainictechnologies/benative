'use client'

import Link from 'next/link'
import { Heart } from 'lucide-react'
import PlaceCard from '@/components/discover/PlaceCard'
import { useFavorites } from '@/lib/favorites'
import type { HomestayWithCategories } from '@/types/blocks.types'

// The saved homestays as cards. Tapping a heart off here takes the stay off the list at once.
export default function FavoritesList({ stays }: { stays: HomestayWithCategories[] }) {
  const favorites = useFavorites()
  const shown = favorites.status === 'ready' ? stays.filter(h => favorites.ids.has(h.id)) : stays

  if (shown.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center">
        <div className="w-12 h-12 rounded-full bg-rose-50 grid place-items-center mx-auto mb-4">
          <Heart size={22} className="text-rose-500" aria-hidden />
        </div>
        <p className="font-semibold text-stone-900">No favourites yet</p>
        <p className="text-sm text-stone-500 mt-1">Tap the heart on any homestay to save it here.</p>
        <Link
          href="/discover"
          className="inline-flex mt-5 bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold px-5 py-2.5 rounded-full transition-colors"
        >
          Discover homestays
        </Link>
      </div>
    )
  }

  return (
    <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-5 md:gap-x-5 md:gap-y-6">
      {shown.map(h => <PlaceCard key={h.id} homestay={h} />)}
    </div>
  )
}
