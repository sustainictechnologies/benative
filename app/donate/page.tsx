import { pageMetadata } from '@/lib/site'
import Link from 'next/link'
import { Heart } from 'lucide-react'

export const metadata = pageMetadata({
  title: 'Donate · BeNative',
  description: 'Support BeNative and help build a responsible tourism community for host families and travellers across India.',
  path: '/donate',
})

export default function DonatePage() {
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-stone-200 p-10 text-center space-y-5">
        <div className="w-14 h-14 bg-brand-50 rounded-full flex items-center justify-center mx-auto">
          <Heart size={26} className="text-brand-600" />
        </div>
        <h1 className="text-2xl font-bold text-stone-900">Support Sustainable Traveling</h1>
        <p className="text-stone-500 text-sm leading-relaxed">
          Your contribution helps us build a responsible tourism community for rural host families and conscious travellers across India.
        </p>
        <p className="text-xs text-stone-400 bg-stone-50 rounded-xl px-4 py-3">
          Payment coming soon. Get in touch at{' '}
          <a href="mailto:support.benative@gmail.com" className="text-brand-600 underline">
            support.benative@gmail.com
          </a>
        </p>
        <Link
          href="/"
          className="inline-block text-sm text-stone-500 hover:text-stone-700 transition-colors"
        >
          ← Back to home
        </Link>
      </div>
    </div>
  )
}
