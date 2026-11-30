'use client'

import { motion } from 'framer-motion'
import { Home, Star, UserPlus, MapPin, Rocket, PencilLine, Inbox } from 'lucide-react'

const KINDS = {
  launch:         { Icon: Rocket,     bg: 'bg-emerald-50', color: 'text-emerald-600' },
  homestay:       { Icon: Home,       bg: 'bg-brand-50',   color: 'text-brand-600'   },
  update:         { Icon: PencilLine, bg: 'bg-stone-100',  color: 'text-stone-500'   },
  application:    { Icon: Inbox,      bg: 'bg-amber-50',   color: 'text-amber-600'   },
  recommendation: { Icon: MapPin,     bg: 'bg-indigo-50',  color: 'text-indigo-500'  },
  review:         { Icon: Star,       bg: 'bg-amber-50',   color: 'text-amber-500'   },
  account:        { Icon: UserPlus,   bg: 'bg-indigo-50',  color: 'text-indigo-500'  },
}

export interface ActivityItem {
  id: string
  kind: keyof typeof KINDS
  title: string
  description: string
  time: string
}

export default function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.42 }}
      className="h-full bg-white rounded-2xl border border-stone-100 shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6"
    >
      <div className="mb-5">
        <h3 className="text-sm font-bold text-stone-900">Recent Activity</h3>
        <p className="text-xs text-stone-400 mt-0.5">Homestays, applications, reviews and new accounts</p>
      </div>

      {items.length === 0 && <p className="text-sm text-stone-400 text-center py-10">Nothing yet.</p>}

      <div className="space-y-1">
        {items.map(({ id, kind, title, description, time }, i) => {
          const { Icon, bg, color } = KINDS[kind]
          return (
            <motion.div
              key={id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: 0.45 + i * 0.06 }}
              className="flex items-start gap-3.5 p-3 rounded-xl"
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${bg}`}>
                <Icon size={16} className={color} strokeWidth={1.8} />
              </div>
              {/* On a phone the time goes below, so the text keeps its room */}
              <div className="flex-1 min-w-0 sm:flex sm:items-start sm:gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-stone-800">{title}</p>
                  <p className="text-xs text-stone-500 break-words">{description}</p>
                </div>
                <p className="text-[10px] text-stone-400 shrink-0 mt-0.5 font-medium">{time}</p>
              </div>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}
