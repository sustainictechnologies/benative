'use client'

import { Heart } from 'lucide-react'
import { toggleFavorite, useFavorites } from '@/lib/favorites'

interface Props {
  homestayId:   string
  homestayName: string
  // card: a round button over the card photo (placed by the card); page: a button beside Share
  variant?:     'card' | 'page'
  className?:   string
}

// The heart: saves the homestay to the visitor's Favourites, or takes it off again (lib/favorites.ts)
export default function FavoriteButton({ homestayId, homestayName, variant = 'card', className = '' }: Props) {
  const favorites = useFavorites()
  const saved = favorites.status === 'ready' && favorites.ids.has(homestayId)

  const common = {
    type:           'button' as const,
    'aria-pressed': saved,
    'aria-label':   `Save ${homestayName} to favourites`,
    title:          saved ? 'Saved to your favourites. Tap to remove.' : 'Save to favourites',
    onClick:        () => { toggleFavorite(homestayId) },
  }
  const heart = saved ? 'fill-rose-500 text-rose-500' : ''

  if (variant === 'page') {
    return (
      <button
        {...common}
        className={`inline-flex items-center gap-1.5 shrink-0 border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-sm font-semibold px-2.5 sm:px-3.5 py-2 rounded-full transition-colors ${className}`}
      >
        <Heart size={15} className={heart} aria-hidden />
        <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>
      </button>
    )
  }

  return (
    <button
      {...common}
      className={`w-9 h-9 rounded-full bg-white/90 hover:bg-white shadow-[0_2px_8px_rgba(0,0,0,0.18)] grid place-items-center transition-colors ${className}`}
    >
      <Heart size={17} className={heart || 'text-stone-700'} aria-hidden />
    </button>
  )
}
