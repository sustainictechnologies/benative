// The Google Form hosts fill in ("Join the BeNative Community"), turned into a draft for the builder. The form's
// script (scripts/google-form-to-builder.gs) sends each response to app/api/host-form, which saves the draft.
//
// The draft starts as the dummy homestay that Add Homestay opens (lib/homestayTemplate.ts). Answers replace its
// [placeholders]; a question left blank keeps its placeholder, so a half-filled page cannot go live.
// Every answer is also kept, as written, for the builder's "Host's answers" panel.

import type { CanvasBlock, BlockType } from '@/app/admin/builder/_components/BuilderTypes'
import { newHomestayBlocks, NEW_HOMESTAY_NAME } from '@/lib/homestayTemplate'
import { ALL_ACTIVITIES } from '@/lib/activities'

export interface HostAnswer {
  question: string
  answer:   string | string[]   // a list for the questions with several boxes to tick
}

export interface HostAnswers {
  responseId:  string   // Google's id for the response: the same one never makes a second draft
  submittedAt: string
  answers:     HostAnswer[]
}

/* ─── Reading what the script sent ───────────────────────── */

const MAX_ANSWERS = 120
const MAX_TEXT    = 6000

const isText = (v: unknown): v is string => typeof v === 'string'
const clip   = (s: string) => s.replace(/\r\n?/g, '\n').trim().slice(0, MAX_TEXT)

// The response as sent, checked; null when it is not one
export function readHostAnswers(body: unknown): HostAnswers | null {
  if (!body || typeof body !== 'object') return null
  const { responseId, submittedAt, answers } = body as Record<string, unknown>
  if (!isText(responseId) || !/^[\w-]{8,300}$/.test(responseId)) return null
  if (!Array.isArray(answers) || answers.length === 0 || answers.length > MAX_ANSWERS) return null

  const read: HostAnswer[] = []
  for (const a of answers) {
    if (!a || typeof a !== 'object') return null
    const { question, answer } = a as Record<string, unknown>
    if (!isText(question)) return null
    if (isText(answer)) read.push({ question: clip(question), answer: clip(answer) })
    else if (Array.isArray(answer) && answer.length <= 60 && answer.every(isText)) {
      read.push({ question: clip(question), answer: answer.map(clip).filter(Boolean) })
    } else return null
  }

  const sent = isText(submittedAt) ? new Date(submittedAt) : new Date(NaN)
  return { responseId, submittedAt: (isNaN(sent.getTime()) ? new Date() : sent).toISOString(), answers: read }
}

/* ─── Finding the answers ────────────────────────────────── */

// Each question is found by words in its title, so small changes to the form's wording do no harm.
// A question that is not found only shows in the panel.
export const QUESTIONS = {
  hostName:    /^full name/,
  whatsapp:    /^whatsapp/,
  mobile:      /^mobile/,
  altMobile:   /^alternat/,
  email:       /^e ?mail/,
  languages:   /language/,
  aboutHost:   /about yourself/,
  name:        /^homestay name/,
  village:     /^village/,
  taluka:      /^taluka/,
  district:    /^district/,
  state:       /^state/,
  mapsLink:    /google maps/,
  byAir:       /^by air/,
  byTrain:     /^by train/,
  byBus:       /^by bus/,
  byRoad:      /^by road/,
  roomCount:   /^number of rooms/,
  maxGuests:   /^maximum guests/,
  roomList:    /name each room/,
  foodServed:  /^food available/,
  pureVeg:     /pure veg/,
  foodKinds:   /type of food/,
  dishes:      /(special|unique).*dishes/,
  activities:  /activities do you offer/,
  houseRules:  /house rules/,
  story:       /^tell us your story/,
  instagram:   /^instagram/,
  facebook:    /^facebook/,
  website:     /^website/,
  youtube:     /^youtube/,
} as const

export type QuestionKey = keyof typeof QUESTIONS

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function findAnswer(answers: HostAnswer[], key: QuestionKey): HostAnswer | undefined {
  return answers.find(a => QUESTIONS[key].test(plain(a.question)))
}

/* ─── Small conversions ──────────────────────────────────── */

const lines = (s: string) => s.split('\n').map(l => l.replace(/^[\s•*·–—-]+/, '').trim()).filter(Boolean)

