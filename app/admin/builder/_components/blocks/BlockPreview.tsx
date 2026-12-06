'use client'

import React, { useState, useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import type { CanvasBlock } from '../BuilderTypes'
import { FaInstagram, FaFacebookF, FaYoutube } from 'react-icons/fa'
import { ShieldCheck, MapPin, Ban, ScrollText, Globe, Globe2, X, Plus, LayoutGrid, Info, Type, Image as ImageIcon, List, Navigation, Fish, Utensils, Sun, Heart, Leaf, Home, Sprout, Coffee, Wheat, Disc2, Salad, BedDouble, Users, Beef, Drumstick, Egg, ChefHat, Flame, Apple, Soup, Pizza, Sandwich, Carrot, Cherry, Cookie } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import EditableImage from '../EditableImage'
import EditableText from '../EditableText'
import ActivityLogBlock from './ActivityLogBlock'
import { SortableArea, SortableItem, arrayMove } from './Sortable'
import ImagePickerModal from '../ImagePickerModal'
import { useBuilder } from '../BuilderContext'
import type { LayoutRow, LayoutCell, CellType } from '../BuilderContext'

/* ─── Block theme helper ─────────────────────────────────── */
function useBlockTheme(id: string): React.CSSProperties {
  const { getText } = useBuilder()
  const bg = getText(id, '_bg-color', '')
  return bg ? { backgroundColor: bg } : {}
}

/* ─── 1. HERO BLOCK ─────────────────────────────────────── */
function HeroPreview({ id }: { id: string }) {
  const theme = useBlockTheme(id)
  return (
    <div className="rounded-2xl overflow-hidden border border-stone-200 bg-white" style={theme}>
      <div className="w-full aspect-[16/9] overflow-hidden">
        <EditableImage
          blockId={id} imageKey="cover"
          defaultUrl="https://images.unsplash.com/photo-1586348943529-beaae6c28db9?w=600&q=70"
          wrapperClassName="w-full h-full"
          className="w-full h-full object-cover"
        />
      </div>
      {/* Builder only: what this photo is used for on the site */}
      <div className="flex items-start gap-2 px-6 py-2.5 bg-brand-50 border-b border-brand-100 text-xs text-brand-800">
        <Info size={14} className="mt-0.5 shrink-0" />
        <p>
          This photo is used as the homestay&apos;s card image on Discover. The homestay page opens with the
          photo gallery instead, if the homestay has one.
        </p>
      </div>
      <div className="px-6 py-4">
        <EditableText
          blockId={id} textKey="tagline"
          defaultValue="Where the jungle meets your pillow."
          className="text-base text-stone-600 italic"
          as="p"
        />
        <LayoutSection blockId={id} />
      </div>
    </div>
  )
}

/* ─── 1b. CONTACT BLOCK ──────────────────────────────────── */
const PHONE_RE = /^\+[1-9]\d{6,14}$/
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const URL_RE   = /^https?:\/\/.+/

function validatePhone(v: string) { return PHONE_RE.test(v.replace(/\s/g, '')) ? null : 'Use international format: +91 9876543210' }
function validateEmail(v: string) { return EMAIL_RE.test(v) ? null : 'Enter a valid email address' }
function validateUrl(v: string)   { return URL_RE.test(v)   ? null : 'Must start with http:// or https://' }

function ContactFieldRow({
  blockId, textKey, showKey, label, placeholder, emoji,
  validate,
}: {
  blockId: string
  textKey: string
  showKey?: string
  label: string
  placeholder: string
  emoji: string
  validate?: (v: string) => string | null
}) {
  const { getText, updateText } = useBuilder()
  const [error, setError] = useState<string | null>(null)

  const value = getText(blockId, textKey, '')
  const show  = showKey ? getText(blockId, showKey, 'true') !== 'false' : true

  const handleBlur = () => {
    if (validate && value.trim()) setError(validate(value))
    else setError(null)
  }

  return (
    <div className="flex items-start gap-2 px-4 py-2.5 border-b border-stone-100 last:border-0">
      <span className="text-sm shrink-0 mt-1">{emoji}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 mb-0.5">{label}</p>
        <input
          value={value}
          onChange={e => updateText(blockId, textKey, e.target.value)}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={`w-full text-sm text-stone-700 placeholder:text-stone-300 bg-transparent outline-none border-b pb-0.5 transition-colors ${
            error ? 'border-rose-300' : 'border-transparent focus:border-brand-300'
          }`}
        />
        {error && <p className="text-[10px] text-rose-500 mt-0.5">{error}</p>}
      </div>
      {showKey && (
        <label className="flex items-center gap-1 shrink-0 cursor-pointer pt-3.5">
          <input
            type="checkbox"
            checked={show}
            onChange={e => updateText(blockId, showKey, e.target.checked ? 'true' : 'false')}
            className="w-3.5 h-3.5 accent-brand-600"
          />
          <span className="text-[9px] text-stone-400">Show</span>
        </label>
      )}
    </div>
  )
}

function ContactPreview({ id }: { id: string }) {
  const { getText, previewMode } = useBuilder()
  const theme = useBlockTheme(id)

  if (previewMode) {
    const name    = getText(id, 'contact-host-name', 'Host Name')
    const phone   = getText(id, 'contact-phone', '') || getText(id, 'contact-whatsapp', '')
    const email   = getText(id, 'contact-email', '')
    const address = getText(id, 'contact-address', '')
    const window_ = getText(id, 'contact-calling-window', '')

    const filled = (key: string) => !!getText(id, `contact-${key}`, '') && getText(id, `contact-${key}-show`, 'true') !== 'false'
    // As on the live page: all four logos, in the brand colour when filled in, gray when empty
    const socials = [
      { has: filled('website'),   Icon: Globe,       color: '#1e6b1e' },
      { has: filled('instagram'), Icon: FaInstagram, color: '#E1306C' },
      { has: filled('facebook'),  Icon: FaFacebookF, color: '#1877F2' },
      { has: filled('youtube'),   Icon: FaYoutube,   color: '#FF0000' },
    ]
    const hasMap = filled('maps-link')

    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4">
        <p className="font-semibold text-stone-900 text-base">{name}</p>
        <div className="rounded-2xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 p-4 space-y-3">
          <div className="flex items-center gap-3 w-full bg-green-500 text-white font-semibold py-3 px-4 rounded-xl">
            <WAIcon size={18} />
            <span className="flex-1 text-sm">Chat with Host on WhatsApp</span>
          </div>
          {(phone || email || address || window_) && (
            <div className="space-y-1.5 pt-1">
              {phone   && <p className="text-xs text-stone-500">📞 {phone}</p>}
              {email   && <p className="text-xs text-stone-500">✉️ {email}</p>}
              {address && <p className="text-xs text-stone-500">📍 {address}</p>}
              {window_ && <p className="text-xs text-stone-500">🕐 Best time: {window_}</p>}
            </div>
          )}
          <div className="flex gap-2 pt-1 border-t border-green-100">
            {socials.map(({ has, Icon, color }, i) => (
              <span
                key={i}
                className={`w-8 h-8 rounded-full flex items-center justify-center ${has ? 'bg-green-100' : 'bg-white/60 text-stone-300'}`}
                style={has ? { color } : undefined}
              >
                <Icon size={15} />
              </span>
            ))}
            {hasMap && <span className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-sm">🗺️</span>}
          </div>
        </div>
        <p className="text-[10px] text-stone-400 text-center">Shown after login + code of conduct on live site</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden" style={theme}>
      <div className="bg-stone-50 border-b border-stone-200 px-4 py-2.5 flex items-center gap-2">
        <ShieldCheck size={13} className="text-brand-500" />
        <span className="text-[9px] font-bold uppercase tracking-widest text-stone-500">
          Contact Card — shown after login + code of conduct
        </span>
      </div>

      {/* Host name — always visible, no toggle */}
      <div className="bg-amber-50/50 border-b border-stone-100">
        <ContactFieldRow
          blockId={id} textKey="contact-host-name"
          label="Host Name (always visible)" placeholder="e.g. Meena Patil" emoji="👤"
        />
      </div>

      {/* Contact fields */}
      <ContactFieldRow blockId={id} textKey="contact-phone"        showKey="contact-phone-show"        label="Phone"          placeholder="+91 98765 43210"     emoji="📞" validate={validatePhone} />
      <ContactFieldRow blockId={id} textKey="contact-whatsapp"     showKey="contact-whatsapp-show"     label="WhatsApp"       placeholder="+91 98765 43210"     emoji="💬" validate={validatePhone} />
      <ContactFieldRow blockId={id} textKey="contact-alt-phone"    showKey="contact-alt-phone-show"    label="Alt Phone"      placeholder="+91 98765 43210"     emoji="📱" validate={validatePhone} />
      <ContactFieldRow blockId={id} textKey="contact-alt-whatsapp" showKey="contact-alt-whatsapp-show" label="Alt WhatsApp"   placeholder="+91 98765 43210"     emoji="💬" validate={validatePhone} />
      <ContactFieldRow blockId={id} textKey="contact-email"        showKey="contact-email-show"        label="Email"          placeholder="host@example.com"    emoji="✉️" validate={validateEmail} />
      <ContactFieldRow blockId={id} textKey="contact-address"      showKey="contact-address-show"      label="Address"        placeholder="Village, District"   emoji="📍" />
      <ContactFieldRow blockId={id} textKey="contact-calling-window" showKey="contact-calling-window-show" label="Calling Window" placeholder="5 PM – 8 PM"    emoji="🕐" />

      {/* Social links */}
      <div className="border-t border-stone-200">
        <div className="bg-stone-50 border-b border-stone-100 px-4 py-1.5">
          <span className="text-[9px] font-bold uppercase tracking-widest text-stone-400">Social &amp; Web Links (icon only)</span>
        </div>
        <ContactFieldRow blockId={id} textKey="contact-website"   showKey="contact-website-show"   label="Website"   placeholder="https://yoursite.com"      emoji="🌐" validate={validateUrl} />
        <ContactFieldRow blockId={id} textKey="contact-instagram" showKey="contact-instagram-show" label="Instagram" placeholder="https://instagram.com/..."  emoji="📸" validate={validateUrl} />
        <ContactFieldRow blockId={id} textKey="contact-facebook"  showKey="contact-facebook-show"  label="Facebook"  placeholder="https://facebook.com/..."   emoji="👤" validate={validateUrl} />
        <ContactFieldRow blockId={id} textKey="contact-youtube"   showKey="contact-youtube-show"   label="YouTube"   placeholder="https://youtube.com/..."    emoji="▶️" validate={validateUrl} />
      </div>

      {/* Google Maps */}
      <div className="border-t border-stone-200">
        <div className="bg-stone-50 border-b border-stone-100 px-4 py-1.5">
          <span className="text-[9px] font-bold uppercase tracking-widest text-stone-400">Location (shown after login)</span>
        </div>
        <ContactFieldRow blockId={id} textKey="contact-maps-link" showKey="contact-maps-link-show" label="Google Maps Link" placeholder="https://maps.google.com/..." emoji="🗺️" validate={validateUrl} />
      </div>
    </div>
  )
}

/* ─── 2. HOST STORY ──────────────────────────────────────── */
const SHAPE_OPTIONS   = [
  { value: 'circle',  label: '●', title: 'Circle'  },
  { value: 'rounded', label: '▢', title: 'Rounded' },
  { value: 'square',  label: '■', title: 'Square'  },
] as const

const POSITION_GRID = [
  ['top-left',    'top',    'top-right'   ],
  ['left',        'center', 'right'       ],
  ['bottom-left', 'bottom', 'bottom-right'],
]

const HOST_PHOTO_DEFAULT = 'https://images.unsplash.com/photo-1607746882042-944635dfe10e?w=120&q=70'

function HostPhotoEditor({ id }: { id: string }) {
  const { getText, updateText, getImage, updateImage, previewMode } = useBuilder()
  const [showModal, setShowModal] = useState(false)

  const shape = getText(id, 'host-shape', 'rounded') as 'circle' | 'rounded' | 'square'
  const zoom  = parseFloat(getText(id, 'host-zoom',  '1'))
  const panX  = parseFloat(getText(id, 'host-pan-x', '50'))
  const panY  = parseFloat(getText(id, 'host-pan-y', '0'))
  const src   = getImage(id, 'host-photo', HOST_PHOTO_DEFAULT)

  const imgStyle = {
    objectPosition: `${panX}% ${panY}%`,
    ...(zoom !== 1 ? { transform: `scale(${zoom})`, transformOrigin: `${panX}% ${panY}%` } : {}),
  }

  if (previewMode) {
    return (
      <div className="w-48 h-56 overflow-hidden rounded-xl bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src} alt="Host"
          className="w-full h-full object-cover"
          style={imgStyle}
        />
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-col items-center gap-1.5">
        <div
          className="relative group w-48 h-56 overflow-hidden rounded-xl border-2 border-stone-200 bg-stone-100 cursor-pointer"
          onClick={() => setShowModal(true)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src} alt="Host"
            className="w-full h-full object-cover"
            style={imgStyle}
          />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-white text-[10px] font-bold">Replace</span>
          </div>
        </div>
        <span className="text-[9px] text-stone-400">Click to replace &amp; crop</span>
      </div>

      <AnimatePresence>
        {showModal && (
          <ImagePickerModal
            currentUrl={src}
            onConfirm={() => {}}
            onClose={() => setShowModal(false)}
            withCrop
            cropInitial={{ shape, zoom, panX, panY }}
            onConfirmWithCrop={(url, crop) => {
              updateImage(id, 'host-photo', url)
              updateText(id, 'host-shape', crop.shape)
              updateText(id, 'host-zoom',  String(crop.zoom))
              updateText(id, 'host-pan-x', String(crop.panX))
              updateText(id, 'host-pan-y', String(crop.panY))
              setShowModal(false)
            }}
          />
        )}
      </AnimatePresence>
    </>
  )
}

function HostStoryPreview({ id }: { id: string }) {
  const theme = useBlockTheme(id)
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6" style={theme}>
      <div className="overflow-hidden">
        {/* Photo floated left — text wraps around it */}
        <div className="float-left mr-4 md:mr-6 mb-2">
          <HostPhotoEditor id={id} />
        </div>

        <div className="space-y-2">
          <EditableText
            blockId={id} textKey="story-title"
            defaultValue="Our Story — The Patil Family"
            className="text-base font-semibold text-stone-900 w-full"
            as="h2"
          />
          <EditableText
            blockId={id} textKey="story-body"
            defaultValue="We've farmed this land for three generations. In 2012, we opened our home to travelers — not as a business, but as a way of sharing the life we love."
            multiline
            className="text-sm text-stone-600 leading-relaxed w-full whitespace-pre-wrap"
            as="p"
          />
        </div>
      </div>
      <LayoutSection blockId={id} />
    </div>
  )
}

/* ─── 4. RULES BLOCK ─────────────────────────────────────── */

function bulletIcon(style: string, index: number): React.ReactNode {
  switch (style) {
    case 'dash':   return <span className="text-stone-400 shrink-0 text-xs leading-none">—</span>
    case 'number': return <span className="text-[10px] text-stone-500 font-mono shrink-0 min-w-[14px]">{index + 1}.</span>
    case 'check':  return <span className="text-green-500 shrink-0 text-xs">✓</span>
    case 'arrow':  return <span className="text-brand-500 shrink-0 text-xs">→</span>
    case 'square': return <span className="w-2 h-2 bg-stone-500 shrink-0 block" />
    default:       return <span className="w-1.5 h-1.5 bg-stone-400 rounded-full shrink-0 block" />
  }
}

function EditableList({
  items,
  onAdd,
  onRemove,
  onEdit,
  onMove,
  icon,
  previewMode,
  blockId,
  listKey,
}: {
  items: string[]
  onAdd: (val: string) => void
  onRemove: (i: number) => void
  onEdit: (i: number, val: string) => void
  onMove?: (from: number, to: number) => void   // given: the lines can be dragged into another order
  icon: React.ReactNode
  previewMode: boolean
  blockId?: string
  listKey?: string
}) {
  const { getText, setSelectedElement } = useBuilder()
  const [draft, setDraft] = useState('')
  const [addingItem, setAddingItem] = useState(false)
  const [editingIdx, setEditingIdx] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState('')

  const bulletStyle = (blockId && listKey) ? getText(blockId, `${listKey}-bullet`, 'dot') : null
  const getIcon = (i: number) => bulletStyle ? bulletIcon(bulletStyle, i) : icon

  return (
    <div className="space-y-1.5">
      {blockId && listKey && !previewMode && (
        <button
          onClick={e => { e.stopPropagation(); setSelectedElement({ type: 'list', blockId, listKey }) }}
          className="flex items-center gap-1 text-[10px] font-semibold text-stone-400 hover:text-brand-600 bg-stone-100 hover:bg-brand-50 border border-stone-200 hover:border-brand-300 px-2 py-0.5 rounded-full transition-colors"
        >
          {bulletStyle ? bulletIcon(bulletStyle, 0) : <span className="w-1.5 h-1.5 bg-stone-400 rounded-full block" />}
          <span>Bullet style</span>
        </button>
      )}
    <SortableArea ids={items.map((_, i) => `line-${i}`)} layout="list" onMove={(from, to) => onMove?.(from, to)}>
    <ul className="space-y-1">
      {items.map((item, i) => (
        <SortableItem
          key={i} id={`line-${i}`} as="li" level="line"
          disabled={!onMove || previewMode || editingIdx === i}
          className="flex items-start gap-1.5 group/item"
          handleClassName="-left-4 top-0 w-3.5 h-4"
        >
          <span className="mt-1 shrink-0">{getIcon(i)}</span>
          {!previewMode && editingIdx === i ? (
            <input
              autoFocus
              value={editDraft}
              onChange={e => setEditDraft(e.target.value)}
              onBlur={() => { onEdit(i, editDraft); setEditingIdx(null) }}
              onKeyDown={e => {
                if (e.key === 'Enter') { onEdit(i, editDraft); setEditingIdx(null) }
                if (e.key === 'Escape') setEditingIdx(null)
              }}
              className="flex-1 text-xs bg-brand-50 border border-brand-300 rounded px-1.5 py-0.5 outline-none"
            />
          ) : (
            <span
              className={`flex-1 text-xs text-stone-700 leading-snug ${!previewMode ? 'cursor-text hover:text-brand-700' : ''}`}
              onClick={() => { if (!previewMode) { setEditingIdx(i); setEditDraft(item) } }}
            >
              {item}
            </span>
          )}
          {!previewMode && editingIdx !== i && (
            <button
              onClick={() => onRemove(i)}
              className="opacity-0 group-hover/item:opacity-100 text-rose-400 hover:text-rose-600 transition-opacity shrink-0 mt-0.5"
            >
              <X size={11} />
            </button>
          )}
        </SortableItem>
      ))}
      {!previewMode && (
        <li className="mt-1.5">
          {addingItem ? (
            <input
              autoFocus
              value={draft}
              onChange={e => setDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && draft.trim()) { onAdd(draft.trim()); setDraft(''); setAddingItem(false) }
                if (e.key === 'Escape') { setDraft(''); setAddingItem(false) }
              }}
              onBlur={() => { if (draft.trim()) { onAdd(draft.trim()) }; setDraft(''); setAddingItem(false) }}
              placeholder="Type and press Enter…"
              className="w-full text-[11px] bg-brand-50 border border-brand-300 rounded-lg px-2.5 py-1.5 outline-none transition-colors"
            />
          ) : (
            <button
              onClick={() => setAddingItem(true)}
              className="flex items-center gap-1 text-[10px] text-stone-400 hover:text-brand-600 transition-colors"
            >
              <Plus size={10} /> Add item
            </button>
          )}
        </li>
      )}
    </ul>
    </SortableArea>
    </div>
  )
}

