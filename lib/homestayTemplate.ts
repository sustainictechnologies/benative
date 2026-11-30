// The dummy homestay that "Add Homestay" opens in the builder (/admin/builder?new=1): the usual sections, in the
// order the newest stays use, with a [placeholder] for every text but the house rules, which every new homestay
// starts with. Apart from those rules it says nothing about a homestay by itself.
// A page with a placeholder left in it cannot go live: see placeholdersLeft below, used by the builder's Publish box,
// by the preview's Launch button and, for both, by publishToSite.

import type { CanvasBlock, BlockType, BlockProps } from '@/app/admin/builder/_components/BuilderTypes'
import { DEFAULT_PROPS } from '@/app/admin/builder/_components/BuilderTypes'
import { serializeBlock } from '@/lib/blockSerializer'

// In page order: the Publish box lists what is left in this order
export const PLACEHOLDERS = [
  '[Homestay name]', '[Village]', '[District]', '[State]',
  '[One line about the stay]',
  '[Host story title]', '[Who the hosts are and what a stay with them is like]',
  '[Rooms title]', '[About the rooms]', '[Number of rooms]', '[Number of guests]', '[Room name]', '[Guests in this room]',
  '[Food title]', '[About the food]', '[Dish 1]', '[Dish 2]', '[Dish 3]',
  '[Directions by road]', '[Directions by train]', '[Directions by air]',
  '[Host name]', '[Phone]', '[WhatsApp]', '[Email]',
] as const

export const NEW_HOMESTAY_NAME    = '[Homestay name]'
export const NEW_HOMESTAY_ADDRESS = '[Village], [District], [State]'

// Every list is filled in or set to empty: the builder puts its own sample texts into a section that has none
export function newHomestayBlocks(): CanvasBlock[] {
  const block = (type: BlockType, texts: BlockProps['texts']): CanvasBlock =>
    ({ id: `new-${type}`, type, props: { ...DEFAULT_PROPS, images: {}, texts } })
  const list = (...items: string[]) => JSON.stringify(items)
  const rows = (...cols: string[][]) => JSON.stringify(cols.map((c, i) => ({ rowId: `row-${i}`, cols: c })))

  return [
    block('gallery', {
      'gallery-meta': JSON.stringify(['square', 'landscape', 'square', 'portrait', 'square', 'square'].map((ratio, i) => ({ key: `gallery-${i}`, ratio }))),
    }),
    block('hero', { 'tagline': '[One line about the stay]' }),
    block('host-story', {
      'story-title': '[Host story title]',
      'story-body':  '[Who the hosts are and what a stay with them is like]',
    }),
    block('activity-log', { 'activities': '[]' }),
    block('rooms', {
      'rooms-label':       'ROOMS & STAY',
      'rooms-title':       '[Rooms title]',
      'rooms-desc':        '[About the rooms]',
      'rooms-count-stat':  '[Number of rooms]',
      'rooms-guests-stat': '[Number of guests]',
      'rooms-meta':        list('rm-1'),
      'rm-1-name':         '[Room name]',
      'rm-1-guests':       '[Guests in this room]',
    }),
    block('food', {
      'food-label':           '🍴 FOOD & DINING',
      'food-title':           '[Food title]',
      'food-desc':            '[About the food]',
      'food-dishes-label':    'Popular Dishes',
      'food-meta':            list('fd-1', 'fd-2', 'fd-3'),
      'fd-1-name':            '[Dish 1]',
      'fd-2-name':            '[Dish 2]',
      'fd-3-name':            '[Dish 3]',
      'food-highlights-meta': '[]',
    }),
    block('video', {}),
    block('how-to-reach', {
      'reach-title': 'How to Reach',
      'reach-rows':  rows(['rc-road', 'rc-train'], ['rc-air']),
      'rc-road-title':  'By Road',  'rc-road-items':  list('[Directions by road]'),
      'rc-train-title': 'By Train', 'rc-train-items': list('[Directions by train]'),
      'rc-air-title':   'By Air',   'rc-air-items':   list('[Directions by air]'),
    }),
    // The same rules for every new homestay (those of the newest stays), to be changed where a host's own differ
    block('rules-block', {
      'rules-title': 'House Rules & Safety',
      'rules-rows':  rows(['rs-safety', 'rs-protection'], ['rs-policies']),
      'rs-safety-title':     'Safety',
      'rs-safety-items':     list('No smoking inside the house', 'Quiet hours after 10:00 PM', 'Drinks not allowed'),
      'rs-protection-title': 'Protection',
      'rs-protection-items': list('No single use plastics', 'Respect property and belongings', 'Respect Family members'),
      'rs-policies-title':   'House Policies',
      'rs-policies-items':   list('Check in after 12:00 PM, check out by 10:00 AM', 'Carry shoes for trails'),
    }),
    block('contact', {
      'contact-host-name': '[Host name]',
      'contact-phone':     '[Phone]',
      'contact-whatsapp':  '[WhatsApp]',
      'contact-email':     '[Email]',
    }),
  ]
}

// The placeholders still in the page as visitors would see it: what is saved for each shown section. Removed rooms,
// dishes and rows, and hidden sections, do not count.
export function placeholdersLeft(page: { title: string; address: string; blocks: CanvasBlock[] }): string[] {
  const text = JSON.stringify([page.title, page.address, page.blocks.filter(b => !b.hidden).map(serializeBlock)])
  return PLACEHOLDERS.filter(p => text.includes(p))
}

// "[Food title], [Dish 1] and 4 more"
export function listPlaceholders(left: string[], shown = 3): string {
  const rest = left.length - shown
  return rest > 0 ? `${left.slice(0, shown).join(', ')} and ${rest} more` : left.join(', ')
}