// Part of the address: a comma inside an answer would shift the village and the district, which Publish
// takes from the first two parts
const addressPart = (s: string) => s.replace(/[\s,]+/g, ' ').trim()

// Only real web addresses become links on the page (never "javascript:…" or plain words)
function webAddress(s: string): string | null {
  const first = s.trim().split(/\s+/)[0] ?? ''
  const full  = /^https?:\/\//i.test(first) ? first : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(first) ? `https://${first}` : ''
  try {
    const url = new URL(full)
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.') ? url.href : null
  } catch { return null }
}

// "@povli.homestay" or "povli.homestay" for Instagram; other accounts need their full address
function instagramAddress(s: string): string | null {
  const handle = s.trim().match(/^@?([A-Za-z0-9._]{2,30})$/)?.[1]
  if (handle && !/\.(com|in|org|net)$/i.test(handle)) return `https://www.instagram.com/${handle}`
  return webAddress(s)
}

const counted = (s: string, one: string, many: string) =>
  /^\d{1,3}$/.test(s) ? `${s} ${s === '1' ? one : many}` : s

// The form's activities that mean the same as one of the builder's. The others keep the host's words: "Fishing"
// is not always the builder's River Fishing, nor "Traditional Crafts" its Pottery & Crafts.
const SAME_ACTIVITY: Record<string, string> = {
  'bird watching': 'birding', 'farm life': 'farm', 'traditional cooking': 'cooking', 'local festivals': 'festivals',
  'photography': 'photography', 'trekking': 'trekking', 'bonfire': 'campfire', 'stargazing': 'stargazing',
  'yoga and meditation': 'yoga', 'yoga and meditaion': 'yoga',
}
const ACTIVITY_EMOJI: Record<string, string> = {
  'nature walk': '🌿', 'village walk': '🏡', 'fishing': '🎣', 'boating': '🛶', 'camping': '🏕️',
  'wildlife': '🐾', 'traditional crafts': '🏺', 'mangrove safari': '🌳',
}

function activityList(chosen: string[]) {
  const list = chosen.map(label => {
    const same = ALL_ACTIVITIES.find(a => a.id === SAME_ACTIVITY[plain(label)])
    return same
      ? { id: same.id, label: same.label, emoji: same.emoji, desc: same.desc }
      : { id: `form-${plain(label).replace(/ /g, '-') || 'activity'}`, label, emoji: ACTIVITY_EMOJI[plain(label)] ?? '🧭', desc: '' }
  })
  return list.filter((a, i) => list.findIndex(b => b.id === a.id) === i)
}

/* ─── The draft ──────────────────────────────────────────── */

export interface HostFormDraft {
  pageName:      string
  pageAddress:   string
  pageLanguages: string[]
  blocks:        CanvasBlock[]
}