type RulesRow = { rowId: string; cols: string[] }

const DEFAULT_RULES_DATA = [
  { title: 'Safety',         items: ['No smoking inside the house', 'Quiet hours after 10:00 PM'] },
  { title: 'Protection',     items: ['No single-use plastics', 'Respect property and belongings'] },
  { title: 'House Policies', items: ['Check-in after 2:00 PM, check-out by 11:00 AM', 'Traditional attire near prayer areas'] },
]

function RulesSectionBlock({
  blockId, sectionId, onRemove, showRemove, previewMode, movableLines = false,
}: {
  blockId: string; sectionId: string; onRemove: () => void; showRemove: boolean; previewMode: boolean
  movableLines?: boolean   // the lines can be dragged into another order
}) {
  const { getText, updateText } = useBuilder()
  const getItems = (): string[] => { try { return JSON.parse(getText(blockId, `${sectionId}-items`, '[]')) } catch { return [] } }
  const items    = getItems()
  const saveItems = (next: string[]) => updateText(blockId, `${sectionId}-items`, JSON.stringify(next))

  return (
    <div className="relative group/sec flex-1 min-w-0 bg-white border border-stone-200 rounded-xl p-4 space-y-3">
      <EditableText
        blockId={blockId} textKey={`${sectionId}-title`}
        defaultValue="Section Title"
        className="text-xs font-bold uppercase tracking-wider text-stone-500 block w-full"
        as="h3"
      />
      <EditableList
        items={items}
        previewMode={previewMode}
        icon={<span className="w-1.5 h-1.5 bg-stone-400 rounded-full mt-1.5 shrink-0 block" />}
        blockId={blockId}
        listKey={sectionId}
        onAdd={val => saveItems([...items, val])}
        onRemove={i => saveItems(items.filter((_, idx) => idx !== i))}
        onEdit={(i, val) => { const next = [...items]; next[i] = val; saveItems(next) }}
        onMove={movableLines ? (from, to) => saveItems(arrayMove(items, from, to)) : undefined}
      />
      {!previewMode && showRemove && (
        <button
          onClick={e => { e.stopPropagation(); onRemove() }}
          className="absolute -top-2 -right-2 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] opacity-0 group-hover/sec:opacity-100 transition-opacity z-10"
        >×</button>
      )}
    </div>
  )
}

