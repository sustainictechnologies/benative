import type { HostStoryBlockData } from '@/types/blocks.types'
import { supabaseImgUrl, supabaseImgSrcSet } from '@/lib/supabase/imageUrl'
import PhotoPlaceholder from '@/components/PhotoPlaceholder'

// The host photo's sizes: 400 wide (the copy used so far) or 640, for phones with sharp screens and zoomed-in photos
const HOST_COPIES = [{ width: 400, quality: 85 }, { width: 640, quality: 85 }]

// Legacy grid → pan conversion for records saved before the drag-crop update
const LEGACY_PAN: Record<string, [number, number]> = {
  'top-left': [0,0], 'top': [50,0], 'top-right': [100,0],
  'left': [0,50], 'center': [50,50], 'right': [100,50],
  'bottom-left': [0,100], 'bottom': [50,100], 'bottom-right': [100,100],
}

interface Props { data: HostStoryBlockData }

export default function HostStoryBlock({ data }: Props) {
  const zoom = data.host_photo_zoom ?? 1

  let panX = 50, panY = 0
  if (data.host_photo_pan_x != null) {
    panX = data.host_photo_pan_x
    panY = data.host_photo_pan_y ?? 0
  } else if (data.host_photo_position) {
    ;[panX, panY] = LEGACY_PAN[data.host_photo_position] ?? [50, 0]
  }

  const imgStyle = {
    objectPosition: `${panX}% ${panY}%`,
    ...(zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: `${panX}% ${panY}%` } : {}),
  }

  const textContent = (
    <div className="flex-1 min-w-0 flex flex-col justify-center space-y-3">
      {data.story_title && (
        <h2 className="text-base font-semibold text-stone-900">{data.story_title}</h2>
      )}
      {data.story_text && (
        <div className="space-y-3">
          {(data.story_text ?? '').split('\n').filter(p => p.trim()).map((para, i) => (
            <p key={i} className="text-sm text-stone-600 leading-relaxed">{para}</p>
          ))}
        </div>
      )}
      {data.sub_texts?.map(st => st.content && (
        <div key={st.id} className="space-y-3">
          {(st.content ?? '').split('\n').filter(p => p.trim()).map((para, i) => (
            <p key={i} className="text-sm text-stone-600 leading-relaxed">{para}</p>
          ))}
        </div>
      ))}
    </div>
  )

  if (!data.host_image_url) {
    return textContent
  }

  return (
    <div className="overflow-hidden">
      {/* Image floated left — text wraps around it */}
      <div className="relative float-left w-32 h-40 md:w-48 md:h-56 mr-4 md:mr-6 mb-2 rounded-xl overflow-hidden">
        {/* The browser picks the copy that fits: the box is 128 px wide on phones and 192 px on computers, and the
            zoom set in the builder enlarges the photo inside it */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={supabaseImgUrl(data.host_image_url, HOST_COPIES[0])}
          srcSet={supabaseImgSrcSet(data.host_image_url, HOST_COPIES)}
          sizes={`(min-width: 768px) ${Math.round(192 * zoom)}px, ${Math.round(128 * zoom)}px`}
          alt={data.host_image_description?.trim() || data.story_title || 'Host photo'}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
          style={imgStyle}
        />
        <PhotoPlaceholder />
      </div>

      {/* Text wraps around the float */}
      <div className="space-y-3">
        {data.story_title && (
          <h2 className="text-base font-semibold text-stone-900">{data.story_title}</h2>
        )}
        {data.story_text && (
          <div className="space-y-3">
            {(data.story_text ?? '').split('\n').filter(p => p.trim()).map((para, i) => (
              <p key={i} className="text-sm text-stone-600 leading-relaxed">{para}</p>
            ))}
          </div>
        )}
        {data.sub_texts?.map(st => st.content && (
          <div key={st.id} className="space-y-3">
            {(st.content ?? '').split('\n').filter(p => p.trim()).map((para, i) => (
              <p key={i} className="text-sm text-stone-600 leading-relaxed">{para}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
