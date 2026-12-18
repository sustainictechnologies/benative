import Image from 'next/image'
import { supabaseImgUrl } from '@/lib/supabase/imageUrl'
import type { HomestayBlock } from '@/types/blocks.types'
import HeroBlock from './HeroBlock'
import ContactBlock from './ContactBlock'
import HostStoryBlock from './HostStoryBlock'
import BirdingLogBlock from './BirdingLogBlock'
import RulesBlock from './RulesBlock'
import HowToReachBlock from './HowToReachBlock'
import VideoBlock from './VideoBlock'
import GalleryBlock, { type GalleryItem } from './GalleryBlock'
import MapBlock from './MapBlock'
import RoomsBlock from './RoomsBlock'
import FoodBlock from './FoodBlock'
import GoogleRatingBlock from './GoogleRatingBlock'
import TagsBlock from './TagsBlock'

interface HomestayMeta {
  host_name: string
  contact_phone: string
  calling_window: string
  youtube_video_id: string | null
  title?: string   // the homestay's name, for photo descriptions
  place?: string   // "Village, District", for photo descriptions
  tags?: { subCategories: string[]; facilities: string[] }
}

interface Props {
  block: HomestayBlock
  homestay: HomestayMeta
  isLoggedIn: boolean
  slug: string
  hideHeroCover?: boolean   // the photo gallery opens the page, so the hero shows its text only
  galleryPhotos?: GalleryItem[]   // the page's main gallery: the food section shows up to three photos ticked for it
}

const FOOD_PHOTOS = 3

