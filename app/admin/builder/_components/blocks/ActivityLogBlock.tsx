'use client'

import { useState, useRef, useEffect } from 'react'
import { Plus, X, Check, Upload, Loader2, Pencil } from 'lucide-react'
import { useBuilder } from '../BuilderContext'
import { ALL_ACTIVITIES } from '@/lib/activities'
import { createClient } from '@/lib/supabase/client'
import { createCustomActivity, updateCustomActivity } from '@/lib/actions/customActivities'
import { SortableArea, SortableItem, arrayMove } from './Sortable'

export interface ActivityItem {
  id: string
  label: string
  emoji: string
  desc: string
  iconUrl?: string
  isCustom?: boolean
}

type ActivityFields = Pick<ActivityItem, 'label' | 'emoji' | 'desc' | 'iconUrl'>

// A row of the custom_activities table
interface CustomActivityRow { id: string; label: string; emoji: string | null; description: string | null; icon_url: string | null }

const fromRow = (d: CustomActivityRow): ActivityItem => ({
  id:       d.id,
  label:    d.label,
  emoji:    d.emoji ?? '🎯',
  desc:     d.description ?? '',
  iconUrl:  d.icon_url ?? undefined,
  isCustom: true,
})

const DEFAULT_IDS = ['birding', 'farm', 'monsoon']

// The emoji to pick from, in groups. Each emoji is in one group only.
const EMOJI_GROUPS: { name: string; emoji: string[] }[] = [
  { name: 'Art & crafts',        emoji: ['🎨','🖌️','🖍️','🖼️','🏺','🧵','🧶','🧺','✂️','🪔','🕯️','📿','🥻','🪁'] },
  { name: 'Music & dance',       emoji: ['🎵','🎶','🎼','🥁','🎷','🎺','🎸','🪕','🎻','🎹','🎤','🔔','💃','🕺'] },
  { name: 'Culture & festivals', emoji: ['🎭','🎊','🎉','🎆','🎇','🏮','🛕','🕌','⛪','🕉️','🙏','🎪','🏛️','📜','📖'] },
  { name: 'Food & farm',         emoji: ['🍛','🍚','🍲','🥘','🍳','🥥','🥭','🍌','🍍','🍉','🌶️','🧄','🥜','🍯','🥛','☕','🍵','🌾','🌽','🥕','🍆','🥔','🚜','🐄','🐃','🐐','🐓'] },
  { name: 'Nature',              emoji: ['🌿','🌱','🌲','🌳','🌴','🍃','🍂','🍁','🌵','🍄','🌺','🌸','🌻','🌼','🌷','🏞️','🏔️','⛰️','🗻','🌋','🏕️','⛺','🏖️','🏝️','🌊','💧','🌅','🌄'] },
  { name: 'Animals & birds',     emoji: ['🦜','🦚','🦅','🦉','🐦','🦢','🦩','🕊️','🦆','🐝','🦋','🐞','🦎','🐍','🐢','🐸','🐊','🐘','🐅','🐆','🦁','🐒','🦌','🐗','🐿️','🦇','🐠','🐟','🐬','🦀','🐚'] },
  { name: 'Water & adventure',   emoji: ['🛶','🚣','🏊','🤿','🏄','⛵','🚤','🎣','🥾','🧗','🚴','🚵','🏃','🏇','🏹','🎯','🪂','🧭','🔦','🗺️','🛺','🚙','🏍️','🚂'] },
  { name: 'Wellness',            emoji: ['🧘','💆','🛀','♨️','🛏️','💤'] },
  { name: 'Sky & weather',       emoji: ['☀️','🌤️','⛅','🌧️','⛈️','🌈','❄️','🌙','🌕','🌟','⭐','✨','🌠','🌌','🔭','🔥'] },
  { name: 'Games & more',        emoji: ['🏏','⚽','🏐','🏸','🏓','🎲','♟️','🎳','🤸','📷','📸','🎥','📚','🏡'] },
]

// Drawn icons for crafts that have no emoji (files in public/activity-icons)
const DRAWN_ICONS: { name: string; url: string }[] = [
  { name: 'String puppet',    url: '/activity-icons/string-puppet.svg' },
  { name: 'Warli painting',   url: '/activity-icons/warli-painting.svg' },
  { name: 'Handloom weaving', url: '/activity-icons/handloom-weaving.svg' },
  { name: 'Shadow puppets',   url: '/activity-icons/shadow-puppets.svg' },
  { name: 'Block printing',   url: '/activity-icons/block-printing.svg' },
]

