'use client'

import { useState, useCallback, useMemo, useEffect, useLayoutEffect, useRef } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { loadHomestayForBuilder } from '@/lib/actions/loadHomestay'
import { saveDraft } from '@/lib/actions/saveDraft'
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { arrayMove } from '@dnd-kit/sortable'
import { motion } from 'framer-motion'
import { Monitor } from 'lucide-react'

import type { CanvasBlock, BlockType, BlockProps } from './BuilderTypes'
import { DEFAULT_PROPS, PALETTE } from './BuilderTypes'
import { BuilderContext, SelectedElement, LayoutRow, LayoutCell, CellType } from './BuilderContext'
import BuilderTopbar from './BuilderTopbar'
import LeftPanel from './LeftPanel'
import Canvas from './Canvas'
import RightPanel from './RightPanel'
import PublishModal from './PublishModal'
import PreviewShareModal from './PreviewShareModal'
import SaveAsNewModal from './SaveAsNewModal'
import MapLocationModal, { type MapLocation } from './MapLocationModal'
import SeoPanel from './SeoPanel'
import HostAnswersPanel from './HostAnswersPanel'
import type { HostAnswers } from '@/lib/hostForm'
import { analyzeSeo, builderAutoSeo } from './seoChecks'
import { type HomestaySeo, EMPTY_SEO, hasSeo, joinPlace } from '@/lib/homestaySeo'
import { toSlug } from '@/lib/homestaySlug'
import { newHomestayBlocks, NEW_HOMESTAY_NAME, NEW_HOMESTAY_ADDRESS } from '@/lib/homestayTemplate'