function LayoutRenderer({ block }: { block: HomestayBlock }) {
  const d       = block.content_data as Record<string, unknown>
  const layout  = d.layout as { rows: any[]; cells: Record<string, string>; images: Record<string, string> } | undefined
  const styles  = (d.styles ?? {}) as Record<string, string>

  if (!layout?.rows?.length) return null

  const COL_CLASS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' }

  return (
    <div className="mt-3 space-y-3">
      {layout.rows.map((row: any) => (
        <div key={row.id} className={`grid ${COL_CLASS[row.cols] ?? 'grid-cols-1'} gap-3`}>
          {(row.cells ?? []).map((cell: any) => {
            if (cell.type === 'text') {
              const text = layout.cells?.[cell.id] ?? ''
              if (!text) return <div key={cell.id} />
              const cellStyle: React.CSSProperties = {
                fontFamily: styles[`${cell.id}-font`]  || undefined,
                fontSize:   styles[`${cell.id}-size`]  ? `${styles[`${cell.id}-size`]}px` : undefined,
                color:      styles[`${cell.id}-color`] || undefined,
                fontWeight: styles[`${cell.id}-bold`]   === 'true' ? 'bold'   : undefined,
                fontStyle:  styles[`${cell.id}-italic`] === 'true' ? 'italic' : undefined,
                textAlign:  (styles[`${cell.id}-align`] || undefined) as React.CSSProperties['textAlign'],
              }
              return (
                <div key={cell.id} className="space-y-2">
                  {text.split('\n').filter(p => p.trim()).map((para, i) => (
                    <p key={i} className="text-sm text-stone-600 leading-relaxed" style={cellStyle}>{para}</p>
                  ))}
                </div>
              )
            }
            if (cell.type === 'image') {
              const url = layout.images?.[cell.id]
              if (!url) return <div key={cell.id} />
              return (
                <div key={cell.id} className="relative w-full aspect-video rounded-lg overflow-hidden">
                  <Image src={supabaseImgUrl(url, { width: 1200, quality: 80 })} alt="" fill className="object-cover" unoptimized />
                </div>
              )
            }
            if (cell.type === 'list') {
              let items: string[] = []
              try { items = JSON.parse(layout.cells?.[`${cell.id}-items`] ?? '[]') } catch {}
              if (!items.length) return <div key={cell.id} />
              return (
                <ul key={cell.id} className="space-y-1.5">
                  {items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-stone-600">
                      <span className="mt-1.5 w-1.5 h-1.5 bg-stone-400 rounded-full shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              )
            }
            return null
          })}
        </div>
      ))}
    </div>
  )
}

function SubTexts({ block }: { block: HomestayBlock }) {
  const d = block.content_data as Record<string, unknown>
  const subTexts = d.sub_texts as { id: string; content: string }[] | undefined
  const styles   = (d.styles ?? {}) as Record<string, string>

  if (!subTexts?.length) return null

  return (
    <div className="mt-3 space-y-2">
      {subTexts.map(st => {
        const stStyle: React.CSSProperties = {
          fontFamily: styles[`${st.id}-font`]  || undefined,
          fontSize:   styles[`${st.id}-size`]  ? `${styles[`${st.id}-size`]}px` : undefined,
          color:      styles[`${st.id}-color`] || undefined,
          fontWeight: styles[`${st.id}-bold`]   === 'true' ? 'bold'   : undefined,
          fontStyle:  styles[`${st.id}-italic`] === 'true' ? 'italic' : undefined,
          textAlign:  (styles[`${st.id}-align`] || undefined) as React.CSSProperties['textAlign'],
        }
        return (
          <div key={st.id} className="space-y-2">
            {(st.content ?? '').split('\n').filter(p => p.trim()).map((para, i) => (
              <p key={i} className="text-sm text-stone-600 leading-relaxed" style={stStyle}>{para}</p>
            ))}
          </div>
        )
      })}
    </div>
  )
}

export default function BlockRenderer({ block, homestay, isLoggedIn, slug, hideHeroCover, galleryPhotos }: Props) {
  if ((block.content_data as any)?.hidden === true) return null

  const bgColor = ((block.content_data as any)?.styles?.['_bg-color'] as string | undefined) || undefined
  const bgStyle = bgColor ? { backgroundColor: bgColor } : undefined

  // Hero and host-story: BlockRenderer owns the outer border so LayoutRenderer
  // can sit inside it — keeping added text/image/list blocks within the card border.
  if (block.block_type === 'hero') {
    // Without its cover photo, a hero that has no text would be an empty box
    const d = block.content_data as any
    if (hideHeroCover && !d?.tagline && !d?.layout?.rows?.length && !d?.sub_texts?.length) return null

    return (
      <div className="rounded-2xl overflow-hidden border border-stone-200 bg-white" style={bgStyle}>
        <HeroBlock
          data={block.content_data as any}
          hostName={homestay.host_name}
          hideCover={hideHeroCover}
        />
        <div className="px-6 pb-4">
          <LayoutRenderer block={block} />
          <SubTexts block={block} />
        </div>
      </div>
    )
  }

  if (block.block_type === 'host-story') {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 overflow-hidden" style={bgStyle}>
        <HostStoryBlock data={block.content_data as any} />
        <LayoutRenderer block={block} />
        <SubTexts block={block} />
      </div>
    )
  }

  let content: React.ReactNode = null

  switch (block.block_type) {
    case 'contact':
      // Without an account only the host's name is passed on, so the contact details never reach the browser
      content = (
        <ContactBlock
          data={isLoggedIn ? (block.content_data as any) : { host_name: (block.content_data as any)?.host_name }}
          hostName={homestay.host_name}
          phone={isLoggedIn ? homestay.contact_phone : ''}
          callingWindow={isLoggedIn ? homestay.calling_window : ''}
          isLoggedIn={isLoggedIn}
          slug={slug}
        />
      )
      break
    case 'activity-log':
      content = <BirdingLogBlock data={block.content_data as any} />
      break
    case 'rules-block':
      content = <RulesBlock data={block.content_data as any} />
      break
    case 'how-to-reach':
      content = <HowToReachBlock data={block.content_data as any} />
      break
    case 'video':
      content = (
        <VideoBlock
          videoId={(block.content_data as any).youtube_video_id ?? homestay.youtube_video_id ?? ''}
          caption={(block.content_data as any).caption}
        />
      )
      break
    case 'gallery':
      content = <GalleryBlock data={block.content_data as any} title={homestay.title} place={homestay.place} />
      break
    case 'rooms':
      content = <RoomsBlock data={block.content_data as any} />
      break
    case 'food':
      content = <FoodBlock data={block.content_data as any} photos={(galleryPhotos ?? []).filter((p) => p?.url && p.food).slice(0, FOOD_PHOTOS)} />
      break
    case 'map':
      content = <MapBlock data={block.content_data as any} />
      break
    case 'google-rating':
      content = <GoogleRatingBlock data={block.content_data as any} />
      break
    case 'tags':
      content = <TagsBlock subCategories={homestay.tags?.subCategories ?? []} facilities={homestay.tags?.facilities ?? []} />
      break
    default:
      return null
  }

  // Text added under the contact section may repeat the contact details, so it is held back with them
  const showAddedText = isLoggedIn || block.block_type !== 'contact'

  return (
    <>
      {content}
      {showAddedText && <LayoutRenderer block={block} />}
      {showAddedText && <SubTexts block={block} />}
    </>
  )
}