// Moving a card in House Rules or How to Reach: each row keeps its number of cards, and the cards move through
// the places in reading order
function moveCardInRows<R extends { cols: string[] }>(rows: R[], from: number, to: number): R[] {
  const moved = arrayMove(rows.flatMap(r => r.cols), from, to)
  let next = 0
  return rows.map(r => ({ ...r, cols: r.cols.map(() => moved[next++]) }))
}

function RulesBlockPreview({ id }: { id: string }) {
  const { getText, updateText, previewMode } = useBuilder()
  const theme = useBlockTheme(id)

  const getRows = (): RulesRow[] => { try { return JSON.parse(getText(id, 'rules-rows', '[]')) } catch { return [] } }
  const saveRows = (next: RulesRow[]) => updateText(id, 'rules-rows', JSON.stringify(next))

  useEffect(() => {
    if (!getText(id, 'rules-rows', '')) {
      const ts   = Date.now()
      const sec0 = `rs-${ts}-0`; const sec1 = `rs-${ts}-1`; const sec2 = `rs-${ts}-2`
      updateText(id, `${sec0}-title`, DEFAULT_RULES_DATA[0].title)
      updateText(id, `${sec0}-items`, JSON.stringify(DEFAULT_RULES_DATA[0].items))
      updateText(id, `${sec1}-title`, DEFAULT_RULES_DATA[1].title)
      updateText(id, `${sec1}-items`, JSON.stringify(DEFAULT_RULES_DATA[1].items))
      updateText(id, `${sec2}-title`, DEFAULT_RULES_DATA[2].title)
      updateText(id, `${sec2}-items`, JSON.stringify(DEFAULT_RULES_DATA[2].items))
      updateText(id, 'rules-rows', JSON.stringify([
        { rowId: `rr-${ts}-0`, cols: [sec0, sec1] },
        { rowId: `rr-${ts}-1`, cols: [sec2] },
      ]))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const rows = getRows()

  const addRow = () => {
    const ts = Date.now()
    const secId = `rs-${ts}`
    saveRows([...rows, { rowId: `rr-${ts}`, cols: [secId] }])
  }

  const removeRow = (rowId: string) => saveRows(rows.filter(r => r.rowId !== rowId))

  const addColumn = (rowId: string) => {
    const secId = `rs-${Date.now()}`
    saveRows(rows.map(r => r.rowId === rowId ? { ...r, cols: [...r.cols, secId] } : r))
  }

  const removeColumn = (rowId: string, secId: string) => {
    const row = rows.find(r => r.rowId === rowId)
    if (!row) return
    if (row.cols.length <= 1) removeRow(rowId)
    else saveRows(rows.map(r => r.rowId === rowId ? { ...r, cols: r.cols.filter(c => c !== secId) } : r))
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6 space-y-4" style={theme}>
      <div className="flex items-center gap-2">
        <ScrollText size={18} className="text-stone-500 shrink-0" />
        <EditableText
          blockId={id} textKey="rules-title"
          defaultValue="House Rules & Safety"
          className="font-semibold text-stone-900"
          as="h2"
        />
      </div>

      <SortableArea ids={rows.flatMap(r => r.cols)} layout="stay" onMove={(from, to) => saveRows(moveCardInRows(rows, from, to))}>
      <div className="space-y-3">
        {rows.map(row => (
          <div key={row.rowId} className="relative group/row">
            <div className="flex gap-3 items-stretch">
              {row.cols.map(secId => (
                <SortableItem
                  key={secId} id={secId} disabled={previewMode}
                  className="flex-1 min-w-0 flex rounded-xl"
                  handleClassName="-top-2 -left-2 w-5 h-5 rounded-full"
                >
                  <RulesSectionBlock
                    blockId={id}
                    sectionId={secId}
                    onRemove={() => removeColumn(row.rowId, secId)}
                    showRemove={true}
                    previewMode={previewMode}
                    movableLines
                  />
                </SortableItem>
              ))}
              {!previewMode && (
                <button
                  onClick={() => addColumn(row.rowId)}
                  className="shrink-0 w-10 border-2 border-dashed border-stone-200 rounded-xl flex items-center justify-center text-stone-300 hover:border-brand-400 hover:text-brand-500 transition-colors"
                  title="Add column"
                >
                  <Plus size={16} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      </SortableArea>

      {!previewMode && (
        <button
          onClick={addRow}
          className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-stone-200 rounded-xl text-xs font-semibold text-stone-400 hover:border-brand-400 hover:text-brand-600 transition-colors"
        >
          <Plus size={12} /> Add Row
        </button>
      )}
    </div>
  )
}

/* ─── 4b. HOW TO REACH ───────────────────────────────────── */
type ReachRow = { rowId: string; cols: string[] }

const DEFAULT_REACH_DATA = [
  { title: 'By Road',  items: ['Take NH-17 from Goa · approx 2 hrs drive', 'Nearest bus stop: Sawantwadi ST depot'] },
  { title: 'By Train', items: ['Nearest railway station: Kudal (23 km)', 'Auto / cab available from station'] },
  { title: 'By Air',   items: ['Nearest airport: Goa International (90 km)', 'Cab hire recommended from airport'] },
]

function HowToReachPreview({ id }: { id: string }) {
  const { getText, updateText, previewMode } = useBuilder()
  const theme = useBlockTheme(id)

  const getRows = (): ReachRow[] => { try { return JSON.parse(getText(id, 'reach-rows', '[]')) } catch { return [] } }
  const saveRows = (next: ReachRow[]) => updateText(id, 'reach-rows', JSON.stringify(next))

  useEffect(() => {
    if (!getText(id, 'reach-rows', '')) {
      const ts   = Date.now()
      const sec0 = `rc-${ts}-0`; const sec1 = `rc-${ts}-1`; const sec2 = `rc-${ts}-2`
      updateText(id, `${sec0}-title`, DEFAULT_REACH_DATA[0].title)
      updateText(id, `${sec0}-items`, JSON.stringify(DEFAULT_REACH_DATA[0].items))
      updateText(id, `${sec1}-title`, DEFAULT_REACH_DATA[1].title)
      updateText(id, `${sec1}-items`, JSON.stringify(DEFAULT_REACH_DATA[1].items))
      updateText(id, `${sec2}-title`, DEFAULT_REACH_DATA[2].title)
      updateText(id, `${sec2}-items`, JSON.stringify(DEFAULT_REACH_DATA[2].items))
      updateText(id, 'reach-rows', JSON.stringify([
        { rowId: `rr-${ts}-0`, cols: [sec0, sec1] },
        { rowId: `rr-${ts}-1`, cols: [sec2] },
      ]))
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const rows = getRows()

  const addRow = () => {
    const ts = Date.now()
    const secId = `rc-${ts}`
    saveRows([...rows, { rowId: `rr-${ts}`, cols: [secId] }])
  }

  const removeRow = (rowId: string) => saveRows(rows.filter(r => r.rowId !== rowId))

  const addColumn = (rowId: string) => {
    const secId = `rc-${Date.now()}`
    saveRows(rows.map(r => r.rowId === rowId ? { ...r, cols: [...r.cols, secId] } : r))
  }

  const removeColumn = (rowId: string, secId: string) => {
    const row = rows.find(r => r.rowId === rowId)
    if (!row) return
    if (row.cols.length <= 1) removeRow(rowId)
    else saveRows(rows.map(r => r.rowId === rowId ? { ...r, cols: r.cols.filter(c => c !== secId) } : r))
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-stone-50 p-6 space-y-4" style={theme}>
      <div className="flex items-center gap-2">
        <Navigation size={18} className="text-brand-500 shrink-0" />
        <EditableText
          blockId={id} textKey="reach-title"
          defaultValue="How to Reach"
          className="font-semibold text-stone-900"
          as="h2"
        />
      </div>

      <SortableArea ids={rows.flatMap(r => r.cols)} layout="stay" onMove={(from, to) => saveRows(moveCardInRows(rows, from, to))}>
      <div className="space-y-3">
        {rows.map(row => (
          <div key={row.rowId} className="relative group/row">
            <div className="flex gap-3 items-stretch">
              {row.cols.map(secId => (
                <SortableItem
                  key={secId} id={secId} disabled={previewMode}
                  className="flex-1 min-w-0 flex rounded-xl"
                  handleClassName="-top-2 -left-2 w-5 h-5 rounded-full"
                >
                  <RulesSectionBlock
                    blockId={id}
                    sectionId={secId}
                    onRemove={() => removeColumn(row.rowId, secId)}
                    showRemove={true}
                    previewMode={previewMode}
                    movableLines
                  />
                </SortableItem>
              ))}
              {!previewMode && (
                <button
                  onClick={() => addColumn(row.rowId)}
                  className="shrink-0 w-10 border-2 border-dashed border-stone-200 rounded-xl flex items-center justify-center text-stone-300 hover:border-brand-400 hover:text-brand-500 transition-colors"
                  title="Add column"
                >
                  <Plus size={16} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      </SortableArea>

      {!previewMode && (
        <button
          onClick={addRow}
          className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-stone-200 rounded-xl text-xs font-semibold text-stone-400 hover:border-brand-400 hover:text-brand-600 transition-colors"
        >
          <Plus size={12} /> Add Row
        </button>
      )}
    </div>
  )
}

/* ─── 5. VIDEO BLOCK ─────────────────────────────────────── */
function YoutubeUrlInput({ blockId }: { blockId: string }) {
  const { getText, updateText } = useBuilder()
  const value = getText(blockId, 'youtube-url', '')
  return (
    <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-lg px-2.5 py-1.5">
      <span className="text-[9px] font-bold text-stone-400 uppercase tracking-widest shrink-0">YouTube</span>
      <input
        type="text"
        value={value}
        onChange={e => updateText(blockId, 'youtube-url', e.target.value || null)}
        placeholder="Paste YouTube link…"
        className="flex-1 bg-transparent text-[11px] text-brand-600 placeholder:text-stone-300 outline-none min-w-0"
      />
    </div>
  )
}

function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtu.be')) return u.pathname.slice(1).split('?')[0]
    if (u.hostname.includes('youtube.com')) return u.searchParams.get('v')
  } catch {}
  return null
}

function VideoPreview({ id }: { id: string }) {
  const { getText, previewMode } = useBuilder()
  const theme = useBlockTheme(id)
  const ytUrl = getText(id, 'youtube-url', '')
  const videoId = ytUrl ? extractYouTubeId(ytUrl) : null

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4" style={theme}>
      {/* Embed or placeholder */}
      {videoId ? (
        <div className="relative w-full rounded-xl overflow-hidden" style={{ paddingBottom: '56.25%' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
            alt="Video thumbnail"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
            <div className="w-14 h-14 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
              <div className="w-0 h-0 border-t-[8px] border-b-[8px] border-l-[14px] border-transparent border-l-stone-900 ml-1" />
            </div>
          </div>
        </div>
      ) : (
        <div className="relative w-full rounded-xl overflow-hidden bg-stone-100 flex flex-col items-center justify-center gap-1.5 py-12">
          <div className="w-10 h-10 rounded-full bg-stone-200 flex items-center justify-center">
            <div className="w-0 h-0 border-t-[7px] border-b-[7px] border-l-[12px] border-transparent border-l-stone-400 ml-0.5" />
          </div>
          <p className="text-[11px] text-stone-400 font-medium">Paste a YouTube link below</p>
        </div>
      )}

      {/* YouTube URL input */}
      {!previewMode && (
        <div className="mt-3">
          <YoutubeUrlInput blockId={id} />
        </div>
      )}
    </div>
  )
}

/* ─── 6. GALLERY ─────────────────────────────────────────── */
type GalleryRatio = 'square' | 'landscape' | 'portrait'
type GalleryItem  = { key: string; ratio: GalleryRatio }

const RATIO_OPTIONS: { value: GalleryRatio; label: string }[] = [
  { value: 'square',    label: '1:1'  },
  { value: 'landscape', label: '16:9' },
  { value: 'portrait',  label: '3:4'  },
]

const RATIO_CLASS: Record<GalleryRatio, string> = {
  square:    'aspect-square',
  landscape: 'aspect-video',
  portrait:  'aspect-[3/4]',
}

const DEFAULT_META: GalleryItem[] = [
  { key: 'gallery-0', ratio: 'square'    },
  { key: 'gallery-1', ratio: 'landscape' },
  { key: 'gallery-2', ratio: 'square'    },
  { key: 'gallery-3', ratio: 'portrait'  },
  { key: 'gallery-4', ratio: 'square'    },
  { key: 'gallery-5', ratio: 'square'    },
]

const GALLERY_PLACEHOLDER = 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=300&q=60'

const GALLERY_VISIBLE_LIMIT = 6

function GalleryPreview({ id }: { id: string }) {
  const { getText, updateText, getImage, updateImage, previewMode, photoDescriptionBase } = useBuilder()
  const theme = useBlockTheme(id)
  const [expanded, setExpanded] = useState(false)

  const getMeta = (): GalleryItem[] => {
    try {
      const raw = getText(id, 'gallery-meta', '')
      if (raw) return JSON.parse(raw)
    } catch {}
    return DEFAULT_META
  }

  const meta = getMeta()

  const saveMeta = (items: GalleryItem[]) =>
    updateText(id, 'gallery-meta', JSON.stringify(items))

  // Persist DEFAULT_META immediately so publish always has keys to map
  useEffect(() => {
    const raw = getText(id, 'gallery-meta', '')
    if (!raw) saveMeta(DEFAULT_META)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const addSlot = () => {
    const key = `gallery-${Date.now()}`
    saveMeta([...meta, { key, ratio: 'square' }])
  }

  const deleteSlot = (key: string) => {
    saveMeta(meta.filter(m => m.key !== key))
    updateImage(id, key, null)
    updateText(id, `${key}-desc`, null)
    updateText(id, `${key}-desc-auto`, null)
  }

  // Each photo's description box starts filled in: "Povli Forest Homestay, Povli, Sindhudurg: photo 2".
  // A filled-in text follows the name and address while they change (marked "-desc-auto"); once the admin
  // edits the box, the text is theirs and is published exactly as written.
  const photoKeys = meta.filter(m => getImage(id, m.key, '').startsWith('http')).map(m => m.key)
  const photoKeysSig = photoKeys.join('|')
  useEffect(() => {
    if (!photoDescriptionBase) return
    photoKeys.forEach((key, i) => {
      const current = getText(id, `${key}-desc`, '').trim()
      const isAuto  = getText(id, `${key}-desc-auto`, '') === 'true'
      if (current && !isAuto) return
      const filled = `${photoDescriptionBase}: photo ${i + 1}`
      if (current === filled) return
      updateText(id, `${key}-desc`, filled)
      updateText(id, `${key}-desc-auto`, 'true')
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, photoDescriptionBase, photoKeysSig])

  const setRatio = (key: string, ratio: GalleryRatio) =>
    saveMeta(meta.map(m => m.key === key ? { ...m, ratio } : m))

  // Count by grid cells so the cut is always at exactly 2 rows
  let galleryCellCount = 0
  let galleryVisibleCount = meta.length
  if (previewMode && !expanded) {
    for (let i = 0; i < meta.length; i++) {
      const cells = meta[i].ratio === 'landscape' ? 3 : 1
      if (galleryCellCount + cells > GALLERY_VISIBLE_LIMIT) { galleryVisibleCount = i; break }
      galleryCellCount += cells
    }
  }

  const visibleMeta     = (previewMode && !expanded) ? meta.slice(0, galleryVisibleCount) : meta
  const hiddenCount     = Math.max(0, meta.length - galleryVisibleCount)
  const showPlusOverlay = previewMode && !expanded && hiddenCount > 0

  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden" style={theme}>
      {!previewMode && (
        <div className="flex items-center justify-end px-4 py-2 border-b border-stone-100">
          <button
            onClick={addSlot}
            className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-full transition-colors"
          >
            <Plus size={12} /> Add Photo
          </button>
        </div>
      )}

      {/* Photos can be dragged to another place; each moves with its shape and description */}
      <SortableArea ids={visibleMeta.map(m => m.key)} layout="stay" onMove={(from, to) => saveMeta(arrayMove(meta, from, to))}>
      <div className="grid grid-cols-3 gap-px items-start grid-flow-row-dense">
        {visibleMeta.map((item, i) => {
          const isLastVisible = showPlusOverlay && i === visibleMeta.length - 1
          return (
            <SortableItem
              key={item.key} id={item.key} disabled={previewMode}
              className={item.ratio === 'landscape' ? 'col-span-3' : 'col-span-1'}
              handleClassName="top-1 left-1 w-6 h-6"
            >
              <div className={`relative group/slot overflow-hidden ${RATIO_CLASS[item.ratio]}`}>
                <EditableImage
                  blockId={id} imageKey={item.key}
                  defaultUrl={GALLERY_PLACEHOLDER}
                  wrapperClassName="w-full h-full"
                  className="w-full h-full object-cover"
                />

                {isLastVisible && (
                  <div
                    onClick={() => setExpanded(true)}
                    className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center cursor-pointer gap-1 z-20"
                  >
                    <span className="text-white text-2xl font-bold">+{hiddenCount}</span>
                    <span className="text-white/80 text-xs font-medium">more photos</span>
                  </div>
                )}

                {!previewMode && (
                  <>
                    {/* Delete slot */}
                    <button
                      onClick={e => { e.stopPropagation(); deleteSlot(item.key) }}
                      className="absolute top-1 right-1 z-30 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover/slot:opacity-100 transition-opacity shadow"
                    >
                      <X size={9} />
                    </button>

                    {/* Ratio selector */}
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 z-30 flex gap-0.5 opacity-0 group-hover/slot:opacity-100 transition-opacity">
                      {RATIO_OPTIONS.map(r => (
                        <button
                          key={r.value}
                          onClick={e => { e.stopPropagation(); setRatio(item.key, r.value) }}
                          className={`text-[9px] px-1.5 py-0.5 rounded font-bold transition-colors ${
                            item.ratio === r.value
                              ? 'bg-white text-stone-900 shadow'
                              : 'bg-black/50 text-white hover:bg-black/70'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* What the photo shows: the page's description of it for Google Images and screen readers.
                  The text the builder filled in is grey and italic until someone types in the box. */}
              {!previewMode && (() => {
                const filledIn = getText(id, `${item.key}-desc-auto`, '') === 'true'
                return (
                <input
                  value={getText(id, `${item.key}-desc`, '')}
                  onChange={e => { updateText(id, `${item.key}-desc`, e.target.value || null); updateText(id, `${item.key}-desc-auto`, null) }}
                  maxLength={120}
                  placeholder="Describe this photo"
                  title={(filledIn ? 'Filled in for you: replace it with what the photo shows. ' : '') + 'What the photo shows, e.g. "Sunset from the verandah". Google Images and screen readers use it.'}
                  className={`w-full text-[11px] px-2 py-1.5 bg-stone-50 border-t border-stone-100 placeholder:text-stone-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-inset focus:ring-brand-300 ${filledIn ? 'italic text-stone-400' : 'text-stone-700'}`}
                />
                )
              })()}
            </SortableItem>
          )
        })}
      </div>
      </SortableArea>
    </div>
  )
}

/* ─── 7. ROOMS ───────────────────────────────────────────── */
const ROOM_IMG_DEFAULTS = [
  'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=400&q=70',
  'https://images.unsplash.com/photo-1540518614846-7eded433c457?w=400&q=70',
  'https://images.unsplash.com/photo-1586611292717-f828b167408c?w=400&q=70',
]

// No sample rooms are added: a section without rooms stays empty until real ones are added. Samples added here
// were saved by the next Publish and showed on live pages as if they were the homestay's own rooms.
function RoomsPreview({ id }: { id: string }) {
  const { getText, updateText, updateImage, previewMode } = useBuilder()
  const theme = useBlockTheme(id)

  const getIds = (): string[] => {
    try { return JSON.parse(getText(id, 'rooms-meta', '[]')) } catch { return [] }
  }
  const saveIds = (next: string[]) => updateText(id, 'rooms-meta', JSON.stringify(next))

  const ids = getIds()

  const addRoom  = () => saveIds([...ids, `rm-${Date.now()}`])
  const removeRoom = (roomId: string) => {
    saveIds(ids.filter(i => i !== roomId))
    updateImage(id, roomId, null)
    ;['-name', '-guests', '-price', '-details'].forEach(s => updateText(id, `${roomId}${s}`, null))
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-5" style={theme}>

      {/* Header */}
      <div className="space-y-3">
        <EditableText
          blockId={id} textKey="rooms-label"
          defaultValue="ROOMS & STAY"
          className="text-xs font-bold uppercase tracking-widest text-green-700 block"
          as="p"
        />
        <div>
          <EditableText
            blockId={id} textKey="rooms-title"
            defaultValue="Comfortable Rooms, Peaceful Stay"
            className="text-2xl font-bold text-stone-900 block leading-tight"
            as="h2"
          />
          <div className="w-8 h-0.5 bg-green-600 mt-2 rounded-full" />
        </div>
        <EditableText
          blockId={id} textKey="rooms-desc"
          defaultValue="Simple, clean and comfortable rooms surrounded by nature – perfect for a relaxing stay."
          multiline
          className="text-sm text-stone-500 leading-relaxed block whitespace-pre-wrap"
          as="p"
        />

        {/* Stat pills */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-full px-3 py-1.5">
            <BedDouble size={13} className="text-green-700 shrink-0" />
            <EditableText
              blockId={id} textKey="rooms-count-stat"
              defaultValue="3 Rooms"
              className="text-xs font-semibold text-stone-700"
              as="span"
            />
          </div>
          <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-full px-3 py-1.5">
            <Users size={13} className="text-green-700 shrink-0" />
            <EditableText
              blockId={id} textKey="rooms-guests-stat"
              defaultValue="Up to 8 Guests"
              className="text-xs font-semibold text-stone-700"
              as="span"
            />
          </div>
          {!previewMode && (
            <button
              onClick={addRoom}
              className="ml-auto flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-full transition-colors"
            >
              <Plus size={12} /> Add Room
            </button>
          )}
        </div>
      </div>

      {ids.length === 0 && !previewMode && (
        <p className="text-xs text-stone-400 text-center py-4 border border-dashed border-stone-200 rounded-xl">
          No rooms yet — click "+ Add Room" to start
        </p>
      )}

      {/* 3-column card grid; the cards can be dragged into another order */}
      <SortableArea ids={ids} layout="grid" onMove={(from, to) => saveIds(arrayMove(ids, from, to))}>
      <div className="grid grid-cols-3 gap-3">
        {ids.map(roomId => (
          <SortableItem
            key={roomId} id={roomId} disabled={previewMode}
            className="group/room rounded-xl border border-stone-200 bg-white p-3"
            handleClassName="-top-2 -left-2 w-5 h-5 rounded-full"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-50 flex items-center justify-center shrink-0">
                <BedDouble size={18} className="text-green-700" />
              </div>
              <div className="flex-1 min-w-0">
                <EditableText
                  blockId={id} textKey={`${roomId}-name`}
                  defaultValue="Room Name"
                  className="text-sm font-bold text-stone-900 block"
                  as="p"
                />
                <EditableText
                  blockId={id} textKey={`${roomId}-guests`}
                  defaultValue="2 Guests"
                  className="text-xs text-stone-500 block mt-0.5"
                  as="p"
                />
              </div>
            </div>
            {!previewMode && (
              <button
                onClick={e => { e.stopPropagation(); removeRoom(roomId) }}
                className="absolute top-1.5 right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover/room:opacity-100 transition-opacity text-[10px] z-10"
              >×</button>
            )}
          </SortableItem>
        ))}
      </div>
      </SortableArea>

    </div>
  )
}

/* ─── 9. REVIEWS ─────────────────────────────────────────── */
function ReviewsPreview() {
  const reviews = [
    { name: 'Priya M.', initials: 'P', rating: 5, date: 'Apr 2025', text: "Absolutely magical! The birding at dawn was unforgettable. Meena's cooking is the best I've ever had." },
    { name: 'Rahul K.', initials: 'R', rating: 5, date: 'Mar 2025', text: 'A true escape from city life. Clean rooms, warm hospitality, and stunning nature all around.' },
  ]
  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold text-stone-900">Community Reviews</h2>
        <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
          <span className="text-amber-400 text-sm">★</span>
          <span className="text-sm font-semibold text-amber-800">4.9</span>
          <span className="text-xs text-amber-600">(24 reviews)</span>
        </div>
      </div>
      <div className="space-y-5">
        {reviews.map(r => (
          <div key={r.name} className="border-b border-stone-100 pb-5 last:border-0 last:pb-0">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-stone-200 flex items-center justify-center text-xs font-bold text-stone-600 shrink-0">
                {r.initials}
              </div>
              <div>
                <p className="text-sm font-medium text-stone-900">{r.name}</p>
                <p className="text-xs text-stone-400">{r.date}</p>
              </div>
              <div className="ml-auto text-amber-400 text-xs">{'★'.repeat(r.rating)}</div>
            </div>
            <p className="text-sm text-stone-600 leading-relaxed ml-11">{r.text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ─── 9b. TAGS ───────────────────────────────────────────── */
// The real tags come from the homestay itself, so the builder shows a sample of how they look
function TagsPreview() {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-2">
        {['Among the Green', 'Farm Stays', 'Wake Up in Nature'].map(label => (
          <span key={label} className="text-xs font-medium bg-brand-50 text-brand-700 px-2.5 py-1 rounded-full">{label}</span>
        ))}
        {['Gated Parking', 'Power Backup', 'Running Hot Water / Geyser'].map(label => (
          <span key={label} className="text-xs bg-stone-100 text-stone-600 px-2.5 py-1 rounded-full">{label}</span>
        ))}
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-brand-100 bg-brand-50 px-3 py-2 text-xs text-brand-800">
        <Info size={14} className="mt-0.5 shrink-0" />
        <p>
          Sample tags. The homestay page shows this homestay&apos;s own sub-categories and facilities here, as set in
          Admin → Homestays. Without this block, they appear right below the photo gallery.
        </p>
      </div>
    </div>
  )
}

/* ─── 10. FOOD SECTION ───────────────────────────────────── */

const FOOD_ICON_MAP: Record<string, { Icon: LucideIcon; bg: string; color: string; tagBg: string; tagText: string; tagBorder: string }> = {
  fish:      { Icon: Fish,      bg: 'bg-teal-50',    color: 'text-teal-500',    tagBg: '#f0fdfa', tagText: '#0d9488', tagBorder: '#99f6e4' },
  disc2:     { Icon: Disc2,     bg: 'bg-orange-50',  color: 'text-orange-500',  tagBg: '#fff7ed', tagText: '#ea580c', tagBorder: '#fed7aa' },
  utensils:  { Icon: Utensils,  bg: 'bg-orange-50',  color: 'text-orange-500',  tagBg: '#fff7ed', tagText: '#ea580c', tagBorder: '#fed7aa' },
  sun:       { Icon: Sun,       bg: 'bg-yellow-50',  color: 'text-yellow-500',  tagBg: '#fefce8', tagText: '#a16207', tagBorder: '#fef08a' },
  heart:     { Icon: Heart,     bg: 'bg-pink-50',    color: 'text-pink-400',    tagBg: '#fdf2f8', tagText: '#db2777', tagBorder: '#fbcfe8' },
  leaf:      { Icon: Leaf,      bg: 'bg-green-50',   color: 'text-green-600',   tagBg: '#f0fdf4', tagText: '#16a34a', tagBorder: '#bbf7d0' },
  home:      { Icon: Home,      bg: 'bg-green-50',   color: 'text-green-600',   tagBg: '#f0fdf4', tagText: '#16a34a', tagBorder: '#bbf7d0' },
  sprout:    { Icon: Sprout,    bg: 'bg-emerald-50', color: 'text-emerald-600', tagBg: '#ecfdf5', tagText: '#059669', tagBorder: '#a7f3d0' },
  coffee:    { Icon: Coffee,    bg: 'bg-amber-50',   color: 'text-amber-500',   tagBg: '#fffbeb', tagText: '#d97706', tagBorder: '#fde68a' },
  wheat:     { Icon: Wheat,     bg: 'bg-yellow-50',  color: 'text-yellow-600',  tagBg: '#fefce8', tagText: '#a16207', tagBorder: '#fef08a' },
  salad:     { Icon: Salad,     bg: 'bg-green-50',   color: 'text-green-600',   tagBg: '#f0fdf4', tagText: '#16a34a', tagBorder: '#bbf7d0' },
  beef:      { Icon: Beef,      bg: 'bg-red-50',     color: 'text-red-500',     tagBg: '#fef2f2', tagText: '#dc2626', tagBorder: '#fecaca' },
  drumstick: { Icon: Drumstick, bg: 'bg-amber-50',   color: 'text-amber-600',   tagBg: '#fffbeb', tagText: '#d97706', tagBorder: '#fde68a' },
  egg:       { Icon: Egg,       bg: 'bg-yellow-50',  color: 'text-yellow-600',  tagBg: '#fefce8', tagText: '#a16207', tagBorder: '#fef08a' },
  chefhat:   { Icon: ChefHat,   bg: 'bg-green-50',   color: 'text-green-700',   tagBg: '#f0fdf4', tagText: '#15803d', tagBorder: '#bbf7d0' },
  flame:     { Icon: Flame,     bg: 'bg-orange-50',  color: 'text-orange-600',  tagBg: '#fff7ed', tagText: '#ea580c', tagBorder: '#fed7aa' },
  apple:     { Icon: Apple,     bg: 'bg-red-50',     color: 'text-red-400',     tagBg: '#fef2f2', tagText: '#f87171', tagBorder: '#fecaca' },
  soup:      { Icon: Soup,      bg: 'bg-orange-50',  color: 'text-orange-500',  tagBg: '#fff7ed', tagText: '#ea580c', tagBorder: '#fed7aa' },
  pizza:     { Icon: Pizza,     bg: 'bg-yellow-50',  color: 'text-yellow-600',  tagBg: '#fefce8', tagText: '#a16207', tagBorder: '#fef08a' },
  sandwich:  { Icon: Sandwich,  bg: 'bg-amber-50',   color: 'text-amber-600',   tagBg: '#fffbeb', tagText: '#d97706', tagBorder: '#fde68a' },
  carrot:    { Icon: Carrot,    bg: 'bg-orange-50',  color: 'text-orange-500',  tagBg: '#fff7ed', tagText: '#ea580c', tagBorder: '#fed7aa' },
  cherry:    { Icon: Cherry,    bg: 'bg-pink-50',    color: 'text-pink-500',    tagBg: '#fdf2f8', tagText: '#ec4899', tagBorder: '#fbcfe8' },
  cookie:    { Icon: Cookie,    bg: 'bg-amber-50',   color: 'text-amber-600',   tagBg: '#fffbeb', tagText: '#d97706', tagBorder: '#fde68a' },
}

function FoodItemIcon({ value }: { value: string }) {
  const mapped = FOOD_ICON_MAP[value?.toLowerCase()?.trim() ?? '']
  if (mapped) {
    const { Icon, bg, color } = mapped
    return (
      <div className={`w-16 h-16 rounded-2xl ${bg} flex items-center justify-center shrink-0`}>
        <Icon size={28} strokeWidth={1.5} className={color} />
      </div>
    )
  }
  return (
    <div className="w-16 h-16 rounded-2xl bg-orange-50 flex items-center justify-center shrink-0">
      <span className="text-3xl leading-none">{value || '🍽️'}</span>
    </div>
  )
}

function HighlightIcon({ value }: { value: string }) {
  const mapped = FOOD_ICON_MAP[value?.toLowerCase()?.trim() ?? '']
  if (mapped) {
    const { Icon } = mapped
    return <Icon strokeWidth={1.5} className="text-green-600 w-5 h-5 sm:w-8 sm:h-8" />
  }
  return <span className="text-xl sm:text-3xl leading-none">{value || '🌿'}</span>
}

function FoodIconPicker({ blockId, textKey, defaultValue, forHighlight = false }: {
  blockId: string
  textKey: string
  defaultValue: string
  forHighlight?: boolean
}) {
  const { getText, updateText, previewMode } = useBuilder()
  const [pickerPos, setPickerPos] = useState<{ top: number; left: number } | null>(null)
  const btnRef = React.useRef<HTMLButtonElement>(null)
  const value = getText(blockId, textKey, defaultValue).toLowerCase().trim()

  const openPicker = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (pickerPos) { setPickerPos(null); return }
    const rect = btnRef.current?.getBoundingClientRect()
    if (!rect) return
    const pickerW = 224
    const left = rect.left + pickerW > window.innerWidth ? window.innerWidth - pickerW - 8 : rect.left
    setPickerPos({ top: rect.top, left })
  }

  if (previewMode) {
    return forHighlight ? <HighlightIcon value={value} /> : <FoodItemIcon value={value} />
  }

  return (
    <div className="shrink-0">
      <button
        ref={btnRef}
        onClick={openPicker}
        className="relative group/iconpick block cursor-pointer"
        title="Click to change icon"
      >
        {forHighlight ? <HighlightIcon value={value} /> : <FoodItemIcon value={value} />}
        <div className="absolute inset-0 rounded-2xl bg-black/0 group-hover/iconpick:bg-black/10 transition-colors pointer-events-none" />
        <span className="absolute -bottom-1 -right-1 bg-green-600 text-white rounded-full w-4 h-4 flex items-center justify-center text-[9px] shadow pointer-events-none">✎</span>
      </button>
      {pickerPos && (
        <>
          <div className="fixed inset-0 z-[9998]" onClick={() => setPickerPos(null)} />
          <div
            className="fixed z-[9999] bg-white rounded-xl shadow-xl border border-stone-200 p-2.5 w-56"
            style={{ top: pickerPos.top, left: pickerPos.left, transform: 'translateY(-100%) translateY(-8px)' }}
          >
            <p className="text-[9px] font-bold uppercase tracking-widest text-stone-400 px-0.5 pb-2">Choose Icon</p>
            <div className="grid grid-cols-6 gap-1 max-h-44 overflow-y-auto pr-0.5">
              {Object.entries(FOOD_ICON_MAP).map(([key, meta]) => (
                <button
                  key={key}
                  onClick={() => { updateText(blockId, textKey, key); setPickerPos(null) }}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all hover:scale-110 ${meta.bg} ${value === key ? 'ring-2 ring-offset-1 ring-green-500' : ''}`}
                  title={key}
                >
                  <meta.Icon size={16} strokeWidth={1.5} className={meta.color} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

const DEFAULT_FOOD_DISHES = [
  'Malvani Fish Curry', 'Malvani Thali', 'Kombdi Vade',
  'Prawns Masala', 'Chicken Sukka', 'Vegetable Bhaji',
  'Sol Kadi', 'Konkani Dal', 'Tandalachi Bhakri',
  'Sweet Sheera', 'Fresh Seasonal Fruits',
]

const DEFAULT_FOOD_HIGHLIGHTS = [
  { icon: 'leaf',   label: 'Homemade',    sublabel: 'Cooked with love'      },
  { icon: 'sprout', label: 'Local',       sublabel: 'Sourced locally'       },
  { icon: 'fish',   label: 'Seafood',     sublabel: 'Daily market catch'    },
  { icon: 'wheat',  label: 'Vegetarian',  sublabel: 'On request'  },
]

function FoodPreview({ id }: { id: string }) {
  const { getText, updateText, previewMode } = useBuilder()
  const theme = useBlockTheme(id)

  const getIds = (): string[] => {
    try { return JSON.parse(getText(id, 'food-meta', '[]')) } catch { return [] }
  }
  const getHighlightIds = (): string[] => {
    try { return JSON.parse(getText(id, 'food-highlights-meta', '[]')) } catch { return [] }
  }

  const saveIds          = (next: string[]) => updateText(id, 'food-meta',            JSON.stringify(next))
  const saveHighlightIds = (next: string[]) => updateText(id, 'food-highlights-meta', JSON.stringify(next))

  useEffect(() => {
    if (!getText(id, 'food-label', ''))         updateText(id, 'food-label',        '🍴 FOOD & DINING')
    if (!getText(id, 'food-title', ''))         updateText(id, 'food-title',        'Home-Cooked Meals')
    if (!getText(id, 'food-desc',  ''))         updateText(id, 'food-desc',         'Fresh, home-cooked meals prepared with local ingredients and traditional family recipes.')
    if (!getText(id, 'food-dishes-label', '')) updateText(id, 'food-dishes-label', 'Popular Dishes')

    if (!getText(id, 'food-meta', '')) {
      const ids = DEFAULT_FOOD_DISHES.map((_, i) => `fd-${Date.now() + i}`)
      saveIds(ids)
      ids.forEach((fid, i) => updateText(id, `${fid}-name`, DEFAULT_FOOD_DISHES[i]))
    }
    if (!getText(id, 'food-highlights-meta', '')) {
      const hids = DEFAULT_FOOD_HIGHLIGHTS.map((_, i) => `fh-${Date.now() + 100 + i}`)
      saveHighlightIds(hids)
      hids.forEach((hid, i) => {
        updateText(id, `${hid}-icon`,     DEFAULT_FOOD_HIGHLIGHTS[i].icon)
        updateText(id, `${hid}-label`,    DEFAULT_FOOD_HIGHLIGHTS[i].label)
        updateText(id, `${hid}-sublabel`, DEFAULT_FOOD_HIGHLIGHTS[i].sublabel)
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const ids  = getIds()
  const hids = getHighlightIds()

  const addDish    = () => saveIds([...ids, `fd-${Date.now()}`])
  const removeDish = (fid: string) => {
    saveIds(ids.filter(i => i !== fid))
    updateText(id, `${fid}-name`, null)
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden" style={theme}>

      {/* 2-column body */}
      <div className="flex flex-col sm:flex-row">
        {/* Left: header info */}
        <div className="sm:w-2/5 p-6 space-y-3 border-b sm:border-b-0 sm:border-r border-stone-100">
          <EditableText
            blockId={id} textKey="food-label"
            defaultValue="🍴 FOOD & DINING"
            className="text-xs font-bold uppercase tracking-widest text-green-700 block"
            as="p"
          />
          <EditableText
            blockId={id} textKey="food-title"
            defaultValue="Home-Cooked Meals"
            className="text-2xl font-bold text-stone-900 block leading-tight"
            as="h2"
          />
          <EditableText
            blockId={id} textKey="food-desc"
            defaultValue="Fresh, home-cooked meals prepared with local ingredients and traditional family recipes."
            multiline
            className="text-sm text-stone-500 leading-relaxed block whitespace-pre-wrap"
            as="p"
          />
        </div>

        {/* Right: dish list */}
        <div className="sm:w-3/5 p-6">
          <div className="flex items-center justify-between mb-4">
            <EditableText
              blockId={id} textKey="food-dishes-label"
              defaultValue="Popular Dishes"
              className="text-base font-bold text-stone-900 block"
              as="h3"
            />
            {!previewMode && (
              <button
                onClick={addDish}
                className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-full transition-colors"
              >
                <Plus size={12} /> Add
              </button>
            )}
          </div>

          {ids.length === 0 && !previewMode && (
            <p className="text-xs text-stone-400 text-center py-4 border border-dashed border-stone-200 rounded-xl">
              No dishes yet — click "+ Add" to start
            </p>
          )}

          {/* The dishes can be dragged into another order */}
          <SortableArea ids={ids} layout="grid" onMove={(from, to) => saveIds(arrayMove(ids, from, to))}>
          <div className="grid grid-cols-3 gap-x-3 gap-y-1">
            {ids.map(fid => (
              <SortableItem
                key={fid} id={fid} disabled={previewMode} level="line"
                className="group/dish flex items-start gap-1.5 py-1"
                handleClassName="-left-3.5 top-1.5 w-3.5 h-4"
              >
                <span className="text-green-600 text-sm leading-snug shrink-0">•</span>
                <EditableText
                  blockId={id} textKey={`${fid}-name`}
                  defaultValue="Dish Name"
                  className="text-sm text-stone-700 block leading-snug"
                  as="p"
                />
                {!previewMode && (
                  <button
                    onClick={e => { e.stopPropagation(); removeDish(fid) }}
                    className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover/dish:opacity-100 transition-opacity text-[9px] z-10"
                  >×</button>
                )}
              </SortableItem>
            ))}
          </div>
          </SortableArea>
        </div>
      </div>

      {/* Highlights strip; the highlights can be dragged into another order */}
      {hids.length > 0 && (
        <SortableArea ids={hids} layout="grid" onMove={(from, to) => saveHighlightIds(arrayMove(hids, from, to))}>
        <div className="border-t border-stone-100 bg-stone-50 grid grid-cols-4 divide-x divide-stone-100">
          {hids.map(hid => (
            <SortableItem
              key={hid} id={hid} disabled={previewMode}
              className="flex flex-col items-center gap-0.5 py-4 px-2 text-center"
              handleClassName="top-1 left-1 w-5 h-5"
            >
              <FoodIconPicker blockId={id} textKey={`${hid}-icon`} defaultValue="leaf" forHighlight />
              <EditableText
                blockId={id} textKey={`${hid}-label`}
                defaultValue="Label"
                className="hidden sm:block text-sm font-bold text-green-700 mt-1"
                as="p"
              />
              <EditableText
                blockId={id} textKey={`${hid}-sublabel`}
                defaultValue="Sublabel"
                className="hidden sm:block text-xs text-stone-400"
                as="p"
              />
            </SortableItem>
          ))}
        </div>
        </SortableArea>
      )}
    </div>
  )
}

/* ─── WhatsApp SVG icon ──────────────────────────────────── */
function WAIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  )
}

/* ─── 11. WHATSAPP CTA ───────────────────────────────────── */
function WhatsappPreview() {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 p-5 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck size={15} className="text-green-600" />
          <span className="text-sm font-semibold text-green-800">Verified Host</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-stone-500">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse shrink-0" />
          Usually responds within 2 hrs
        </div>
      </div>
      <div className="flex items-center gap-3 w-full bg-green-500 text-white font-semibold py-3 px-5 rounded-xl shadow-md shadow-green-200/60">
        <WAIcon size={20} />
        <span className="flex-1 text-sm">Chat with Host on WhatsApp</span>
      </div>
      <p className="text-[10px] text-stone-400 text-center">
        Opens WhatsApp with a pre-filled message · Number never shown publicly
      </p>
    </div>
  )
}

/* ─── 13. GOOGLE RATING ─────────────────────────────────── */
function GoogleLabelIcon() {
  return <span className="text-xs font-bold text-stone-500 tracking-wide">Google</span>
}

function GoogleRatingPreview({ id }: { id: string }) {
  const { getText, updateText, previewMode } = useBuilder()
  const theme = useBlockTheme(id)

  const rating      = getText(id, 'gr-rating', '')
  const reviewCount = getText(id, 'gr-review-count', '')
  const mapsUrl     = getText(id, 'gr-maps-url', '')

  const ratingNum = parseFloat(rating) || 0

  const inputCls = "w-full border border-stone-200 rounded-lg px-3 py-2 text-sm text-stone-800 placeholder-stone-400 focus:outline-none focus:border-brand-400 bg-stone-50"
  const labelCls = "block text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1"

  if (previewMode) {
    return (
      <div className="rounded-2xl border border-stone-200 bg-white p-5 flex items-center gap-4" style={theme}>
        <div className="w-12 h-10 rounded-xl bg-stone-50 border border-stone-100 flex items-center justify-center shrink-0"><GoogleLabelIcon /></div>
        <div>
          <p className="text-[10px] font-semibold text-stone-400 uppercase tracking-widest mb-1">Google Reviews</p>
          <div className="flex items-center gap-1.5">
            <span className="text-amber-400 text-base">{'★'.repeat(Math.round(ratingNum))}{'☆'.repeat(5 - Math.round(ratingNum))}</span>
            <span className="font-black text-stone-900">{ratingNum ? ratingNum.toFixed(1) : '–'}</span>
          </div>
          {reviewCount && <p className="text-xs text-stone-400 mt-0.5">{reviewCount} reviews</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden" style={theme}>
      <div className="bg-stone-50 border-b border-stone-200 px-4 py-2.5 flex items-center gap-2">
        <span className="text-base">⭐</span>
        <span className="text-[9px] font-bold uppercase tracking-widest text-stone-500">Google Rating Block</span>
      </div>
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Rating (e.g. 4.8)</label>
            <input
              type="number" step="0.1" min="1" max="5"
              className={inputCls}
              placeholder="4.8"
              value={rating}
              onChange={e => updateText(id, 'gr-rating', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Review Count</label>
            <input
              type="number" min="0"
              className={inputCls}
              placeholder="24"
              value={reviewCount}
              onChange={e => updateText(id, 'gr-review-count', e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Google Maps / Business URL (optional)</label>
          <input
            type="url"
            className={inputCls}
            placeholder="https://maps.google.com/..."
            value={mapsUrl}
            onChange={e => updateText(id, 'gr-maps-url', e.target.value)}
          />
          <p className="text-[10px] text-stone-400 mt-1">Clicking the block will open this link for visitors.</p>
        </div>

        {/* Live preview */}
        {ratingNum > 0 && (
          <div className="rounded-xl border border-stone-100 bg-stone-50 p-3 flex items-center gap-3">
            <div className="w-12 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center shrink-0"><GoogleLabelIcon /></div>
            <div>
              <span className="text-amber-400 text-sm">{'★'.repeat(Math.round(ratingNum))}{'☆'.repeat(5 - Math.round(ratingNum))}</span>
              <span className="text-sm font-black text-stone-900 ml-1.5">{ratingNum.toFixed(1)}</span>
              {reviewCount && <p className="text-[10px] text-stone-400">{reviewCount} reviews</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── 12. MAP ────────────────────────────────────────────── */
function MapPreview({ id }: { id: string }) {
  const { getText, previewMode } = useBuilder()
  const theme = useBlockTheme(id)

  const location   = getText(id, 'map-location',    'Village, District')
  const region     = getText(id, 'map-region',      'State, India')
  const nearestTown = getText(id, 'map-nearest-town', 'Nearest town info')

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4" style={theme}>
      <div className="flex items-center gap-2">
        <MapPin size={18} className="text-brand-600" />
        <h2 className="text-base font-semibold text-stone-900">Location</h2>
      </div>

      {/* Map placeholder */}
      <div className="relative rounded-xl overflow-hidden bg-gradient-to-br from-green-100 via-green-50 to-stone-100 border border-stone-200" style={{ height: 140 }}>
        <div className="absolute inset-0 flex items-center justify-center flex-col gap-1.5">
          <span className="text-3xl">📍</span>
          <EditableText
            blockId={id} textKey="map-location"
            defaultValue="Village, District"
            className="text-sm font-semibold text-stone-700 text-center"
            as="p"
          />
          <EditableText
            blockId={id} textKey="map-region"
            defaultValue="State, India"
            className="text-xs text-stone-400 text-center"
            as="p"
          />
        </div>
        <svg className="absolute inset-0 w-full h-full opacity-15" viewBox="0 0 100 100" preserveAspectRatio="none">
          {[20,40,60,80].map(v => (
            <g key={v}>
              <line x1={v} y1="0" x2={v} y2="100" stroke="#16a34a" strokeWidth="0.5"/>
              <line x1="0" y1={v} x2="100" y2={v} stroke="#16a34a" strokeWidth="0.5"/>
            </g>
          ))}
        </svg>
      </div>

      {/* Nearest town */}
      <div className="flex items-center gap-2 text-sm text-stone-500">
        <Globe2 size={14} className="text-stone-400 shrink-0" />
        <EditableText
          blockId={id} textKey="map-nearest-town"
          defaultValue="Nearest town info"
          className="text-sm text-stone-500"
          as="span"
        />
      </div>

      {!previewMode && (
        <p className="text-[10px] text-stone-300 italic">
          Exact coordinates are set via the Publish → Pick on Map flow
        </p>
      )}
    </div>
  )
}

/* ─── Layout system (matrix rows × cols, available in every block) ── */

function StylePill({ blockId, textKey }: { blockId: string; textKey: string }) {
  const { setSelectedElement, previewMode } = useBuilder()
  if (previewMode) return null
  return (
    <button
      onClick={e => { e.stopPropagation(); setSelectedElement({ type: 'text', blockId, textKey }) }}
      className="flex items-center gap-1 text-[10px] font-semibold text-stone-400 hover:text-brand-600 bg-stone-100 hover:bg-brand-50 border border-stone-200 hover:border-brand-300 px-2 py-0.5 rounded-full transition-colors w-fit"
    >
      <Type size={9} /> Text style
    </button>
  )
}

function TextCell({ blockId, cellId }: { blockId: string; cellId: string }) {
  return (
    <div className="space-y-1">
      <StylePill blockId={blockId} textKey={cellId} />
      <EditableText
        blockId={blockId} textKey={cellId}
        defaultValue="Click to write…"
        multiline
        className="text-sm text-stone-600 leading-relaxed w-full min-h-[2rem] whitespace-pre-wrap"
        as="p"
      />
    </div>
  )
}

function ImageCell({ blockId, cellId }: { blockId: string; cellId: string }) {
  return (
    <div className="relative w-full overflow-hidden rounded-lg" style={{ minHeight: 80 }}>
      <EditableImage
        blockId={blockId} imageKey={cellId}
        defaultUrl="https://images.unsplash.com/photo-1470770841072-f978cf4d019e?w=300&q=60"
        wrapperClassName="w-full"
        className="w-full h-full object-cover rounded-lg"
      />
    </div>
  )
}

function ListCell({ blockId, cellId }: { blockId: string; cellId: string }) {
  const { getText, updateText, previewMode } = useBuilder()

  const getItems = (): string[] => {
    try { return JSON.parse(getText(blockId, `${cellId}-items`, '[]')) } catch { return [] }
  }
  const items = getItems()
  const saveItems = (next: string[]) => updateText(blockId, `${cellId}-items`, JSON.stringify(next))

  return (
    <EditableList
      items={items}
      previewMode={previewMode}
      icon={<span className="w-1.5 h-1.5 bg-stone-400 rounded-full mt-1.5 shrink-0 block" />}
      blockId={blockId}
      listKey={cellId}
      onAdd={val => saveItems([...items, val])}
      onRemove={i => saveItems(items.filter((_, idx) => idx !== i))}
      onEdit={(i, val) => { const next = [...items]; next[i] = val; saveItems(next) }}
      onMove={(from, to) => saveItems(arrayMove(items, from, to))}
    />
  )
}

function EmptyCell({ blockId, rowId, cellId }: { blockId: string; rowId: string; cellId: string }) {
  const { setCellType } = useBuilder()
  const opts: { type: CellType; Icon: React.ElementType; label: string }[] = [
    { type: 'text',  Icon: Type,      label: 'Text'  },
    { type: 'image', Icon: ImageIcon, label: 'Image' },
    { type: 'list',  Icon: List,      label: 'List'  },
  ]
  return (
    <div className="flex items-center justify-center gap-1.5 border-2 border-dashed border-stone-200 rounded-lg p-3 min-h-[56px]">
      {opts.map(({ type, Icon, label }) => (
        <button
          key={type}
          onClick={e => { e.stopPropagation(); setCellType(blockId, rowId, cellId, type) }}
          className="flex items-center gap-1 text-[10px] text-stone-400 hover:text-brand-600 px-2 py-1 rounded border border-stone-200 hover:border-brand-300 transition-colors bg-white"
        >
          <Icon size={10} /> {label}
        </button>
      ))}
    </div>
  )
}

const COL_GRID: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' }
const NEXT_COLS: Record<number, 1 | 2 | 3> = { 1: 2, 2: 3, 3: 1 }

function LayoutSection({ blockId }: { blockId: string }) {
  const { getText, updateText, previewMode, removeLayoutRow, setRowCols, clearCell } = useBuilder()

  const rows: LayoutRow[] = (() => {
    try { return JSON.parse(getText(blockId, 'layout-rows', '[]')) } catch { return [] }
  })()

  // Also render legacy sub-texts for backward compat
  const subTextIds: string[] = (() => {
    try { return JSON.parse(getText(blockId, 'sub-texts', '[]')) } catch { return [] }
  })()

  if (rows.length === 0 && subTextIds.length === 0) return null

  return (
    <div className="space-y-2 mt-3">
      {/* Legacy sub-texts */}
      {subTextIds.map(id => (
        <div key={id} className="px-1">
          <EditableText
            blockId={blockId} textKey={id}
            defaultValue="Click to write…"
            multiline
            className="text-sm text-stone-600 leading-relaxed w-full whitespace-pre-wrap"
            as="p"
          />
        </div>
      ))}

      {/* Layout rows (the Text, Image and List elements added to the block); they can be dragged into another order */}
      <SortableArea
        ids={rows.map(r => r.id)} layout="list"
        onMove={(from, to) => updateText(blockId, 'layout-rows', JSON.stringify(arrayMove(rows, from, to)))}
      >
      {rows.map((row: LayoutRow) => (
        <SortableItem
          key={row.id} id={row.id} disabled={previewMode}
          className="group/lrow"
          handleClassName="-top-2.5 left-0 w-5 h-5"
        >
          {/* Row controls */}
          {!previewMode && (
            <div className="absolute -top-2.5 right-0 flex items-center gap-1 z-20 opacity-0 group-hover/lrow:opacity-100 transition-opacity">
              <button
                onClick={e => { e.stopPropagation(); setRowCols(blockId, row.id, NEXT_COLS[row.cols]) }}
                className="flex items-center gap-0.5 bg-white border border-stone-200 rounded-md px-1.5 py-0.5 text-[9px] font-bold text-stone-500 hover:border-brand-400 hover:text-brand-600 shadow-sm transition-colors"
              >
                <LayoutGrid size={9} /> {row.cols}col
              </button>
              <button
                onClick={e => { e.stopPropagation(); removeLayoutRow(blockId, row.id) }}
                className="w-4 h-4 bg-rose-500 text-white rounded-full flex items-center justify-center text-[9px]"
              >×</button>
            </div>
          )}

          {/* Cells */}
          <div className={`grid ${COL_GRID[row.cols] ?? 'grid-cols-1'} gap-2`}>
            {row.cells.map((cell: LayoutCell) => (
              <div key={cell.id} className="relative group/cell min-w-0">
                {cell.type === 'text'  && <TextCell  blockId={blockId} cellId={cell.id} />}
                {cell.type === 'image' && <ImageCell blockId={blockId} cellId={cell.id} />}
                {cell.type === 'list'  && <ListCell  blockId={blockId} cellId={cell.id} />}
                {cell.type === 'empty' && !previewMode && (
                  <EmptyCell blockId={blockId} rowId={row.id} cellId={cell.id} />
                )}
                {!previewMode && cell.type !== 'empty' && (
                  <button
                    onClick={e => { e.stopPropagation(); clearCell(blockId, row.id, cell.id) }}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-stone-400 text-white rounded-full items-center justify-center text-[9px] hidden group-hover/cell:flex z-10"
                  >×</button>
                )}
              </div>
            ))}
          </div>
        </SortableItem>
      ))}
      </SortableArea>
    </div>
  )
}

/* ─── Main Switch ────────────────────────────────────────── */
function BlockContent({ block }: { block: CanvasBlock }) {
  const id = block.id
  switch (block.type) {
    case 'hero':         return <HeroPreview id={id} />
    case 'contact':      return <ContactPreview id={id} />
    case 'host-story':   return <HostStoryPreview id={id} />
    case 'activity-log': return <ActivityLogBlock blockId={id} />
    case 'rules-block':  return <RulesBlockPreview id={id} />
    case 'how-to-reach': return <HowToReachPreview id={id} />
    case 'video':        return <VideoPreview id={id} />
    case 'gallery':      return <GalleryPreview id={id} />
    case 'rooms':        return <RoomsPreview id={id} />
    case 'reviews':      return <ReviewsPreview />
    case 'tags':         return <TagsPreview />
    case 'food':         return <FoodPreview id={id} />
    case 'whatsapp':     return <WhatsappPreview />
    case 'map':           return <MapPreview id={id} />
    case 'google-rating': return <GoogleRatingPreview id={id} />
    default:              return null
  }
}

export default function BlockPreview({ block }: { block: CanvasBlock }) {
  return (
    <div className="transition-all duration-200">
      <BlockContent block={block} />
      {/* hero & host-story render LayoutSection internally inside their rounded border */}
      {block.type !== 'hero' && block.type !== 'host-story' && <LayoutSection blockId={block.id} />}
    </div>
  )
}
