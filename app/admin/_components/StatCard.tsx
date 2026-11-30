'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Home, ShieldCheck, Clock, Eye } from 'lucide-react'

// Named here rather than passed in: the dashboard is made on the server, which cannot send components
const ICONS = {
  home:     { Icon: Home,        bg: 'bg-brand-50',   color: 'text-brand-600'   },
  verified: { Icon: ShieldCheck, bg: 'bg-emerald-50', color: 'text-emerald-600' },
  pending:  { Icon: Clock,       bg: 'bg-amber-50',   color: 'text-amber-600'   },
  visits:   { Icon: Eye,         bg: 'bg-indigo-50',  color: 'text-indigo-500'  },
}

interface Props {
  title: string
  value: string
  icon: keyof typeof ICONS
  href: string
  detail?: string   // below the title: what the number is made of
  change?: string   // the small tag: what is new
  index?: number
}

export default function StatCard({ title, value, icon, href, detail, change, index = 0 }: Props) {
  const { Icon, bg, color } = ICONS[icon]

  return (
    <Link href={href} className="block rounded-2xl">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: index * 0.07, ease: 'easeOut' }}
        whileHover={{ y: -2, boxShadow: '0 8px 32px rgba(0,0,0,0.10)' }}
        className="h-full bg-white rounded-2xl border border-stone-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.05)]"
      >
        <div className="flex items-start justify-between gap-2 mb-4">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
            <Icon size={20} className={color} strokeWidth={1.8} />
          </div>
          {change && (
            <span className="text-xs font-semibold px-2 py-1 rounded-full bg-emerald-50 text-emerald-700">
              ↑ {change}
            </span>
          )}
        </div>

        <p className="text-2xl font-bold text-stone-900 tracking-tight">{value}</p>
        <p className="text-sm text-stone-500 mt-1 font-medium">{title}</p>
        <p className="text-xs text-stone-400 mt-0.5 min-h-[1rem]">{detail}</p>

        {/* Subtle bottom bar */}
        <div className={`mt-4 h-1 rounded-full ${bg} opacity-60`} />
      </motion.div>
    </Link>
  )
}
