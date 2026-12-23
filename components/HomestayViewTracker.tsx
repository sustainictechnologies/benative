'use client'

import { useEffect } from 'react'
import { homestayClosed, homestayOpened, type HomestayDetails } from '@/lib/analytics'

// On a homestay page: the view_homestay event for Google Analytics, and the homestay that the
// page's phone, WhatsApp and email taps are counted for
export default function HomestayViewTracker({ id, name, district, village }: HomestayDetails) {
  useEffect(() => {
    homestayOpened({ id, name, district, village })
    return homestayClosed
  }, [id, name, district, village])

  return null
}