const NEW_ACTIVITY: ActivityFields = { label: '', emoji: '🎯', desc: '' }

function defaultSelected(): ActivityItem[] {
  return DEFAULT_IDS.map(id => {
    const a = ALL_ACTIVITIES.find(x => x.id === id)!
    return { id, label: a.label, emoji: a.emoji, desc: a.desc }
  })
}

function parseSelected(raw: string): ActivityItem[] {
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) return parsed.length === 0 ? [] : defaultSelected()
    if (typeof parsed[0] === 'string') {
      // Migrate old format (array of IDs) to full objects
      return parsed.map((id: string) => {
        const a = ALL_ACTIVITIES.find(x => x.id === id)
        return a ? { id, label: a.label, emoji: a.emoji, desc: a.desc } : { id, label: id, emoji: '🎯', desc: '' }
      })
    }
    return parsed as ActivityItem[]
  } catch {
    return defaultSelected()
  }
}

// The small form for an activity's emoji or icon, name and short description. It creates a custom activity,
// edits one in the "Add Activity" list, or edits a card on this homestay.
function ActivityForm({ title, initial, saveLabel, note, onSave, onCancel }: {
  title:     string
  initial:   ActivityFields
  saveLabel: string
  note?:     string
  onSave:    (fields: ActivityFields) => Promise<string | null>   // an error to show, or null once saved
  onCancel:  () => void
}) {
  const [label, setLabel]     = useState(initial.label)
  const [desc, setDesc]       = useState(initial.desc)
  const [emoji, setEmoji]     = useState(initial.emoji)
  const [iconUrl, setIconUrl] = useState(initial.iconUrl ?? '')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving]       = useState(false)
  const [formErr, setFormErr]     = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const handleIconUpload = async (file: File) => {
    setUploading(true); setFormErr('')
    try {
      const supabase = createClient()
      const ext  = file.name.split('.').pop()
      const path = `activity-icons/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error } = await supabase.storage.from('homestay-images').upload(path, file, { upsert: false })
      if (error) { setFormErr(error.message); return }
      const { data: { publicUrl } } = supabase.storage.from('homestay-images').getPublicUrl(path)
      setIconUrl(publicUrl)
    } catch (e) {
      setFormErr(e instanceof Error ? e.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const save = async () => {
    if (!label.trim()) return
    setSaving(true); setFormErr('')
    try {
      const err = await onSave({ label: label.trim(), emoji, desc: desc.trim(), iconUrl: iconUrl || undefined })
      if (err) setFormErr(err)
    } catch (e) {
      setFormErr(e instanceof Error ? e.message : 'Saving failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-2" onClick={e => e.stopPropagation()}>
      <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">{title}</p>

      <div className="flex gap-2">
        {/* Shows the icon when there is one, else the emoji */}
        <button
          type="button"
          onClick={() => setShowEmojiPicker(v => !v)}
          title="Choose an emoji or icon"
          aria-expanded={showEmojiPicker}
          className={`shrink-0 w-12 h-[30px] flex items-center justify-center border rounded-lg text-sm transition-colors bg-stone-50 ${
            showEmojiPicker ? 'border-brand-400' : 'border-stone-200 hover:border-brand-400'
          }`}
        >
          {iconUrl
            ? <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={iconUrl} alt="" className="w-5 h-5 rounded object-cover" /></>
            : emoji}
        </button>
        <input
          value={label}
          onChange={e => setLabel(e.target.value)}
          className="flex-1 min-w-0 border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:border-brand-400"
          placeholder="Activity name *"
        />
      </div>

      {/* Opens inside the form (not floating), so the "Add Activity" panel can't cut it off */}
      {showEmojiPicker && (
        <div className="max-h-56 overflow-y-auto bg-white border border-stone-200 rounded-xl p-2 space-y-2">
          <div>
            <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-1">Drawn icons</p>
            <div className="flex flex-wrap gap-1">
              {DRAWN_ICONS.map(d => (
                <button
                  key={d.url}
                  type="button"
                  onClick={() => { setIconUrl(d.url); setShowEmojiPicker(false) }}
                  title={d.name}
                  className={`w-9 h-9 flex items-center justify-center rounded-lg hover:bg-brand-50 transition-colors ${iconUrl === d.url ? 'bg-brand-100 ring-1 ring-brand-400' : ''}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.url} alt={d.name} className="w-7 h-7 rounded-md object-cover" />
                </button>
              ))}
            </div>
          </div>
          {EMOJI_GROUPS.map(g => (
            <div key={g.name}>
              <p className="text-[9px] font-bold text-stone-400 uppercase tracking-widest mb-1">{g.name}</p>
              <div className="flex flex-wrap gap-0.5">
                {g.emoji.map(e => (
                  <button
                    key={e}
                    type="button"
                    // Picking an emoji takes away any icon, so the emoji is what shows
                    onClick={() => { setEmoji(e); setIconUrl(''); setShowEmojiPicker(false) }}
                    className={`w-7 h-7 flex items-center justify-center rounded text-lg hover:bg-brand-50 transition-colors ${!iconUrl && emoji === e ? 'bg-brand-100' : ''}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <input
        value={desc}
        onChange={e => setDesc(e.target.value)}
        className="w-full border border-stone-200 rounded-lg px-2.5 py-1.5 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:border-brand-400"
        placeholder="Short description"
      />

      {/* An icon, when there is one, shows instead of the emoji */}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleIconUpload(f); e.target.value = '' }} />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className={`flex-1 min-w-0 flex items-center justify-center gap-1.5 border border-dashed rounded-lg py-2 text-[11px] transition-all ${
            iconUrl ? 'border-brand-400 text-brand-600 bg-brand-50' : 'border-stone-300 text-stone-500 hover:border-brand-400 hover:text-brand-600'
          }`}
        >
          {uploading
            ? <><Loader2 size={11} className="animate-spin" /> Uploading…</>
            : iconUrl
              ? <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={iconUrl} alt="" className="w-4 h-4 rounded object-cover" /> Change icon</>
              : <><Upload size={11} /> Upload Icon (optional)</>
          }
        </button>
        {iconUrl && !uploading && (
          <button
            type="button"
            onClick={() => setIconUrl('')}
            title="Show the emoji instead"
            className="shrink-0 px-2.5 text-[11px] font-semibold text-stone-500 hover:text-red-500 border border-stone-200 rounded-lg transition-colors"
          >
            Remove icon
          </button>
        )}
      </div>

      {note && <p className="text-[10px] text-stone-400 leading-snug">{note}</p>}
      {formErr && <p className="text-[10px] text-red-500">{formErr}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 text-[11px] font-semibold text-stone-500 hover:text-stone-700 py-1.5 border border-stone-200 rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!label.trim() || saving || uploading}
          className="flex-1 text-[11px] font-semibold bg-brand-600 text-white py-1.5 rounded-lg disabled:opacity-50 hover:bg-brand-700 transition-colors flex items-center justify-center gap-1"
        >
          {saving ? <><Loader2 size={10} className="animate-spin" /> Saving…</> : saveLabel}
        </button>
      </div>
    </div>
  )
}

interface Props { blockId: string }

export default function ActivityLogBlock({ blockId }: Props) {
  const { getText, updateText, previewMode } = useBuilder()
  const [showPicker, setShowPicker]       = useState(false)
  const [customList, setCustomList]       = useState<ActivityItem[]>([])
  const [showCreate, setShowCreate]       = useState(false)
  const [editingListId, setEditingListId] = useState<string | null>(null)   // a custom activity being edited in the list
  const [editingCard, setEditingCard]     = useState<string | null>(null)   // a card on this homestay being edited
  const pickerRef = useRef<HTMLDivElement>(null)

  const selected    = parseSelected(getText(blockId, 'activities', JSON.stringify(DEFAULT_IDS)))
  const selectedIds = selected.map(a => a.id)
  // For dragging: one different id per card, even if an activity was saved twice
  const dragIds     = selectedIds.map((aid, i) => selectedIds.indexOf(aid) === i ? aid : `${aid}~${i}`)
  // Found by its id, so the form stays with its card if the list changes meanwhile (and closes if the card goes)
  const editingIndex = editingCard ? dragIds.indexOf(editingCard) : -1
  const isEditingCard = editingIndex >= 0 && !previewMode

  const saveSelected = (next: ActivityItem[]) => updateText(blockId, 'activities', JSON.stringify(next))

  // Load custom activities from Supabase
  useEffect(() => {
    createClient()
      .from('custom_activities')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (data) setCustomList(data.map(fromRow))
      })
  }, [])

  const allActivities: ActivityItem[] = [
    ...ALL_ACTIVITIES.map(a => ({ ...a, isCustom: false as const })),
    ...customList,
  ]
  const editingActivity = customList.find(a => a.id === editingListId)

  const toggle = (activity: ActivityItem) => {
    const next = selectedIds.includes(activity.id)
      ? selected.filter(x => x.id !== activity.id)
      : [...selected, { id: activity.id, label: activity.label, emoji: activity.emoji, desc: activity.desc, iconUrl: activity.iconUrl, isCustom: activity.isCustom }]
    saveSelected(next)
  }

  const handleCreate = async (f: ActivityFields) => {
    const result = await createCustomActivity({ label: f.label, description: f.desc || null, emoji: f.emoji, icon_url: f.iconUrl ?? null })
    if (!result.success) return result.error
    const item = fromRow(result.data)
    setCustomList(prev => [item, ...prev])
    saveSelected([...selected, item])
    setShowCreate(false)
    return null
  }

  // Saved to the list straight away. This homestay's card for it changes too (live on Publish);
  // other homestays keep the cards they have.
  const handleListEdit = async (id: string, f: ActivityFields) => {
    const result = await updateCustomActivity(id, { label: f.label, description: f.desc || null, emoji: f.emoji, icon_url: f.iconUrl ?? null })
    if (!result.success) return result.error
    const item = fromRow(result.data)
    setCustomList(prev => prev.map(a => a.id === id ? item : a))
    if (selectedIds.includes(id)) {
      saveSelected(selected.map(a => a.id === id ? { ...a, label: item.label, emoji: item.emoji, desc: item.desc, iconUrl: item.iconUrl } : a))
    }
    setEditingListId(null)
    return null
  }

  // Only this homestay's card changes; the "Add Activity" list stays as it is
  const handleCardEdit = async (f: ActivityFields) => {
    saveSelected(selected.map((a, i) => i === editingIndex ? { ...a, label: f.label, emoji: f.emoji, desc: f.desc, iconUrl: f.iconUrl } : a))
    setEditingCard(null)
    return null
  }

  // Close picker on outside click
  useEffect(() => {
    if (!showPicker) return
    const handler = (e: MouseEvent) => { if (!pickerRef.current?.contains(e.target as Node)) setShowPicker(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showPicker])

  return (
    <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50/60 to-white p-5 space-y-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">🧭</span>
          <h2 className="font-semibold text-stone-900 text-sm">Activity Log</h2>
        </div>

        {!previewMode && (
          <div className="relative" ref={pickerRef}>
            <button
              onClick={e => { e.stopPropagation(); setShowPicker(v => !v) }}
              className={`flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full transition-all ${
                showPicker ? 'bg-brand-600 text-white shadow-md' : 'bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 hover:border-brand-400 shadow-sm'
              }`}
            >
              <Plus size={11} strokeWidth={2.5} /> Add Activity
            </button>

            {showPicker && (
              <div
                className="absolute right-0 top-9 z-50 w-80 bg-white border border-stone-200 rounded-2xl shadow-2xl overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                <div className="px-3 pt-3 pb-2 border-b border-stone-100">
                  <p className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Select Activities</p>
                </div>

                {/* Activity list */}
                <div className="max-h-60 overflow-y-auto p-2 space-y-0.5">
                  {allActivities.map(a => {
                    const active = selectedIds.includes(a.id)
                    return (
                      <div
                        key={a.id}
                        className={`flex items-center rounded-xl border transition-all ${
                          active ? 'bg-brand-50 border-brand-200' : 'hover:bg-stone-50 border-transparent'
                        } ${editingListId === a.id ? 'ring-2 ring-brand-400' : ''}`}
                      >
                        <button
                          onClick={() => toggle(a)}
                          className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 text-left"
                        >
                          {a.iconUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={a.iconUrl} alt={a.label} className="w-7 h-7 rounded-lg object-cover shrink-0" />
                          ) : (
                            <span className="text-lg shrink-0">{a.emoji}</span>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-stone-800 leading-none">{a.label}</p>
                            <p className="text-[10px] text-stone-400 mt-0.5 truncate">{a.desc}</p>
                          </div>
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-all ${active ? 'bg-brand-600' : 'border-2 border-stone-200'}`}>
                            {active && <Check size={11} className="text-white" strokeWidth={2.5} />}
                          </div>
                        </button>
                        {/* Custom activities can be changed here; the built-in ones only on a homestay's card */}
                        {a.isCustom && (
                          <button
                            onClick={() => { setShowCreate(false); setEditingListId(a.id) }}
                            title="Edit this activity in the list"
                            className="shrink-0 mr-2 w-6 h-6 rounded-full flex items-center justify-center text-stone-400 hover:text-brand-700 hover:bg-brand-100 transition-colors"
                          >
                            <Pencil size={11} />
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Edit a custom activity (the one ringed in the list), or create one */}
                <div className="border-t border-stone-100">
                  {editingActivity ? (
                    <div className="p-3">
                      <ActivityForm
                        key={editingActivity.id}
                        title="Edit Activity"
                        initial={editingActivity}
                        saveLabel="Save"
                        note={`Saved to this list straight away${selectedIds.includes(editingActivity.id) ? ', and to this homestay’s card (live when you Publish)' : ''}. Other homestays keep their cards.`}
                        onSave={f => handleListEdit(editingActivity.id, f)}
                        onCancel={() => setEditingListId(null)}
                      />
                    </div>
                  ) : !showCreate ? (
                    <button
                      onClick={() => { setEditingListId(null); setShowCreate(true) }}
                      className="w-full flex items-center gap-2 px-4 py-3 text-[11px] font-semibold text-brand-600 hover:bg-brand-50 transition-colors"
                    >
                      <Plus size={12} /> Create Custom Activity
                    </button>
                  ) : (
                    <div className="p-3">
                      <ActivityForm
                        title="New Activity"
                        initial={NEW_ACTIVITY}
                        saveLabel="Create & Add"
                        onSave={handleCreate}
                        onCancel={() => setShowCreate(false)}
                      />
                    </div>
                  )}
                </div>

                <div className="px-3 py-2 border-t border-stone-100 bg-stone-50">
                  <button onClick={() => setShowPicker(false)} className="text-[11px] font-semibold text-brand-600 hover:text-brand-800 transition-colors">Done</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selected activities grid */}
      {selected.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed border-brand-100 rounded-xl">
          <p className="text-sm text-stone-400">No activities added yet</p>
          {!previewMode && <p className="text-xs text-stone-300 mt-1">Click "+ Add Activity" above to get started</p>}
        </div>
      ) : (
        // The cards can be dragged into another order
        <SortableArea
          ids={dragIds} layout="grid"
          onMove={(from, to) => saveSelected(arrayMove(selected, from, to))}
        >
        <div className="grid grid-cols-2 gap-2">
          {selected.map((a, i) => (
            <SortableItem key={dragIds[i]} id={dragIds[i]} disabled={previewMode || isEditingCard} className="flex" handleClassName="-left-2 top-1/2 -translate-y-1/2 w-4 h-6">
            {isEditingCard && editingIndex === i ? (
              <div className="flex-1 min-w-0 p-3 bg-white border border-brand-300 rounded-xl shadow-sm">
                <ActivityForm
                  title="Edit Card"
                  initial={a}
                  saveLabel="Save"
                  note="Changes this homestay only, live when you Publish."
                  onSave={handleCardEdit}
                  onCancel={() => setEditingCard(null)}
                />
              </div>
            ) : (
            <div className="relative group/act flex-1 flex items-start gap-2.5 p-3 bg-white border border-stone-100 rounded-xl hover:border-brand-200 hover:shadow-sm transition-all">
              {a.iconUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.iconUrl} alt={a.label} className="w-8 h-8 rounded-lg object-cover shrink-0 mt-0.5" />
              ) : (
                <span className="text-xl shrink-0 mt-0.5">{a.emoji}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-stone-900 leading-tight">{a.label}</p>
                <p className="text-[10px] text-stone-400 mt-0.5 leading-tight">{a.desc}</p>
              </div>
              {!previewMode && !isEditingCard && (
                <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover/act:opacity-100 transition-all">
                  <button
                    onClick={e => { e.stopPropagation(); setEditingCard(dragIds[i]) }}
                    title="Edit this card"
                    className="w-4 h-4 rounded-full bg-brand-50 text-brand-500 hover:bg-brand-100 hover:text-brand-700 flex items-center justify-center"
                  >
                    <Pencil size={8} strokeWidth={2.5} />
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); toggle(a) }}
                    title="Remove from this homestay"
                    className="w-4 h-4 rounded-full bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center"
                  >
                    <X size={9} strokeWidth={2.5} />
                  </button>
                </div>
              )}
            </div>
            )}
            </SortableItem>
          ))}
        </div>
        </SortableArea>
      )}
    </div>
  )
}
