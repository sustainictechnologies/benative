'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'

const KINDS = {
  application:    { label: 'Host application',     cls: 'bg-amber-50 text-amber-800' },
  recommendation: { label: 'Recommendation',       cls: 'bg-indigo-50 text-indigo-700' },
  launch:         { label: 'Waiting for the host', cls: 'bg-brand-50 text-brand-700' },
  expired:        { label: 'Launch link expired',  cls: 'bg-red-50 text-red-700' },
  draft:          { label: 'Not published',        cls: 'bg-stone-100 text-stone-600' },
}

export interface AttentionItem {
  id: string
  kind: keyof typeof KINDS
  title: string
  detail: string
  when: string
  href?: string
  phone?: string | null   // an applicant's, so the admin can call or write back
  email?: string | null
}

interface Props {
  items: AttentionItem[]
  incomplete?: boolean   // some of it could not be read
}

export default function PendingTable({ items, incomplete = false }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.38 }}
      className="h-full bg-white rounded-2xl border border-stone-100 shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6"
    >
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-sm font-bold text-stone-900">Needs attention</h3>
          <p className="text-xs text-stone-400 mt-0.5">Applications, recommendations, launches and unpublished changes</p>
        </div>
        {items.length > 0 && (
          <span className="shrink-0 text-xs font-semibold bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full">
            {items.length} open
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-stone-400 text-center py-10">
          {incomplete ? 'The list could not be read.' : 'Nothing is waiting.'}
        </p>
      ) : (
        // One row each: what it is, then who and the details, then when. Stacked on a phone.
        <ul className="divide-y divide-stone-100 text-xs">
          {items.map(({ id, kind, title, detail, when, href, phone, email }) => (
            <li key={id} className="py-3 grid gap-x-4 gap-y-1.5 md:grid-cols-[8.5rem_minmax(0,1fr)_auto]">
              <div>
                <span className={`inline-block whitespace-nowrap px-2 py-0.5 rounded-full font-medium text-[10px] ${KINDS[kind].cls}`}>
                  {KINDS[kind].label}
                </span>
              </div>
              <div className="min-w-0 space-y-0.5 text-stone-500">
                <p className="text-sm font-semibold text-stone-800">{title}</p>
                {detail && <p>{detail}</p>}
                {(phone || email) && (
                  <p className="flex flex-wrap gap-x-3 gap-y-0.5">
                    {phone && <a href={`tel:${phone}`} className="text-brand-700 hover:underline whitespace-nowrap">{phone}</a>}
                    {email && <a href={`mailto:${email}`} className="text-brand-700 hover:underline break-all">{email}</a>}
                  </p>
                )}
              </div>
              <div className="flex items-baseline gap-3 md:flex-col md:items-end md:gap-1 text-stone-500">
                <span className="whitespace-nowrap">{when}</span>
                {href && <Link href={href} className="font-semibold text-brand-600 hover:text-brand-800 transition-colors">Open</Link>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  )
}
