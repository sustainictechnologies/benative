import Link from 'next/link'
import { MapPin, Home, Compass, Sparkles } from 'lucide-react'
import { SUB_CATEGORY_GROUPS } from '@/lib/subCategories'
import PhotoPlaceholder from '@/components/PhotoPlaceholder'
import { unsplashSrcSet } from '@/lib/unsplashImg'

type MainCat = {
  key: string
  label: string
  icon: React.ElementType
  img: string
  alt: string
}

// The category names come from the shared list, so they match the Discover page
const labelOf = (key: string) => SUB_CATEGORY_GROUPS.find(group => group.key === key)?.label ?? ''

// How wide each photo shows, so every screen gets an Unsplash width that fits it. The photos are 3:2 and fill
// the tall 3:4 tiles (cropped at the sides), so each shows twice as wide as its tile.
// Tile: 4 in a row on laptops (16 px gaps, page 1280 at most, 24 px each side below that), 2 in a row below.
const PHOTO_SIZES = '(min-width: 1328px) 616px, (min-width: 1024px) calc(50vw - 48px), (min-width: 640px) calc(100vw - 64px), calc(100vw - 48px)'

// Same order as the Discover page (lib/subCategories.ts)
const CATEGORIES: MainCat[] = [
  { key: 'experience', label: labelOf('experience'), icon: Sparkles,  img: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&q=70', alt: 'Local experience' },
  { key: 'place',      label: labelOf('place'),      icon: MapPin,    img: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=70', alt: 'Coastal place'    },
  { key: 'home',       label: labelOf('home'),       icon: Home,      img: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=600&q=70', alt: 'Family home'      },
  { key: 'trip',       label: labelOf('trip'),       icon: Compass,   img: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&q=70', alt: 'Travel and trip'  },
]

export default function CategorySection({ imageMap = {} }: { imageMap?: Record<string, string> }) {
  return (
    <section className="bg-[#f8f7f2] px-4 sm:px-6 py-10 sm:py-12">
      <div className="max-w-7xl mx-auto">

        <div className="mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-stone-900">Explore Homestays by Experience, Place and Home</h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORIES.map((cat, i) => (
            <Link
              key={cat.key}
              href={`/discover?cat=${cat.key}`}
              className="group relative rounded-xl overflow-hidden aspect-[3/4] transition-all duration-200"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                sizes={PHOTO_SIZES}
                srcSet={unsplashSrcSet(imageMap[`cat_${cat.key}`] ?? cat.img, [400, 640])}
                src={imageMap[`cat_${cat.key}`] ?? cat.img}
                alt={cat.alt}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <PhotoPlaceholder />
              <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/30 to-black/65" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <cat.icon size={32} className="text-white/90 drop-shadow-md" />
                <span className="text-white font-semibold text-sm leading-tight text-center px-2">{cat.label}</span>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  )
}
