import Image from 'next/image'
import type { HeroBlockData } from '@/types/blocks.types'
import { supabaseImgUrl } from '@/lib/supabase/imageUrl'
import PhotoPlaceholder from '@/components/PhotoPlaceholder'

interface Props {
  data: HeroBlockData & { layout?: any }
  hostName: string
  hideCover?: boolean   // the photo gallery opens the page instead
}

export default function HeroBlock({ data, hostName, hideCover }: Props) {
  return (
    <>
      {data.cover_image_url && !hideCover && (
        <div className="relative w-full h-56 sm:h-72 bg-stone-100 overflow-hidden">
          <Image
            src={supabaseImgUrl(data.cover_image_url, { width: 1200, quality: 80 })}
            alt={data.cover_description?.trim() || `${hostName}'s homestay`}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 768px"
            unoptimized
            priority   // the top photo of a homestay page without a gallery: downloaded before the others
          />
          <PhotoPlaceholder />
        </div>
      )}
      {data.tagline && (() => {
        const styles = (data as any).styles ?? {}
        const inlineStyle: React.CSSProperties = {
          ...(styles['tagline-font']             ? { fontFamily: styles['tagline-font'] }      : {}),
          ...(styles['tagline-size']             ? { fontSize: `${styles['tagline-size']}px` } : {}),
          ...(styles['tagline-color']            ? { color: styles['tagline-color'] }           : {}),
          ...(styles['tagline-bold']   === 'true' ? { fontWeight: 'bold' }                     : {}),
          ...(styles['tagline-italic'] === 'true' ? { fontStyle: 'italic' }                    : {}),
          ...(styles['tagline-align']            ? { textAlign: styles['tagline-align'] as React.CSSProperties['textAlign'] } : {}),
          ...(styles['tagline-size']             ? { lineHeight: '1.4' }                       : {}),
        }
        return (
          <div className="px-6 pt-4">
            <p className="text-base text-stone-600 italic" style={inlineStyle}>{data.tagline}</p>
          </div>
        )
      })()}
    </>
  )
}
