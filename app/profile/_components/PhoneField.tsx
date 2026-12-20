'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search } from 'lucide-react'
import { COUNTRIES, INDIA, flagOf, type Country } from '@/lib/countryCodes'

// India first, then every other country A–Z
const LIST = [INDIA, ...COUNTRIES.filter(c => c !== INDIA)]

// Matching ignores capitals and accents: "cote" finds Côte d'Ivoire
const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

interface Props {
  country:          Country
  number:           string
  error?:           string
  onCountryChange:  (country: Country) => void
  onNumberChange:   (number: string) => void
  onEnter?:         () => void
}

/** Mobile number: a country code picked from a list you can search, then the number */
export default function PhoneField({ country, number, error, onCountryChange, onNumberChange, onEnter }: Props) {
  const [open, setOpen]           = useState(false)
  const [search, setSearch]       = useState('')
  const [highlight, setHighlight] = useState(0)
  const boxRef    = useRef<HTMLDivElement>(null)
  const listRef   = useRef<HTMLUListElement>(null)
  const numberRef = useRef<HTMLInputElement>(null)

  // By name or other name (uae), two letters (ae) or code (971, +971)
  const shown = useMemo(() => {
    const term = plain(search.trim()).replace(/^\+/, '')
    if (!term) return LIST
    return LIST.filter(c =>
      plain(c.name).includes(term) || plain(c.aka ?? '').includes(term) || c.iso.toLowerCase() === term || c.dial.startsWith(term))
  }, [search])

  // A click outside the list closes it
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  useEffect(() => { setHighlight(0) }, [search])

  // Keep the highlighted country in view while moving with the arrow keys
  useEffect(() => {
    listRef.current?.children[highlight]?.scrollIntoView({ block: 'nearest' })
  }, [highlight])

  const choose = (picked: Country) => {
    onCountryChange(picked)
    setOpen(false)
    setSearch('')
    numberRef.current?.focus()
  }

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHighlight(h => Math.min(h + 1, shown.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHighlight(h => Math.max(h - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); if (shown[highlight]) choose(shown[highlight]) }
    else if (e.key === 'Escape') { setOpen(false); setSearch('') }
  }

  return (
    <div ref={boxRef} className="relative">
      <div className={`flex rounded-xl border transition-colors focus-within:border-brand-400 ${error ? 'border-red-300' : 'border-stone-200'}`}>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Country code: ${country.name} +${country.dial}`}
          className="flex items-center gap-1.5 shrink-0 pl-3.5 pr-2.5 py-2.5 text-sm text-stone-800 border-r border-stone-200 rounded-l-xl hover:bg-stone-50 transition-colors"
        >
          <span aria-hidden className="text-base leading-none">{flagOf(country.iso)}</span>
          <span>+{country.dial}</span>
          <ChevronDown size={14} className={`text-stone-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <input
          ref={numberRef}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={number}
          onChange={e => onNumberChange(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && onEnter?.()}
          placeholder={country.iso === 'IN' ? '98765 43210' : 'Mobile number'}
          aria-label="Mobile number"
          aria-invalid={!!error}
          className="flex-1 min-w-0 rounded-r-xl px-3.5 py-2.5 text-sm text-stone-800 focus:outline-none"
        />
      </div>

      {open && (
        <div className="absolute z-20 left-0 right-0 sm:right-auto sm:w-80 mt-1.5 bg-white border border-stone-200 rounded-xl shadow-lg overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-stone-100">
            <Search size={14} className="text-stone-400 shrink-0" />
            <input
              autoFocus
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={onSearchKey}
              placeholder="Search country or code"
              aria-label="Search country or code"
              className="flex-1 min-w-0 text-sm text-stone-800 focus:outline-none"
            />
          </div>
          <ul ref={listRef} role="listbox" aria-label="Country codes" className="max-h-64 overflow-y-auto py-1">
            {shown.length === 0 && <li className="px-3.5 py-2 text-sm text-stone-400">No country found</li>}
            {shown.map((c, i) => (
              <li
                key={c.iso}
                role="option"
                aria-selected={c.iso === country.iso}
                onMouseDown={e => e.preventDefault()}
                onClick={() => choose(c)}
                onMouseEnter={() => setHighlight(i)}
                className={`flex items-center gap-2.5 px-3.5 py-2 text-sm cursor-pointer ${
                  i === highlight ? 'bg-brand-50' : ''
                } ${c.iso === country.iso ? 'font-semibold text-brand-800' : 'text-stone-700'}`}
              >
                <span aria-hidden className="text-base leading-none">{flagOf(c.iso)}</span>
                <span className="flex-1 truncate">{c.name}</span>
                <span className="text-stone-400">+{c.dial}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && <p className="text-[11px] text-red-500 mt-1">{error}</p>}
    </div>
  )
}
