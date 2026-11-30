'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'

export interface MonthVisits {
  short: string       // "Nov"
  label: string       // "November 2026"
  all: number         // visits to any page
  homestays: number   // of those, to homestay pages
}

interface Props {
  months: MonthVisits[] | null   // oldest first; null when they could not be read
}

const number = (n: number) => n.toLocaleString('en-IN')

// The top of the scale: a round number a little above the biggest month
function roundUp(n: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(n, 1)))
  const step  = [1, 2, 4, 5, 10].find(s => s * power >= n) ?? 10
  return Math.max(step * power, 4)
}

export default function AnalyticsChart({ months }: Props) {
  const [asTable, setAsTable] = useState(false)

  const data = months ?? []
  const top  = roundUp(Math.max(0, ...data.map(m => m.all)))
  const height = (value: number) => `${(value / top) * 100}%`

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="h-full bg-white rounded-2xl border border-stone-100 shadow-[0_2px_12px_rgba(0,0,0,0.05)] p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 mb-6">
        <div>
          <h3 className="text-sm font-bold text-stone-900">Visits per month</h3>
          <p className="text-xs text-stone-400 mt-0.5">Without robots. Your own team&apos;s visits are included.</p>
        </div>
        {data.length > 0 && (
          <div className="flex items-center gap-4 text-xs font-medium text-stone-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-brand-600 inline-block" /> All pages
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> Homestay pages
            </span>
            <button
              type="button"
              onClick={() => setAsTable(v => !v)}
              className="font-semibold text-brand-600 hover:text-brand-800 transition-colors"
            >
              {asTable ? 'Show chart' : 'Show table'}
            </button>
          </div>
        )}
      </div>

      {data.length === 0 ? (
        <p className="text-sm text-stone-400 text-center py-16">
          {months === null ? 'The visits could not be read.' : 'No visits recorded yet.'}
        </p>
      ) : asTable ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-stone-400 border-b border-stone-100">
              <th scope="col" className="py-2 font-semibold">Month</th>
              <th scope="col" className="py-2 font-semibold text-right">All pages</th>
              <th scope="col" className="py-2 font-semibold text-right">Homestay pages</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {data.map(m => (
              <tr key={m.label} className="border-b border-stone-50 text-stone-700">
                <th scope="row" className="py-2 font-medium text-left">{m.label}</th>
                <td className="py-2 text-right">{number(m.all)}</td>
                <td className="py-2 text-right">{number(m.homestays)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex gap-2">
          {/* Scale */}
          <div className="relative h-40 w-10 shrink-0 text-[10px] text-stone-400 tabular-nums">
            {[top, top / 2, 0].map(tick => (
              <span key={tick} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: height(tick) }}>
                {number(tick)}
              </span>
            ))}
          </div>

          <div className="relative flex-1 min-w-0">
            {[top, top / 2, 0].map(tick => (
              <div key={tick} aria-hidden className="absolute inset-x-0 h-40 pointer-events-none">
                <div className="absolute inset-x-0 border-t border-stone-100" style={{ bottom: height(tick) }} />
              </div>
            ))}
            <div className="relative flex">
              {data.map((m, i) => (
                <div
                  key={m.label}
                  tabIndex={0}
                  role="img"
                  aria-label={`${m.label}: ${number(m.all)} visits, ${number(m.homestays)} to homestay pages`}
                  className="group relative flex-1 min-w-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                >
                  <div className="h-40 flex items-end justify-center gap-0.5 rounded-md group-hover:bg-stone-50/80 transition-colors">
                    <div className="w-1/3 max-w-[24px] bg-brand-600 rounded-t" style={{ height: height(m.all) }} />
                    <div className="w-1/3 max-w-[24px] bg-amber-500 rounded-t" style={{ height: height(m.homestays) }} />
                  </div>
                  <p className="text-[10px] text-stone-500 text-center mt-2 font-medium">{m.short}</p>

                  {/* Shown on hover and on keyboard focus; the outer months' boxes open inwards */}
                  <div className={`hidden group-hover:block group-focus-visible:block absolute z-10 bottom-full mb-1 w-max max-w-[220px] bg-stone-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg pointer-events-none ${
                    i === 0 ? 'left-0' : i === data.length - 1 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                  }`}>
                    <p className="font-semibold">{m.label}{i === data.length - 1 ? ' so far' : ''}</p>
                    <p className="text-stone-300">All pages: <span className="text-white font-semibold">{number(m.all)}</span></p>
                    <p className="text-stone-300">Homestay pages: <span className="text-white font-semibold">{number(m.homestays)}</span></p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}
