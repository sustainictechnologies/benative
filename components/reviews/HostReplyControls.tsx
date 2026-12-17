'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Home, Send, Pencil, Trash2, X, Check } from 'lucide-react'
import { submitHostReply, deleteHostReply } from '@/lib/actions/reviews'

// Under each review on the homestay page, only for that homestay's own host: ReviewSection checks who is
// signed in on the server, and submitHostReply / deleteHostReply check it again before saving.

interface Props {
  reviewId: string
  reply: string | null
  replyAt: string | null
  slug: string
}

export default function HostReplyControls({ reviewId, reply, replyAt, slug }: Props) {
  const router = useRouter()
  const [mode, setMode]     = useState<'view' | 'write' | 'confirmDel'>('view')
  const [text, setText]     = useState(reply ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError]   = useState('')

  async function save() {
    setSaving(true)
    setError('')
    const res = await submitHostReply(reviewId, text, slug)
    setSaving(false)
    if (res.error) { setError(res.error); return }
    setMode('view')
    router.refresh()
  }

  async function remove() {
    setSaving(true)
    setError('')
    const res = await deleteHostReply(reviewId, slug)
    setSaving(false)
    if (res.error) { setError(res.error); return }
    setMode('view')
    router.refresh()
  }

  if (mode === 'write') {
    return (
      <div className="ml-11 mt-3 space-y-2">
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Write your reply to this guest…"
          rows={4}
          maxLength={2000}
          autoFocus
          className="w-full text-sm border border-stone-200 rounded-xl px-3 py-2.5 focus:outline-none focus:border-brand-400 text-stone-700 placeholder:text-stone-400 resize-y"
        />
        {error && <p className="text-xs text-rose-500">{error}</p>}
        <div className="flex gap-2">
          <button
            onClick={() => { setMode('view'); setError('') }}
            disabled={saving}
            className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving || !text.trim()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving
              ? <span className="w-3 h-3 border border-white/40 border-t-white rounded-full animate-spin" />
              : <Send size={11} />
            }
            {reply ? 'Update reply' : 'Post reply'}
          </button>
        </div>
      </div>
    )
  }

  if (!reply) {
    return (
      <div className="ml-11 mt-3">
        <button
          onClick={() => { setText(''); setMode('write') }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-brand-200 bg-brand-50 hover:bg-brand-100 text-xs font-semibold text-brand-700 transition-colors"
        >
          <Send size={11} /> Reply as host
        </button>
      </div>
    )
  }

  return (
    <div className="ml-11 mt-3 pl-3 border-l-2 border-brand-200 space-y-0.5">
      <p className="flex items-center gap-1 text-xs font-semibold text-brand-700">
        <Home size={11} /> Host reply
      </p>
      <p className="text-sm text-stone-600 leading-relaxed">{reply}</p>
      {replyAt && (
        <p className="text-[10px] text-stone-400">
          {new Date(replyAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
      )}

      {mode === 'confirmDel' ? (
        <div className="flex items-center gap-3 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 mt-1.5">
          <span className="text-xs text-rose-700 font-medium flex-1">Delete your reply?</span>
          <button
            onClick={remove}
            disabled={saving}
            className="flex items-center gap-1 text-xs font-bold text-white bg-rose-500 hover:bg-rose-600 px-2.5 py-1 rounded-lg transition-colors disabled:opacity-50"
          >
            <Check size={11} /> Yes, delete
          </button>
          <button onClick={() => setMode('view')} disabled={saving} aria-label="Keep reply" className="text-rose-400 hover:text-rose-600">
            <X size={14} />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={() => { setText(reply); setMode('write') }}
            className="flex items-center gap-1 text-xs text-stone-500 hover:text-brand-600 transition-colors"
          >
            <Pencil size={11} /> Edit
          </button>
          <button
            onClick={() => setMode('confirmDel')}
            className="flex items-center gap-1 text-xs text-stone-500 hover:text-rose-500 transition-colors"
          >
            <Trash2 size={11} /> Delete
          </button>
        </div>
      )}
      {error && <p className="text-xs text-rose-500 pt-1">{error}</p>}
    </div>
  )
}
