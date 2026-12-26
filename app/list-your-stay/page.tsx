import { pageMetadata, HOST_FORM_URL } from '@/lib/site'
import { Home, HeartHandshake, Phone, Leaf, ExternalLink } from 'lucide-react'

export const metadata = pageMetadata({
  title: 'List Your Homestay · BeNative',
  description: 'Register your homestay on BeNative. Connect with conscious travelers across India. Zero commission, direct contact.',
  path: '/list-your-stay',
})

const perks = [
  { icon: Leaf,        title: 'Zero Commission',   body: 'BeNative never takes a cut. 100% of what guests pay goes directly to you.' },
  { icon: Phone,       title: 'Direct Contact',    body: 'Guests call or WhatsApp you directly. No middleman, no chatbot.' },
  { icon: HeartHandshake, title: 'We Get to Know You', body: 'We call you, understand the stay and experiences you offer, and list your home only with your consent.' },
  { icon: Home,        title: 'Your Own Page',     body: 'A beautiful dedicated page for your homestay, photos, and story.' },
]

export default function ListYourStayPage() {
  return (
    <div className="min-h-screen bg-stone-50">

      {/* Hero */}
      <section className="bg-white border-b border-stone-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20 text-center">
          <div className="inline-flex items-center gap-2 bg-brand-50 text-brand-700 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
            <Home size={12} /> For Host Families
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-stone-900 leading-tight mb-4">
            Your home has a story<br />
            Let the right travelers <br />
            <span className="text-brand-600"> discover it.</span>
          </h1>
          <p className="text-lg text-stone-500 leading-relaxed max-w-xl mx-auto">
            Join India's slow-travel community and welcome guests who value authenticity, local culture, and meaningful experiences.
          </p>
        </div>
      </section>

      {/* Perks */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {perks.map(({ icon: Icon, title, body }) => (
            <div key={title} className="bg-white rounded-2xl p-5 border border-stone-100 shadow-card">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center shrink-0">
                  <Icon size={18} className="text-brand-600" />
                </div>
                <h3 className="font-semibold text-stone-900 text-sm">{title}</h3>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Applying: the host form (Google Form) is the one way in */}
      <section className="max-w-2xl mx-auto px-4 sm:px-6 pb-20">
        <div className="bg-white rounded-3xl border border-stone-100 shadow-card p-8 sm:p-10 text-center">
          <h2 className="text-2xl font-bold text-stone-900 mb-1">Register your homestay</h2>
          <p className="text-stone-500 text-sm mb-8">Fill in our host form and we&apos;ll get in touch within 48 hours.</p>
          <a
            href={HOST_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto bg-brand-700 hover:bg-brand-800 text-white font-semibold px-8 py-3.5 rounded-xl transition-colors"
          >
            Fill in the host form
            <ExternalLink size={16} aria-hidden />
          </a>
          <p className="text-xs text-stone-400 mt-3">Opens in a new tab</p>
        </div>
      </section>

    </div>
  )
}
