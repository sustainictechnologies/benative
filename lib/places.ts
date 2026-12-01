// Place search for the Discover map: finds a town, district, state or region in India
// with OpenStreetMap's place search (Nominatim), so the map can zoom to it, outline it
// and show the homestays inside it.
//
// Nominatim is free with a fair-use limit of about one search per second; the map
// already credits OpenStreetMap. A place looked up once is remembered for the visit.

import type { Geometry, Polygon, MultiPolygon, Position } from 'geojson'
import { nameMatches } from '@/lib/search'

export interface Place {
  name:     string
  label:    string                        // e.g. "Sindhudurg, Maharashtra"
  lat:      number
  lng:      number
  bbox:     [number, number, number, number]   // south, north, west, east
  outline:  Polygon | MultiPolygon | null       // the border, when OpenStreetMap has one
  radiusKm: number                              // used instead of a border for small places
}

const NOMINATIM = 'https://nominatim.openstreetmap.org/search'
const WAIT_MS   = 3000

// Small places often have no border in OpenStreetMap: a circle of this size stands in for it
const RADIUS_KM: Record<string, number> = {
  hamlet: 6, isolated_dwelling: 6, locality: 8, village: 8, neighbourhood: 6, suburb: 8,
  town: 12, municipality: 15, city: 20,
}

// Towns and larger (cities, districts, states); villages, hamlets and natural places rank below
const TOWN_RANK = 18

const remembered = new Map<string, NominatimResult[]>()

export interface NominatimResult {
  name:        string
  lat:         string
  lon:         string
  category:    string
  type:        string
  addresstype: string
  place_rank:  number      // smaller = larger area (state 8, district 12, city 16, village 19…)
  boundingbox: [string, string, string, string]
  address?:    Record<string, string>
  geojson?:    Geometry
}

// Where a homestay is
export interface StayPoint { latitude: number; longitude: number }

const isArea = (r: NominatimResult) =>
  r.category === 'place' || (r.category === 'boundary' && r.type === 'administrative')

// Rivers, lakes, hills, forests and parks: travellers search for them, though nobody lives there
const isNature = (r: NominatimResult) =>
  ['natural', 'waterway', 'water'].includes(r.category) ||
  (r.category === 'boundary' && ['national_park', 'protected_area'].includes(r.type)) ||
  (r.category === 'leisure' && r.type === 'nature_reserve')

// Words for a kind of natural place. OpenStreetMap has rivers named just "River" and beaches named "Beach":
// these words alone never find a natural place.
const NATURE_WORDS = new Set([
  'river', 'stream', 'nadi', 'lake', 'talav', 'dam', 'reservoir', 'backwater', 'backwaters', 'waterfall', 'waterfalls',
  'falls', 'spring', 'beach', 'sea', 'coast', 'creek', 'island', 'hill', 'hills', 'mountain', 'mountains', 'peak',
  'ghat', 'ghats', 'valley', 'cliff', 'plateau', 'forest', 'forests', 'jungle', 'wood', 'woods', 'national', 'park',
  'wildlife', 'sanctuary', 'reserve', 'nature',
])

// Whether a result is the place that was typed: its name, or its name followed by the town, district or
// state it is in ("tilari maharashtra")
function isPlaceTyped(term: string, r: NominatimResult) {
  const words = term.split(/[\s,]+/).filter(w => w && !(isNature(r) && NATURE_WORDS.has(w.toLowerCase())))
  if (words.length === 0) return false
  if (nameMatches(words.join(' '), r.name)) return true
  const within = ['village', 'town', 'city', 'county', 'state_district', 'state'].map(k => r.address?.[k] ?? '')
  return words.length > 1 && nameMatches(words[0], r.name) && nameMatches(words.join(' '), [r.name, ...within].join(' '))
}

// The place meant, among OpenStreetMap's results: real places only, not roads or shops
export function choosePlace(term: string, results: NominatimResult[], stays: StayPoint[]): Place | null {
  const matches = results.filter(r => (isArea(r) || isNature(r)) && isPlaceTyped(term, r))

  // A town, district or state first. When a name is both a city and its district (Kolhapur), the larger area is used.
  const large = matches.filter(r => isArea(r) && r.place_rank <= TOWN_RANK).sort((a, b) => a.place_rank - b.place_rank)[0]

  // Otherwise the village, river or hill nearest a homestay: small places often share a name
  // (a Tilari in Sindhudurg and another in Uttarakhand)
  const toNearestStay = (r: NominatimResult) =>
    stays.reduce((km, s) => Math.min(km, distanceKm(Number(r.lat), Number(r.lon), s.latitude, s.longitude)), 1e6)
  const hit = large ?? matches.map(r => ({ r, km: toNearestStay(r) })).sort((a, b) => a.km - b.km)[0]?.r

  return hit ? {
    name:     hit.name,
    label:    hit.address?.state && hit.address.state !== hit.name ? `${hit.name}, ${hit.address.state}` : hit.name,
    lat:      Number(hit.lat),
    lng:      Number(hit.lon),
    bbox:     hit.boundingbox.map(Number) as Place['bbox'],
    outline:  hit.geojson && (hit.geojson.type === 'Polygon' || hit.geojson.type === 'MultiPolygon') ? hit.geojson : null,
    radiusKm: RADIUS_KM[hit.addresstype] ?? 15,
  } : null
}

export async function findPlace(q: string, stays: StayPoint[]): Promise<Place | null> {
  const term = q.trim()
  if (term.length < 3) return null
  const key = term.toLowerCase()
  const known = remembered.get(key)
  if (known) return choosePlace(term, known, stays)

  const params = new URLSearchParams({
    q: term, format: 'jsonv2', countrycodes: 'in', limit: '5', addressdetails: '1',
    'accept-language': 'en', polygon_geojson: '1', polygon_threshold: '0.01',
  })
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), WAIT_MS)
  try {
    const res = await fetch(`${NOMINATIM}?${params}`, { signal: stop.signal })
    if (!res.ok) return null
    const results = (await res.json()) as NominatimResult[]
    remembered.set(key, results)
    return choosePlace(term, results, stays)
  } catch {
    return null   // slow or unreachable: the search works without the map outline
  } finally {
    clearTimeout(timer)
  }
}

// Whether a homestay's own village or district is this place. The other words typed do not count:
// "tilari maharashtra" also matches a stay whose district says Maharashtra, wherever it is.
export function namesPlace(place: Place, stay: { village_name: string; location_district: string }) {
  return [stay.village_name, stay.location_district].some(n =>
    !!n && (nameMatches(n, place.name) || nameMatches(place.name, n)))
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = (d: number) => (d * Math.PI) / 180
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

// Ray casting on one ring of [lng, lat] points
function inRing(lng: number, lat: number, ring: Position[]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

const inPolygon = (lng: number, lat: number, rings: Position[][]) =>
  inRing(lng, lat, rings[0]) && !rings.slice(1).some(hole => inRing(lng, lat, hole))

export function insidePlace(place: Place, lat: number, lng: number) {
  if (place.outline?.type === 'Polygon') return inPolygon(lng, lat, place.outline.coordinates)
  if (place.outline?.type === 'MultiPolygon') return place.outline.coordinates.some(p => inPolygon(lng, lat, p))
  return distanceKm(place.lat, place.lng, lat, lng) <= place.radiusKm
}
