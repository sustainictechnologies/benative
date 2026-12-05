export interface TravelIntent {
  id: string
  name: string
  slug: string
  description: string
}

export interface Landscape {
  id: string
  name: string
  slug: string
  description: string
}

export interface PracticalFilters {
  languages: string[]
  practicalSlugs: string[]
}

export const EMPTY_PRACTICAL_FILTERS: PracticalFilters = {
  languages: [],
  practicalSlugs: [],
}
