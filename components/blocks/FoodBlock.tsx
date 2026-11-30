'use client'

import { thumbnailImgUrl } from '@/lib/supabase/imageUrl'
import { OPEN_PHOTO_EVENT, type GalleryItem } from './GalleryBlock'

interface FoodHighlight {
  id:       string
  icon:     string
  label:    string
  sublabel: string
}

interface FoodItem {
  id:   string
  name: string
}

interface Props {
  data: {
    label?:         string
    title?:         string
    description?:   string
    dishes_label?:  string
    items?:         FoodItem[]
    highlights?:    FoodHighlight[]
  }
  photos?: GalleryItem[]   // the gallery photos ticked "Show in Food & Dining" in the builder
}

// Saved labels start with an emoji ("🍴 FOOD & DINING"): only the words are shown.
// Built at run time: the project's TypeScript target does not allow \p{…} in a regex literal.
const LEADING_SYMBOLS = new RegExp('^[^\\p{L}\\p{N}]+', 'u')

// The dietary details among the saved highlights are shown, in the host's own words. The other highlights
// are not shown; they stay saved and editable in the builder.
const DIETARY = /\b(vegetarian|veg|vegan|jain|halal|eggless|satvik|sattvic|(gluten|lactose|dairy|egg|nut|sugar)[ -]?free)\b/i

export default function FoodBlock({ data, photos = [] }: Props) {
  const label      = (data.label ?? '').replace(LEADING_SYMBOLS, '').trim() || 'Food & Dining'
  const paragraphs = (data.description ?? '').split('\n').filter(p => p.trim())
  const dishes     = (data.items ?? []).filter(item => item.name?.trim())
  const dietary    = (data.highlights ?? [])
    .filter(h => DIETARY.test(`${h.label} ${h.sublabel}`))
    .map(h => [h.label, h.sublabel].map(s => s?.trim()).filter(Boolean).join(' · '))

  const openPhoto = (url: string) =>
    window.dispatchEvent(new CustomEvent(OPEN_PHOTO_EVENT, { detail: url, cancelable: true }))

  return (
    <div className={`rounded-2xl border border-stone-200 bg-white p-6 grid grid-cols-1 gap-5 ${
      photos.length > 0 ? 'lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-8' : ''
    }`}>

      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-widest text-green-700">{label}</p>
        {data.title && (
          <h2 className="text-2xl font-bold text-stone-900 leading-tight">{data.title}</h2>
        )}
        {paragraphs.length > 0 && (
          <div className="space-y-2 max-w-prose">
            {paragraphs.map((para, i) => (
              <p key={i} className="text-sm text-stone-600 leading-relaxed">{para}</p>
            ))}
          </div>
        )}
      </div>

      {/* Small food photos, each opening the gallery's photo viewer on it. Below the description, or on
          the right of the card on a computer. */}
      {photos.length > 0 && (
        <div className="flex gap-2 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          {photos.map((photo, i) => (
            <button
              key={i}
              type="button"
              onClick={() => openPhoto(photo.url)}
              aria-label={photo.description ? `${photo.description}: open in the gallery` : 'Open this food photo in the gallery'}
              className="w-[88px] sm:w-28 min-w-0 aspect-[4/3] self-start rounded-lg overflow-hidden bg-stone-100 hover:opacity-90 transition-opacity"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbnailImgUrl(photo.url)}
                onError={e => { if (e.currentTarget.getAttribute('src') !== photo.url) e.currentTarget.src = photo.url }}
                alt={photo.description ?? ''}
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {(dishes.length > 0 || dietary.length > 0) && (
        <div className="space-y-2.5">
          {dishes.length > 0 && (
            <>
              <h3 className="text-sm font-semibold text-stone-900">{data.dishes_label || 'Popular Dishes'}</h3>
              <ul className="flex flex-wrap gap-2">
                {dishes.map(dish => (
                  <li key={dish.id} className="text-[13px] leading-[18px] bg-stone-100 text-stone-700 px-3 py-[5px] rounded-full">
                    {dish.name}
                  </li>
                ))}
              </ul>
            </>
          )}
          {dietary.map((text, i) => (
            <p key={i} className="text-[13px] text-stone-500">{text}</p>
          ))}
        </div>
      )}
    </div>
  )
}
