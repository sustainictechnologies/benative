'use client'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const FIRST_YEAR = 1920

export interface Birthdate { day: string; month: string; year: string }   // '' while not chosen; month 1–12

/** A saved birthdate (1992-08-14) as the three boxes; nothing saved: all three empty */
export function splitBirthdate(saved: string | null | undefined): Birthdate {
  const [year, month, day] = saved?.split('-') ?? []
  return year && month && day ? { day: String(Number(day)), month: String(Number(month)), year } : { day: '', month: '', year: '' }
}

const daysIn = (month: number, year: number) => new Date(year, month, 0).getDate()

/**
 * The three boxes as a date to save (1992-08-14). All empty: null (the birthdate is optional).
 * Some chosen, or a date after today: an error to show.
 */
export function checkBirthdate({ day, month, year }: Birthdate): { date: string | null; error?: string } {
  const chosen = [day, month, year].filter(Boolean).length
  if (chosen === 0) return { date: null }
  if (chosen < 3) return { date: null, error: 'Choose the day, month and year, or leave all three empty.' }
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  const today = new Date()
  const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  if (date > todayText) return { date: null, error: "The birthdate can't be in the future." }
  return { date }
}

interface Props {
  value:    Birthdate
  error?:   string
  onChange: (value: Birthdate) => void
}

/** Birthdate as Day / Month / Year boxes: quicker than going back decades in a calendar */
export default function BirthdateField({ value, error, onChange }: Props) {
  const today = new Date()
  const thisYear = today.getFullYear()
  const years = Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => thisYear - i)   // newest first

  // Days in the chosen month (29 February only in leap years; any year still allows it)
  const month = Number(value.month), year = Number(value.year)
  const dayCount = month ? daysIn(month, year || 2000) : 31

  // In this year, months and days after today can't be picked
  const isThisYear  = year === thisYear
  const lastMonth   = isThisYear ? today.getMonth() + 1 : 12
  const lastDay     = isThisYear && month === today.getMonth() + 1 ? today.getDate() : dayCount

  // A day the new month or year doesn't have (31 April, 29 February 2023) is cleared, to be chosen again
  const change = (next: Birthdate) => {
    const m = Number(next.month), y = Number(next.year)
    if (next.day && m && Number(next.day) > daysIn(m, y || 2000)) next = { ...next, day: '' }
    onChange(next)
  }

  const box = `border rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-400 transition-colors ${
    error ? 'border-red-300' : 'border-stone-200'
  }`

  return (
    <div>
      <div className="flex gap-2">
        <select
          aria-label="Day"
          value={value.day}
          onChange={e => change({ ...value, day: e.target.value })}
          className={`${box} w-20 ${value.day ? 'text-stone-800' : 'text-stone-400'}`}
        >
          <option value="">Day</option>
          {Array.from({ length: dayCount }, (_, i) => i + 1).map(d => (
            <option key={d} value={d} disabled={d > lastDay} className="text-stone-800">{d}</option>
          ))}
        </select>
        <select
          aria-label="Month"
          value={value.month}
          onChange={e => change({ ...value, month: e.target.value })}
          className={`${box} flex-1 min-w-0 ${value.month ? 'text-stone-800' : 'text-stone-400'}`}
        >
          <option value="">Month</option>
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1} disabled={i + 1 > lastMonth} className="text-stone-800">{name}</option>
          ))}
        </select>
        <select
          aria-label="Year"
          value={value.year}
          onChange={e => change({ ...value, year: e.target.value })}
          className={`${box} w-24 ${value.year ? 'text-stone-800' : 'text-stone-400'}`}
        >
          <option value="">Year</option>
          {years.map(y => <option key={y} value={y} className="text-stone-800">{y}</option>)}
        </select>
      </div>
      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  )
}
