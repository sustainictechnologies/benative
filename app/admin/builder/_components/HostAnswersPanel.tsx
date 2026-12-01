'use client'

import { useState } from 'react'
import { X, Copy, Check } from 'lucide-react'
import type { HostAnswers } from '@/lib/hostForm'

// Text with its web addresses (the photo folder, the map) as links
function WithLinks({ text }: { text: string }) {
  return (
    <>
      {text.split(/(https?:\/\/\S+)/g).map((part, i) =>
        i % 2 === 1
          ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-brand-700 underline break-all">{part}</a>
          : part)}
    </>
  )
}

// What the host wrote in the Google Form, beside the page while it is built. For the admin only: it is kept in the
// draft, never on the page, and goes when the homestay is published (the form itself keeps the response).
export default function HostAnswersPanel({ answers, onClose }: { answers: HostAnswers; onClose: () => void }) {
  const [copied, setCopied] = useState<number | null>(null)

  const copy = async (i: number, text: string) => {
    try { await navigator.clipboard.writeText(text) } catch { return }
    setCopied(i)
    setTimeout(() => setCopied(c => (c === i ? null : c)), 1500)
  }

  return (
    <aside className="fixed inset-x-0 bottom-0 top-12 z-[210] sm:static sm:z-auto sm:w-80 bg-white border-l border-stone-200 flex flex-col shrink-0 overflow-hidden">
      <div className="px-4 py-3 border-b border-stone-100 bg-stone-50 shrink-0 flex items-start gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-stone-800">Host&apos;s answers</p>
          <p className="text-[10px] text-stone-400">
            From the Google Form, {new Date(answers.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}. Not shown on the page.
          </p>
        </div>
        <button onClick={onClose} title="Close" aria-label="Close the host's answers" className="ml-auto text-stone-400 hover:text-stone-700 transition-colors">
          <X size={16} />
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto divide-y divide-stone-100">
        {answers.answers.map((a, i) => {
          const text = Array.isArray(a.answer) ? a.answer.join(', ') : a.answer
          return (
            <li key={i} className="px-4 py-3">
              <div className="flex items-start gap-2">
                <p className="text-[11px] font-semibold text-stone-500 leading-snug flex-1 min-w-0 line-clamp-3">{a.question}</p>
                {text && (
                  <button onClick={() => copy(i, text)} title="Copy" aria-label="Copy this answer" className="shrink-0 text-stone-300 hover:text-brand-600 transition-colors">
                    {copied === i ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                  </button>
                )}
              </div>
              <p className={`mt-1 text-xs leading-relaxed whitespace-pre-line break-words ${text ? 'text-stone-800' : 'text-stone-300 italic'}`}>
                {text ? <WithLinks text={text} /> : 'No answer'}
              </p>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