export function draftFromAnswers(answers: HostAnswer[]): HostFormDraft {
  const text = (key: QuestionKey) => {
    const a = findAnswer(answers, key)?.answer
    return Array.isArray(a) ? a.join(', ') : a ?? ''
  }
  const list = (key: QuestionKey) => {
    const a = findAnswer(answers, key)?.answer
    return Array.isArray(a) ? a : (a ?? '').split(/[,\n]/).map(s => s.trim()).filter(Boolean)
  }

  const blocks = newHomestayBlocks()
  // An empty value leaves the section as the template has it (its placeholder)
  const fill = (type: BlockType, values: Record<string, string | null>) => {
    const texts = blocks.find(b => b.type === type)?.props.texts
    if (texts) for (const [key, value] of Object.entries(values)) if (value) texts[key] = value
  }

  // Address: "Village, Taluka, District, State", as most live homestays have it
  const village = addressPart(text('village')), taluka = addressPart(text('taluka'))
  const parts = [
    village || '[Village]',
    taluka.toLowerCase() === village.toLowerCase() ? '' : taluka,
    addressPart(text('district')) || '[District]',
    addressPart(text('state'))    || '[State]',
  ].filter(Boolean)

  // Story: the host's own words, to be edited. The title and the one-line tagline are the admin's to write.
  fill('host-story', { 'story-body': [text('story'), text('aboutHost')].filter(Boolean).join('\n\n') })

  fill('activity-log', { 'activities': JSON.stringify(activityList(list('activities'))) })

  // Rooms: one card per line of "Name each room and how many guests it sleeps"
  const rooms = lines(text('roomList')).slice(0, 20)
  fill('rooms', {
    'rooms-count-stat':  counted(text('roomCount'), 'Room', 'Rooms'),
    'rooms-guests-stat': counted(text('maxGuests'), 'Guest', 'Guests'),
    ...(rooms.length ? { 'rooms-meta': JSON.stringify(rooms.map((_, i) => `rm-${i + 1}`)) } : {}),
  })
  rooms.forEach((line, i) => {
    const m = line.match(/^(.*?)[\s,:(–—-]+(\d{1,2}(?:\s*(?:-|–|to)\s*\d{1,2})?)\s*(?:guests?|people|persons?|pax)?\)?\.?$/i)
    const guests = m?.[1].trim() ? m[2] : ''
    fill('rooms', {
      [`rm-${i + 1}-name`]:   guests ? m![1].trim() : line,
      [`rm-${i + 1}-guests`]: guests ? counted(guests, 'Guest', 'Guests').replace(/^(\d+\s*\D+\s*\d+)$/, '$1 Guests') : '[Guests in this room]',
    })
  })

  // Food: hidden when the host serves none
  const dishes = text('dishes').split(/\n|,|;|\s+(?:and|&)\s+/i).map(s => s.replace(/^[\s\d.)•*-]+/, '').trim()).filter(Boolean).slice(0, 12)
  fill('food', {
    'food-desc': text('foodKinds'),
    ...(dishes.length ? { 'food-meta': JSON.stringify(dishes.map((_, i) => `fd-${i + 1}`)) } : {}),
    ...Object.fromEntries(dishes.map((dish, i) => [`fd-${i + 1}-name`, dish])),
    ...(/^pure veg/.test(plain(text('pureVeg'))) ? {
      'food-highlights-meta': JSON.stringify(['fh-pure-veg']),
      'fh-pure-veg-icon': 'leaf', 'fh-pure-veg-label': 'Pure Veg', 'fh-pure-veg-sublabel': 'All meals are vegetarian',
    } : {}),
  })
  if (plain(text('foodServed')) === 'no') blocks.filter(b => b.type === 'food').forEach(b => { b.hidden = true })

  // How to Reach: only the ways the host described (the form asks for the relevant ones), two to a row
  const ways = ([['rc-road', 'By Road', 'byRoad'], ['rc-train', 'By Train', 'byTrain'], ['rc-bus', 'By Bus', 'byBus'], ['rc-air', 'By Air', 'byAir']] as const)
    .map(([id, title, key]) => ({ id, title, items: lines(text(key)) }))
    .filter(w => w.items.length > 0)
  if (ways.length > 0) {
    const rows: string[][] = []
    ways.forEach((w, i) => { if (i % 2 === 0) rows.push([w.id]); else rows[rows.length - 1].push(w.id) })
    fill('how-to-reach', {
      'reach-rows': JSON.stringify(rows.map((cols, i) => ({ rowId: `row-${i}`, cols }))),
      ...Object.fromEntries(ways.flatMap(w => [[`${w.id}-title`, w.title], [`${w.id}-items`, JSON.stringify(w.items)]])),
    })
  }

  // House policies: the host's own, when given; the usual safety and protection rules stay
  const rules = lines(text('houseRules'))
  if (rules.length) fill('rules-block', { 'rs-policies-items': JSON.stringify(rules) })

  fill('contact', {
    'contact-host-name': text('hostName'),
    'contact-phone':     text('mobile'),
    'contact-whatsapp':  text('whatsapp'),
    'contact-email':     text('email'),
    'contact-maps-link': webAddress(text('mapsLink')),
    'contact-instagram': instagramAddress(text('instagram')),
    'contact-facebook':  webAddress(text('facebook')),
    'contact-website':   webAddress(text('website')),
    'contact-youtube':   webAddress(text('youtube')),
    // A second number may be a private one: saved, but not shown until the admin shows it
    ...(text('altMobile') ? { 'contact-alt-phone': text('altMobile'), 'contact-alt-phone-show': 'false' } : {}),
  })

  return {
    pageName:      text('name').replace(/\s+/g, ' ').trim() || NEW_HOMESTAY_NAME,
    pageAddress:   parts.join(', '),
    pageLanguages: Array.from(new Set(list('languages'))),
    blocks,
  }
}
