import Link from 'next/link'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { FAQ_GROUPS } from '@/lib/faqs'

// The questions people ask first ("Is it a booking site? Is there a fee?"), answered on the homepage.
// The wording lives in lib/faqs.ts, shared with the FAQ page, so both always say the same thing:
// a question marked onHomepage appears here too.
const HOME_FAQS = FAQ_GROUPS.flatMap(group => group.items.filter(item => item.onHomepage))

export default function HomeFaq() {
  if (HOME_FAQS.length === 0) return null

  return (
    <section className="bg-white px-4 sm:px-6 py-12 sm:py-16">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-bold text-brand-800 mb-6">Common Questions</h2>

        <div className="border-t border-stone-200">
          {HOME_FAQS.map(item => (
            <details key={item.question} className="group border-b border-stone-200">
              <summary className="flex items-start justify-between gap-4 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <h3 className="text-base sm:text-lg font-semibold text-stone-900 leading-snug">{item.question}</h3>
                <ChevronDown size={20} className="shrink-0 mt-1 text-stone-400 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <div className="pb-5 pr-9 text-stone-600 leading-relaxed">
                {item.answer && <p>{item.answer}</p>}
                {item.points && (
                  <ul className="space-y-3">
                    {item.points.map(point => (
                      <li key={point.title}>
                        <p className="font-semibold text-stone-800">{point.title}</p>
                        <p>{point.text}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
          ))}
        </div>

        <Link
          href="/faq"
          className="mt-6 inline-flex items-center gap-2 text-brand-700 font-semibold hover:gap-3 transition-all duration-200"
        >
          See all questions <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  )
}
