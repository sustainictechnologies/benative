'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabaseImgUrl } from '@/lib/supabase/imageUrl'

// Each slot shows the photo set for it in Admin (carousel_1 … carousel_5), else its photo here.
// The first slot has no photo here: without one in Admin it is left out.
const FALLBACK_SLIDES: { src?: string; alt: string }[] = [
  {                                alt: 'BeNative — Real homes across India' },
  { src: '/bird_waching.jpg',      alt: 'Nature stays' },
  { src: '/Rider_Friendly.jpeg',   alt: 'Travel stays' },
  { src: '/Solo_Female_Safe.jpeg', alt: 'Peaceful homes' },
  { src: '/Agri_Immersion.jpeg',   alt: 'Rural immersion' },
]

export default function HeroCarousel({ imageMap = {} }: { imageMap?: Record<string, string> }) {
  const SLIDES = FALLBACK_SLIDES
    .map((s, i) => ({
      // A photo uploaded in Admin shows as a Vercel copy at its full size (1600 at most), so Supabase doesn't send
      // the original on every visit. One size for every screen: on phones the tall box shows the photo 2–3× wider
      // than the screen, so they need it all. Photos from other sites (Unsplash) are used as they are.
      src: imageMap[`carousel_${i + 1}`] ? supabaseImgUrl(imageMap[`carousel_${i + 1}`], { width: 1600, quality: 80 }) : s.src,
      alt: s.alt,
      external: !!(imageMap[`carousel_${i + 1}`]),
    }))
    .filter((s): s is { src: string; alt: string; external: boolean } => !!s.src)
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setCurrent(p => (p + 1) % SLIDES.length), 5000)
    return () => clearInterval(id)
  }, [])

  return (
    <section className="px-4 sm:px-6">
      <div className="relative h-[55vh] min-h-[380px] overflow-hidden">
        {SLIDES.map((slide, i) => (
          <div
            key={slide.src}
            className={`absolute inset-0 transition-opacity duration-1000 ${i === current ? 'opacity-100' : 'opacity-0'}`}
          >
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              className="object-cover"
              priority={i === 0}
              sizes="100vw"
              unoptimized={slide.external}
            />
          </div>
        ))}

        {/* Gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/15 to-black/55" />

        {/* Headline */}
        <div className="absolute inset-0 flex flex-col items-start justify-end text-left px-8 sm:px-12 pb-14 sm:pb-16">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white leading-snug max-w-xs sm:max-w-sm lg:max-w-md">
            Discover Genuine Homestays Across India
          </h1>
        </div>

        {/* Dot nav */}
        <div className="absolute bottom-7 left-0 right-0 flex justify-center gap-2">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === current ? 'w-8 bg-white' : 'w-2 bg-white/35'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
