'use client'

import { useState, useEffect } from 'react'
import { Eye, EyeOff, Undo2, Redo2, Smartphone, Monitor, Save, Leaf, Check, Share2, Loader2, AlertCircle, Search, ClipboardList } from 'lucide-react'
import Link from 'next/link'
import { scoreStatus } from './seoChecks'

const SCORE_BADGE = { good: 'bg-emerald-500', ok: 'bg-amber-500', bad: 'bg-rose-500' } as const

interface Props {
  previewMode: boolean
  viewport: 'desktop' | 'mobile'
  blockCount: number
  onTogglePreview: () => void
  onViewportChange: (v: 'desktop' | 'mobile') => void
  onSave?: () => void
  saving?: boolean
  saveError?: string | null
  savedAt?: Date | null
  onPublish?: () => void
  onSharePreview?: () => void
  seoScore?: number
  onSeo?: () => void
  answersOpen?: boolean
  onAnswers?: () => void   // only for a homestay that came from the Google Form
}

export default function BuilderTopbar({
  previewMode, viewport, blockCount,
  onTogglePreview, onViewportChange, onSave, saving, saveError, savedAt, onPublish, onSharePreview,
  seoScore, onSeo, answersOpen, onAnswers,
}: Props) {
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    if (!savedAt) return
    setJustSaved(true)
    const t = setTimeout(() => setJustSaved(false), 2000)
    return () => clearTimeout(t)
  }, [savedAt])
  return (
    <header className="h-12 bg-stone-900 border-b border-stone-700 flex items-center gap-2 sm:gap-4 px-2 sm:px-4 shrink-0 z-10 overflow-x-auto scrollbar-hide">

      {/* Logo */}
      <Link href="/admin" className="flex items-center gap-2 shrink-0">
        <div className="w-6 h-6 bg-brand-600 rounded-lg flex items-center justify-center">
          <Leaf size={13} className="text-white" />
        </div>
        <span className="text-xs font-bold text-white hidden sm:block">Builder</span>
      </Link>

      <div className="w-px h-5 bg-stone-700 shrink-0" />

      {/* Page name */}
      <div className="hidden md:flex items-center gap-2 shrink-0">
        <div className="bg-stone-800 border border-stone-600 rounded-lg px-3 py-1 flex items-center gap-2">
          <span className="text-xs text-stone-300 font-medium">Your Homestay</span>
          <span className="text-[10px] text-stone-500 bg-stone-700 px-1.5 py-0.5 rounded-md">{blockCount} sections</span>
        </div>
      </div>

      {/* History */}
      <div className="hidden sm:flex items-center gap-1 shrink-0">
        <button className="w-7 h-7 flex items-center justify-center rounded-lg text-stone-400 hover:text-white hover:bg-stone-700 transition-colors">
          <Undo2 size={13} />
        </button>
        <button className="w-7 h-7 flex items-center justify-center rounded-lg text-stone-400 hover:text-white hover:bg-stone-700 transition-colors">
          <Redo2 size={13} />
        </button>
      </div>

      {/* Spacer */}
      <div className="flex-1 min-w-2" />

      {/* Viewport toggle */}
      <div className="hidden sm:flex items-center bg-stone-800 rounded-lg p-0.5 gap-0.5 shrink-0">
        {(['desktop', 'mobile'] as const).map((v) => (
          <button
            key={v}
            onClick={() => onViewportChange(v)}
            className={`w-7 h-7 flex items-center justify-center rounded-md transition-all ${
              viewport === v
                ? 'bg-stone-600 text-white'
                : 'text-stone-500 hover:text-stone-300'
            }`}
          >
            {v === 'desktop' ? <Monitor size={13} /> : <Smartphone size={13} />}
          </button>
        ))}
      </div>

      {/* Preview toggle */}
      <button
        onClick={onTogglePreview}
        className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 ${
          previewMode
            ? 'bg-brand-600 text-white'
            : 'bg-stone-700 text-stone-300 hover:bg-stone-600 hover:text-white'
        }`}
      >
        {previewMode ? <EyeOff size={12} /> : <Eye size={12} />}
        <span className="hidden sm:inline">{previewMode ? 'Edit' : 'Preview'}</span>
      </button>

      {/* SEO: Google preview and checks, with the score */}
      {onSeo && (
        <button
          onClick={onSeo}
          title="SEO: how this page shows in Google"
          className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-700 hover:bg-stone-600 text-stone-200 transition-colors shadow-sm shrink-0"
        >
          <Search size={12} />
          <span className="hidden sm:inline">SEO</span>
          {seoScore !== undefined && (
            <span className={`px-1.5 py-px rounded-md text-[10px] font-bold text-white tabular-nums ${SCORE_BADGE[scoreStatus(seoScore)]}`}>
              {seoScore}
            </span>
          )}
        </button>
      )}

      {/* What the host wrote in the Google Form */}
      {onAnswers && (
        <button
          onClick={onAnswers}
          aria-pressed={!!answersOpen}
          title="What the host wrote in the Google Form"
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-sm shrink-0 ${
            answersOpen ? 'bg-brand-600 text-white' : 'bg-stone-700 hover:bg-stone-600 text-stone-200'
          }`}
        >
          <ClipboardList size={12} />
          <span className="hidden sm:inline">Answers</span>
        </button>
      )}

      {/* Save error indicator */}
      {saveError && (
        <span className="hidden sm:flex items-center gap-1 text-[10px] text-rose-300 shrink-0">
          <AlertCircle size={11} /> {saveError}
        </span>
      )}

      {/* Save Draft */}
      <button
        onClick={onSave}
        disabled={saving}
        className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shadow-sm shrink-0 disabled:opacity-60 ${
          justSaved
            ? 'bg-emerald-600 text-white'
            : 'bg-brand-600 hover:bg-brand-500 text-white'
        }`}
      >
        {saving ? <Loader2 size={12} className="animate-spin" /> : justSaved ? <Check size={12} /> : <Save size={12} />}
        <span className="hidden sm:inline">{saving ? 'Saving…' : justSaved ? 'Saved!' : 'Save Draft'}</span>
      </button>

      <button
        onClick={onSharePreview}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-stone-700 hover:bg-stone-600 text-stone-200 transition-colors shadow-sm shrink-0"
      >
        <Share2 size={12} />
        <span className="hidden sm:inline">Share Preview</span>
      </button>

      <button
        onClick={onPublish}
        className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-white transition-colors shadow-sm shrink-0"
      >
        Publish
      </button>
    </header>
  )
}