/* ─── Helpers ────────────────────────────────────────────── */
function makeId() {
  return `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function makeBlock(type: BlockType): CanvasBlock {
  return { id: makeId(), type, props: { ...DEFAULT_PROPS } }
}

/* ─── Initial canvas state ───────────────────────────────── */
const INITIAL_BLOCKS: CanvasBlock[] = [
  { id: 'init-hero',    type: 'hero',        props: { ...DEFAULT_PROPS } },
  { id: 'init-story',   type: 'host-story',  props: { ...DEFAULT_PROPS } },
  { id: 'init-birding', type: 'activity-log', props: { ...DEFAULT_PROPS } },
  { id: 'init-rules',   type: 'rules-block', props: { ...DEFAULT_PROPS } },
]

/* ─── Main Component ─────────────────────────────────────── */
export default function BuilderClient() {
  const searchParams  = useSearchParams()
  const router        = useRouter()
  const editSlug      = searchParams.get('slug')
  const isNew         = !editSlug && searchParams.get('new') === '1'   // Add Homestay: the dummy homestay to fill in

  const [blocks, setBlocks]             = useState<CanvasBlock[]>(() => isNew ? newHomestayBlocks() : INITIAL_BLOCKS)
  const [selectedId, setSelectedId]     = useState<string | null>(isNew ? null : 'init-hero')
  const [previewMode, setPreviewMode]   = useState(false)
  const [viewport, setViewport]         = useState<'desktop' | 'mobile'>('desktop')
  const [draggingType, setDraggingType] = useState<BlockType | null>(null)
  const [pageName, setPageName]             = useState(isNew ? NEW_HOMESTAY_NAME : 'My Homestay')
  const [pageHighlights, setPageHighlights] = useState<string[]>([])
  const [pageLanguages, setPageLanguages]   = useState<string[]>(isNew ? [] : ['Marathi', 'Hindi', 'English'])
  const [pageAddress, setPageAddress]       = useState(isNew ? NEW_HOMESTAY_ADDRESS : 'Khed, Ratnagiri, Maharashtra')
  const [pageLocation, setPageLocation]     = useState<MapLocation | null>(null)   // the place on the map
  const [showLocation, setShowLocation]     = useState(false)
  const [savedAt, setSavedAt]               = useState<Date | null>(null)
  const [saving, setSaving]                 = useState(false)
  const [saveError, setSaveError]           = useState<string | null>(null)
  const [showPublish, setShowPublish]           = useState(false)
  const [showPreviewShare, setShowPreviewShare] = useState(false)
  const [showSaveAsNew, setShowSaveAsNew]       = useState(false)
  const [selectedElement, setSelectedElement]   = useState<SelectedElement | null>(null)
  const [seo, setSeo]                           = useState<HomestaySeo>(EMPTY_SEO)   // the SEO panel's title, description and keyword
  const [showSeo, setShowSeo]                   = useState(false)
  const [hostAnswers, setHostAnswers]           = useState<HostAnswers | null>(null)   // from the Google Form, for drafts that came from it
  const [showAnswers, setShowAnswers]           = useState(false)

  const loadedRef     = useRef(false)
  const liveTitleRef  = useRef<string | null>(null)   // name of the live homestay open here; null for a draft or new page
  const keptNameRef   = useRef<string | null>(null)   // a changed name already confirmed as "keep on this homestay"
  const publishedSlugRef = useRef<string | null>(null)
  const seoSavedRef      = useRef(false)   // the homestay has SEO settings saved, so emptying the panel must be published too

  /* ── Undo history ────────────────────────────────────────── */
  const historyRef      = useRef<CanvasBlock[][]>([])
  const snapshotTimer   = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastSnapshotRef = useRef<CanvasBlock[]>(blocks)
  const skipSnapshotRef = useRef(false)

  /* ── Load existing homestay when slug is in URL ─────────── */
  useEffect(() => {
    if (!editSlug || loadedRef.current) return
    loadedRef.current = true

    // Loaded on the server: the contact details, address and draft are admin-only
    loadHomestayForBuilder(editSlug)
      .then(({ data: h }) => {
        if (!h) return

        liveTitleRef.current = (h.homestay_blocks ?? []).length > 0 ? (h.title ?? '') : null

        // A draft keeps its map location in the draft; a live homestay has it on its record
        const savedLocation = h.latitude ? { lat: h.latitude, lng: h.longitude } : null

        // The SEO settings on the record (none until supabase/homestay_seo.sql has been run)
        const savedSeo: HomestaySeo = { title: h.seo_title ?? '', description: h.seo_description ?? '', keyword: h.focus_keyword ?? '' }
        seoSavedRef.current = hasSeo(savedSeo)

        // Prefer draft state over published blocks when a draft exists
        const dd = h.draft_data as any
        setSeo(dd?.seo ?? savedSeo)
        setHostAnswers(dd?.hostAnswers ?? null)
        setShowAnswers(!!dd?.hostAnswers)
        if (dd?.blocks?.length > 0) {
          const draftBlocks = dd.blocks as CanvasBlock[]
          setBlocks(draftBlocks)
          setPageName(dd.pageName ?? h.title ?? '')
          setPageHighlights(dd.pageHighlights ?? [])
          setPageLanguages(dd.pageLanguages ?? h.languages_spoken ?? [])
          setPageAddress(dd.pageAddress ?? `${h.village_name ?? ''}, ${h.location_district ?? ''}`)
          setPageLocation(dd.pageLocation ?? savedLocation)
          historyRef.current      = []
          lastSnapshotRef.current = draftBlocks
          skipSnapshotRef.current = true
          setSelectedId(null)
          return
        }

        setPageName(h.title ?? '')
        setPageLanguages(h.languages_spoken ?? [])
        setPageAddress(h.address ?? `${h.village_name ?? ''}, ${h.location_district ?? ''}`)
        // A homestay moved back to Drafts keeps its old location in its draft
        setPageLocation(dd?.pageLocation ?? savedLocation)

        const raw = (h.homestay_blocks ?? [])
          .sort((a: any, b: any) => a.sort_order - b.sort_order)

        const loaded: CanvasBlock[] = raw.map((block: any, i: number) => {
          const d    = block.content_data ?? {}
          const type = block.block_type as BlockType
          const images: Record<string, string> = {}
          const texts:  Record<string, string> = {}

          switch (type) {
            case 'hero':
              if (d.cover_image_url)   images['cover']   = d.cover_image_url
              if (d.tagline)           texts['tagline']  = d.tagline
              break
            case 'contact':
              texts['contact-host-name'] = d.host_name ?? h.host_name ?? ''
              if (d.phone        || h.contact_phone)   { texts['contact-phone']         = d.phone        ?? h.contact_phone   ?? ''; texts['contact-phone-show']         = d.phone_show         === false ? 'false' : 'true' }
              if (d.whatsapp     || h.whatsapp_number) { texts['contact-whatsapp']       = d.whatsapp     ?? h.whatsapp_number ?? ''; texts['contact-whatsapp-show']       = d.whatsapp_show       === false ? 'false' : 'true' }
              if (d.email        || h.email)           { texts['contact-email']          = d.email        ?? h.email           ?? ''; texts['contact-email-show']          = d.email_show          === false ? 'false' : 'true' }
              if (d.address      || h.address)         { texts['contact-address']        = d.address      ?? h.address         ?? ''; texts['contact-address-show']        = d.address_show        === false ? 'false' : 'true' }
              if (d.calling_window || h.calling_window){ texts['contact-calling-window'] = d.calling_window ?? h.calling_window ?? ''; texts['contact-calling-window-show'] = d.calling_window_show === false ? 'false' : 'true' }
              if (d.alt_phone)    { texts['contact-alt-phone']    = d.alt_phone;    texts['contact-alt-phone-show']    = d.alt_phone_show    === false ? 'false' : 'true' }
              if (d.alt_whatsapp) { texts['contact-alt-whatsapp'] = d.alt_whatsapp; texts['contact-alt-whatsapp-show'] = d.alt_whatsapp_show === false ? 'false' : 'true' }
              if (d.website)      { texts['contact-website']      = d.website;      texts['contact-website-show']      = d.website_show      === false ? 'false' : 'true' }
              if (d.instagram)    { texts['contact-instagram']    = d.instagram;    texts['contact-instagram-show']    = d.instagram_show    === false ? 'false' : 'true' }
              if (d.facebook)     { texts['contact-facebook']     = d.facebook;     texts['contact-facebook-show']     = d.facebook_show     === false ? 'false' : 'true' }
              if (d.youtube)      { texts['contact-youtube']      = d.youtube;      texts['contact-youtube-show']      = d.youtube_show      === false ? 'false' : 'true' }
              break
            case 'host-story':
              if (d.host_image_url)         images['host-photo']  = d.host_image_url
              if (d.story_title)            texts['story-title']  = d.story_title
              if (d.story_text)             texts['story-body']   = d.story_text
              if (d.host_photo_shape)       texts['host-shape']   = d.host_photo_shape
              if (d.host_photo_zoom != null) texts['host-zoom']   = String(d.host_photo_zoom)
              if (d.host_photo_pan_x != null) {
                texts['host-pan-x'] = String(d.host_photo_pan_x)
                texts['host-pan-y'] = String(d.host_photo_pan_y ?? 0)
              } else if (d.host_photo_position) {
                // Convert legacy grid position to pan percentages
                const PAN: Record<string, [number, number]> = {
                  'top-left': [0,0], 'top': [50,0], 'top-right': [100,0],
                  'left': [0,50], 'center': [50,50], 'right': [100,50],
                  'bottom-left': [0,100], 'bottom': [50,100], 'bottom-right': [100,100],
                }
                const [px, py] = PAN[d.host_photo_position] ?? [50, 0]
                texts['host-pan-x'] = String(px)
                texts['host-pan-y'] = String(py)
              }
              break
            case 'activity-log':
              texts['activities'] = JSON.stringify(d.highlight_species ?? [])
              break
            case 'rules-block': {
              if (d.title) texts['rules-title'] = d.title
              const rulesRows = d.sections as Array<{ rowId: string; cols: Array<{ id: string; title?: string; items?: string[] }> }> | undefined
              if (rulesRows?.length) {
                texts['rules-rows'] = JSON.stringify(
                  rulesRows.map(row => ({ rowId: row.rowId, cols: row.cols.map(c => c.id) }))
                )
                rulesRows.forEach(row => row.cols.forEach(col => {
                  if (col.title) texts[`${col.id}-title`] = col.title
                  if (col.items?.length) texts[`${col.id}-items`] = JSON.stringify(col.items)
                }))
              }
              break
            }
            case 'how-to-reach': {
              if (d.title) texts['reach-title'] = d.title
              const reachRows = d.sections as Array<{ rowId: string; cols: Array<{ id: string; title?: string; items?: string[] }> }> | undefined
              if (reachRows?.length) {
                texts['reach-rows'] = JSON.stringify(
                  reachRows.map(row => ({ rowId: row.rowId, cols: row.cols.map(c => c.id) }))
                )
                reachRows.forEach(row => row.cols.forEach(col => {
                  if (col.title) texts[`${col.id}-title`] = col.title
                  if (col.items?.length) texts[`${col.id}-items`] = JSON.stringify(col.items)
                }))
              }
              break
            }
            case 'video':
              if (d.youtube_video_id)  texts['youtube-url'] = d.youtube_video_id
              break
            case 'gallery': {
              const items = (d.items ?? []) as Array<{ url: string; ratio: string; description?: string }>
              const meta  = items.map((item, idx) => {
                const key = `gallery-${idx}`
                if (item.url)         images[key] = item.url
                if (item.description) texts[`${key}-desc`] = item.description
                return { key, ratio: item.ratio ?? 'square' }
              })
              texts['gallery-meta'] = JSON.stringify(meta)
              break
            }
            case 'map':
              if (d.location)     texts['map-location']     = d.location
              if (d.region)       texts['map-region']       = d.region
              if (d.nearest_town) texts['map-nearest-town'] = d.nearest_town
              break
            case 'food': {
              if (d.label)         texts['food-label']        = d.label
              if (d.title)         texts['food-title']        = d.title
              if (d.description)   texts['food-desc']         = d.description
              if (d.dishes_label)  texts['food-dishes-label'] = d.dishes_label
              const foodItems = (d.items ?? []) as Array<{ id?: string; name?: string }>
              const foodIds = foodItems.map((item, i) => item.id ?? `fd-${i}`)
              if (foodIds.length) texts['food-meta'] = JSON.stringify(foodIds)
              foodItems.forEach((item, i) => {
                const fid = foodIds[i]
                if (item.name) texts[`${fid}-name`] = item.name
              })
              const highlights = (d.highlights ?? []) as Array<{ id?: string; icon?: string; label?: string; sublabel?: string }>
              const hids = highlights.map((h, i) => h.id ?? `fh-${i}`)
              if (hids.length) texts['food-highlights-meta'] = JSON.stringify(hids)
              highlights.forEach((h, i) => {
                const hid = hids[i]
                if (h.icon)     texts[`${hid}-icon`]     = h.icon
                if (h.label)    texts[`${hid}-label`]    = h.label
                if (h.sublabel) texts[`${hid}-sublabel`] = h.sublabel
              })
              break
            }
            case 'rooms': {
              if (d.label)       texts['rooms-label']       = d.label
              if (d.title)       texts['rooms-title']       = d.title
              if (d.description) texts['rooms-desc']        = d.description
              if (d.count_stat)  texts['rooms-count-stat']  = d.count_stat
              if (d.guests_stat) texts['rooms-guests-stat'] = d.guests_stat
              const rooms = (d.rooms ?? []) as Array<{ id?: string; image_url?: string; name?: string; guests?: string; price?: string; details?: string }>
              const ids = rooms.map((r, i) => r.id ?? `rm-${i}`)
              if (ids.length) texts['rooms-meta'] = JSON.stringify(ids)
              rooms.forEach((r, i) => {
                const rid = ids[i]
                if (r.image_url) images[rid]               = r.image_url
                if (r.name)      texts[`${rid}-name`]      = r.name
                if (r.guests)    texts[`${rid}-guests`]    = r.guests
                if (r.price)     texts[`${rid}-price`]     = r.price
                if (r.details)   texts[`${rid}-details`]   = r.details
              })
              break
            }
            default: break
          }

          // Load saved element styles generically
          if (d.styles && typeof d.styles === 'object') {
            Object.assign(texts, d.styles)
          }

          // Load saved layout rows generically
          if (d.layout && typeof d.layout === 'object') {
            const layout = d.layout as { rows?: unknown; cells?: Record<string, string>; images?: Record<string, string> }
            if (Array.isArray(layout.rows) && layout.rows.length > 0) {
              texts['layout-rows'] = JSON.stringify(layout.rows)
            }
            if (layout.cells) Object.assign(texts, layout.cells)
            if (layout.images) Object.assign(images, layout.images)
          }

          // Load saved sub-texts generically
          if (Array.isArray(d.sub_texts) && d.sub_texts.length > 0) {
            const ids = (d.sub_texts as { id: string; content: string }[]).map(st => st.id)
            texts['sub-texts'] = JSON.stringify(ids)
            for (const st of d.sub_texts as { id: string; content: string }[]) {
              if (st.id && st.content) texts[st.id] = st.content
            }
          }

          return {
            id:     `loaded-${type}-${i}`,
            type,
            props:  { ...DEFAULT_PROPS, images, texts },
            hidden: d.hidden === true,
          }
        })

        if (loaded.length > 0) {
          setBlocks(loaded)
          // Reset history — don't allow undoing back to blank initial state
          historyRef.current      = []
          lastSnapshotRef.current = loaded
          skipSnapshotRef.current = true
        }
        setSelectedId(null)
      })
  }, [editSlug])

  /* ── Migrate localStorage draft for new homestays (no slug) ── */
  useEffect(() => {
    if (editSlug || isNew) return
    try {
      const raw = localStorage.getItem('benative-builder-draft')
      if (!raw) return
      const draft = JSON.parse(raw)
      if (draft.blocks)         setBlocks(draft.blocks)
      if (draft.pageName)       setPageName(draft.pageName)
      if (draft.pageHighlights) setPageHighlights(draft.pageHighlights)
      if (draft.pageLanguages)  setPageLanguages(draft.pageLanguages)
      if (draft.pageAddress)    setPageAddress(draft.pageAddress)
    } catch {}
  }, [])

  /* ── Debounced snapshot on every blocks change ───────────── */
  useEffect(() => {
    if (skipSnapshotRef.current) {
      skipSnapshotRef.current = false
      lastSnapshotRef.current = blocks
      return
    }
    if (snapshotTimer.current) clearTimeout(snapshotTimer.current)
    snapshotTimer.current = setTimeout(() => {
      if (lastSnapshotRef.current !== blocks) {
        historyRef.current = [...historyRef.current.slice(-49), lastSnapshotRef.current]
        lastSnapshotRef.current = blocks
      }
    }, 600)
  }, [blocks])

  /* ── Ctrl+Z / Cmd+Z keyboard listener ───────────────────── */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== 'z' || e.shiftKey) return
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return   // let browser handle native undo in text fields
      e.preventDefault()
      if (historyRef.current.length === 0) return
      const prev = historyRef.current[historyRef.current.length - 1]
      historyRef.current      = historyRef.current.slice(0, -1)
      skipSnapshotRef.current = true
      lastSnapshotRef.current = prev
      if (snapshotTimer.current) clearTimeout(snapshotTimer.current)
      setBlocks(prev)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const save = useCallback(async (slug: string | undefined) => {
    setSaving(true)
    setSaveError(null)
    try {
      const result = await saveDraft({
        slug,
        pageName,
        pageHighlights,
        pageLanguages,
        pageAddress,
        pageLocation,
        blocks,
        seo,
        hostAnswers,
      })
      if (result.success) {
        setSavedAt(new Date())
        if (!slug && result.slug) {
          liveTitleRef.current = null
          router.replace(`/admin/builder?slug=${result.slug}`)
        }
      } else {
        setSaveError(result.error ?? 'Save failed')
      }
    } catch (e: any) {
      setSaveError(e?.message ?? 'Save failed')
    } finally {
      setSaving(false)
    }
  }, [pageName, pageHighlights, pageLanguages, pageAddress, pageLocation, blocks, seo, hostAnswers, router])

  const handleSave = useCallback(() => {
    // The dummy homestay needs its own name first, so Drafts does not fill up with nameless ones
    if (pageName.includes(NEW_HOMESTAY_NAME)) { setSaveError('Write the homestay name first'); return }
    const name = pageName.trim().toLowerCase()
    const live = liveTitleRef.current
    if (live !== null && name !== live.trim().toLowerCase() && name !== keptNameRef.current) {
      setShowSaveAsNew(true)
      return
    }
    save(editSlug ?? undefined)
  }, [editSlug, pageName, save])

  const handlePublished = useCallback((slug: string) => {
    publishedSlugRef.current = slug
    liveTitleRef.current     = pageName
    if (hasSeo(seo)) seoSavedRef.current = true
  }, [pageName, seo])

  // The SEO settings go with Publish (and the host's Launch) only once there are some, or to empty saved ones,
  // so publishing works as before until supabase/homestay_seo.sql has been run
  const seoToPublish = hasSeo(seo) || seoSavedRef.current ? seo : undefined

  // The SEO panel's preview and checks: the title and description the page will use, and the score
  const autoSeo     = useMemo(() => builderAutoSeo(pageName, pageAddress, blocks), [pageName, pageAddress, blocks])
  const pageSlug    = toSlug(pageName)
  const seoAnalysis = useMemo(() => analyzeSeo({
    keyword:     seo.keyword,
    title:       seo.title.trim()       || autoSeo.title,
    description: seo.description.trim() || autoSeo.description,
    slug:        pageSlug,
    blocks,
  }), [seo, autoSeo, pageSlug, blocks])

  // A draft's old address no longer exists after publishing, so the builder moves to the published one.
  // Changing the address reloads the page, so this waits until the success box is closed.
  const closePublish = useCallback(() => {
    setShowPublish(false)
    const slug = publishedSlugRef.current
    publishedSlugRef.current = null
    if (slug && slug !== editSlug) router.replace(`/admin/builder?slug=${slug}`)
  }, [editSlug, router])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const selectedBlock = blocks.find(b => b.id === selectedId) ?? null

  /* ── Block operations ────────────────────────────────── */
  const addBlock = useCallback((type: BlockType, atIndex?: number) => {
    const b = makeBlock(type)
    setBlocks(prev => {
      if (atIndex !== undefined && atIndex >= 0) {
        const next = [...prev]
        next.splice(atIndex, 0, b)
        return next
      }
      return [...prev, b]
    })
    setSelectedId(b.id)
  }, [])

  const removeBlock = useCallback((id: string) => {
    setBlocks(prev => prev.filter(b => b.id !== id))
    setSelectedId(prev => prev === id ? null : prev)
  }, [])

  const updateBlock = useCallback((id: string, props: Partial<BlockProps>) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, props: { ...b.props, ...props } } : b))
  }, [])

  const moveBlock = useCallback((id: string, dir: 'up' | 'down') => {
    setBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id)
      if (idx < 0) return prev
      const next = dir === 'up' ? Math.max(0, idx - 1) : Math.min(prev.length - 1, idx + 1)
      return arrayMove(prev, idx, next)
    })
  }, [])

  const duplicateBlock = useCallback((id: string) => {
    setBlocks(prev => {
      const idx = prev.findIndex(b => b.id === id)
      if (idx < 0) return prev
      const orig = prev[idx]
      const clone: CanvasBlock = { ...orig, id: makeId() }
      const next = [...prev]
      next.splice(idx + 1, 0, clone)
      return next
    })
  }, [])

  const toggleHiddenBlock = useCallback((id: string) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, hidden: !b.hidden } : b))
  }, [])

  /* ── Image operations (via context) ──────────────────── */
  const updateImage = useCallback((blockId: string, imageKey: string, url: string | null) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const images = { ...(b.props.images ?? {}) }
      if (url === null) delete images[imageKey]
      else images[imageKey] = url
      return { ...b, props: { ...b.props, images } }
    }))
  }, [])

  const getImage = useCallback((blockId: string, imageKey: string, defaultUrl: string): string => {
    const block = blocks.find(b => b.id === blockId)
    return block?.props.images?.[imageKey] ?? defaultUrl
  }, [blocks])

  /* ── Text operations (via context) ───────────────────── */
  const updateText = useCallback((blockId: string, textKey: string, value: string | null) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const texts = { ...(b.props.texts ?? {}) }
      if (value === null) delete texts[textKey]
      else texts[textKey] = value
      return { ...b, props: { ...b.props, texts } }
    }))
  }, [])

  const getText = useCallback((blockId: string, textKey: string, defaultValue: string): string => {
    const block = blocks.find(b => b.id === blockId)
    return block?.props.texts?.[textKey] ?? defaultValue
  }, [blocks])

  const addSubTextToSelected = useCallback(() => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== selectedId) return b
      const texts = { ...(b.props.texts ?? {}) }
      const existing: string[] = (() => { try { return JSON.parse(texts['sub-texts'] ?? '[]') } catch { return [] } })()
      const newId = `st-${Date.now()}`
      texts['sub-texts'] = JSON.stringify([...existing, newId])
      texts[newId] = ''
      return { ...b, props: { ...b.props, texts } }
    }))
  }, [selectedId])

  /* ── Layout row/cell operations ─────────────────────────── */
  const parseRows = (txt: Record<string, string>): LayoutRow[] => {
    try { return JSON.parse(txt['layout-rows'] ?? '[]') } catch { return [] }
  }

  const addLayoutRow = useCallback((blockId: string, cellType: 'text' | 'image' | 'list') => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const texts = { ...(b.props.texts ?? {}) }
      const rows  = parseRows(texts)
      const rowId  = `row-${Date.now()}`
      const cellId = `cell-${Date.now()}`
      const newRow: LayoutRow = { id: rowId, cols: 1, cells: [{ id: cellId, type: cellType }] }
      texts['layout-rows'] = JSON.stringify([...rows, newRow])
      return { ...b, props: { ...b.props, texts } }
    }))
  }, [])

  const removeLayoutRow = useCallback((blockId: string, rowId: string) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const texts = { ...(b.props.texts ?? {}) }
      texts['layout-rows'] = JSON.stringify(parseRows(texts).filter(r => r.id !== rowId))
      return { ...b, props: { ...b.props, texts } }
    }))
  }, [])

  const setRowCols = useCallback((blockId: string, rowId: string, cols: 1 | 2 | 3) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const texts = { ...(b.props.texts ?? {}) }
      const rows  = parseRows(texts).map(r => {
        if (r.id !== rowId) return r
        const cells = [...r.cells]
        while (cells.length < cols) {
          cells.push({ id: `cell-${Date.now()}-${cells.length}`, type: 'empty' as CellType })
        }
        return { ...r, cols, cells: cells.slice(0, cols) }
      })
      texts['layout-rows'] = JSON.stringify(rows)
      return { ...b, props: { ...b.props, texts } }
    }))
  }, [])

  const setCellType = useCallback((blockId: string, rowId: string, cellId: string, type: CellType) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const texts = { ...(b.props.texts ?? {}) }
      const rows  = parseRows(texts).map(r => {
        if (r.id !== rowId) return r
        return { ...r, cells: r.cells.map((c: LayoutCell) => c.id === cellId ? { ...c, type } : c) }
      })
      texts['layout-rows'] = JSON.stringify(rows)
      return { ...b, props: { ...b.props, texts } }
    }))
  }, [])

  const clearCell = useCallback((blockId: string, rowId: string, cellId: string) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const texts  = { ...(b.props.texts ?? {}) }
      const images = { ...(b.props.images ?? {}) }
      const rows   = parseRows(texts).map(r => {
        if (r.id !== rowId) return r
        return { ...r, cells: r.cells.map((c: LayoutCell) => c.id === cellId ? { ...c, type: 'empty' as CellType } : c) }
      })
      texts['layout-rows'] = JSON.stringify(rows)
      delete texts[cellId]
      delete texts[`${cellId}-items`]
      delete images[cellId]
      return { ...b, props: { ...b.props, texts, images } }
    }))
  }, [])

  const removeSubText = useCallback((blockId: string, subTextId: string) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId) return b
      const texts = { ...(b.props.texts ?? {}) }
      const existing: string[] = (() => { try { return JSON.parse(texts['sub-texts'] ?? '[]') } catch { return [] } })()
      texts['sub-texts'] = JSON.stringify(existing.filter(id => id !== subTextId))
      delete texts[subTextId]
      const STYLE_SUFFIXES = ['-font', '-size', '-color', '-bold', '-italic', '-align']
      STYLE_SUFFIXES.forEach(s => delete texts[`${subTextId}${s}`])
      return { ...b, props: { ...b.props, texts } }
    }))
  }, [])

  /* ── Context value ───────────────────────────────────── */
  // The homestay's name and place, as the live page shows them: pre-filled as each gallery photo's description
  const photoDescriptionBase = useMemo(() => {
    const parts = pageAddress.split(',').map(s => s.trim())
    const place = joinPlace(parts[0] ?? '', parts[1] ?? parts[0] ?? '')
    return [pageName.trim(), place].filter(Boolean).join(', ')
  }, [pageName, pageAddress])

  const contextValue = useMemo(() => ({
    updateImage,
    getImage,
    updateText,
    getText,
    previewMode,
    selectedElement,
    setSelectedElement,
    selectedBlockId:      selectedId,
    addSubTextToSelected,
    removeSubText,
    addLayoutRow,
    removeLayoutRow,
    setRowCols,
    setCellType,
    clearCell,
    photoDescriptionBase,
  }), [updateImage, getImage, updateText, getText, previewMode, selectedElement, selectedId, addSubTextToSelected, removeSubText, addLayoutRow, removeLayoutRow, setRowCols, setCellType, clearCell, photoDescriptionBase])

  /* ── Drag handlers ───────────────────────────────────── */
  const handleDragStart = ({ active }: DragStartEvent) => {
    const bt = active.data.current?.blockType as BlockType | undefined
    if (bt) setDraggingType(bt)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDraggingType(null)
    if (!over) return

    const fromPalette = active.data.current?.source === 'palette'

    if (fromPalette) {
      const blockType = active.data.current!.blockType as BlockType
      const overIndex = blocks.findIndex(b => b.id === over.id)
      addBlock(blockType, overIndex >= 0 ? overIndex + 1 : undefined)
    } else {
      const oldIdx = blocks.findIndex(b => b.id === active.id)
      const newIdx = blocks.findIndex(b => b.id === over.id)
      if (oldIdx >= 0 && newIdx >= 0 && oldIdx !== newIdx) {
        setBlocks(prev => arrayMove(prev, oldIdx, newIdx))
      }
    }
  }

  const draggingMeta = PALETTE.find(p => p.type === draggingType)


  return (
    <BuilderContext.Provider value={contextValue}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {/* Full-screen overlay */}
        <div className="fixed inset-0 z-[200] flex flex-col bg-stone-100">

          <BuilderTopbar
            previewMode={previewMode}
            viewport={viewport}
            blockCount={blocks.length}
            onTogglePreview={() => { setPreviewMode(v => !v); if (previewMode) setSelectedId(null) }}
            onViewportChange={setViewport}
            onSave={handleSave}
            saving={saving}
            saveError={saveError}
            savedAt={savedAt}
            onSharePreview={() => setShowPreviewShare(true)}
            onPublish={() => setShowPublish(true)}
            seoScore={seoAnalysis.score}
            onSeo={() => setShowSeo(true)}
            answersOpen={showAnswers}
            onAnswers={hostAnswers ? () => setShowAnswers(v => !v) : undefined}
          />

          <div className="flex flex-1 overflow-hidden">

            {!previewMode && <LeftPanel />}

            <Canvas
              blocks={blocks}
              selectedId={selectedId}
              previewMode={previewMode}
              viewport={viewport}
              onSelect={setSelectedId}
              onRemove={removeBlock}
              onMoveUp={id => moveBlock(id, 'up')}
              onMoveDown={id => moveBlock(id, 'down')}
              onDuplicate={duplicateBlock}
              onToggleHidden={toggleHiddenBlock}
              pageName={pageName}
              onNameChange={setPageName}
              pageHighlights={pageHighlights}
              pageLanguages={pageLanguages}
              onHighlightsChange={setPageHighlights}
              onLanguagesChange={setPageLanguages}
              pageAddress={pageAddress}
              onAddressChange={setPageAddress}
              pageLocation={pageLocation}
              onEditLocation={() => setShowLocation(true)}
            />

            {hostAnswers && showAnswers
              ? <HostAnswersPanel answers={hostAnswers} onClose={() => setShowAnswers(false)} />
              : !previewMode && <RightPanel />}
          </div>
        </div>

        <PreviewShareModal
          open={showPreviewShare}
          onClose={() => setShowPreviewShare(false)}
          blocks={blocks}
          slug={editSlug}
          pageName={pageName}
          pageAddress={pageAddress}
          pageLanguages={pageLanguages}
          pageLocation={pageLocation}
          seo={seoToPublish}
        />

        <SeoPanel
          open={showSeo}
          onClose={() => setShowSeo(false)}
          seo={seo}
          onChange={setSeo}
          autoTitle={autoSeo.title}
          autoDescription={autoSeo.description}
          slug={pageSlug}
          analysis={seoAnalysis}
        />

        <MapLocationModal
          open={showLocation}
          location={pageLocation}
          onClose={() => setShowLocation(false)}
          onSave={location => { setPageLocation(location); setShowLocation(false) }}
        />

        <SaveAsNewModal
          open={showSaveAsNew}
          liveTitle={liveTitleRef.current ?? ''}
          pageName={pageName}
          onClose={() => setShowSaveAsNew(false)}
          onSaveAsNew={() => { setShowSaveAsNew(false); save(undefined) }}
          onKeep={() => {
            keptNameRef.current = pageName.trim().toLowerCase()
            setShowSaveAsNew(false)
            save(editSlug ?? undefined)
          }}
        />

        <PublishModal
          open={showPublish}
          onClose={closePublish}
          onPublished={handlePublished}
          builderData={{
            title:     pageName,
            draftSlug: editSlug ?? undefined,
            hostName:  blocks.find(b => b.type === 'contact')?.props.texts?.['contact-host-name'] ?? '',
            phone:     blocks.find(b => b.type === 'contact')?.props.texts?.['contact-phone']    ?? '',
            whatsapp:  blocks.find(b => b.type === 'contact')?.props.texts?.['contact-whatsapp'] ?? '',
            email:     blocks.find(b => b.type === 'contact')?.props.texts?.['contact-email']    ?? '',
            address:   pageAddress,
            languages: pageLanguages,
            location:  pageLocation,
            blocks,
            seo:       seoToPublish,
          }}
        />

        <DragOverlay dropAnimation={{ duration: 150, easing: 'ease' }}>
          {draggingType && draggingMeta && (
            <div className="flex items-center gap-2.5 px-3 py-2 bg-white border-2 border-brand-400 rounded-xl shadow-2xl text-sm font-semibold text-brand-700 opacity-95 rotate-1 scale-105">
              <span className="text-base">{draggingMeta.emoji}</span>
              <span>{draggingMeta.label}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </BuilderContext.Provider>
  )
}
