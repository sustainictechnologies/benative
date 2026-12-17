import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import ReviewList from './ReviewList'
import ReviewForm from './ReviewForm'
import type { ReviewWithProfile } from '@/types/blocks.types'
import { Star } from 'lucide-react'

interface Props {
  homestayId: string
  slug: string
}

export default async function ReviewSection({ homestayId, slug }: Props) {
  const supabase = createClient()
  const admin = createAdminClient()

  // Reviews are read on the server with the private key: visitors can't read other people's profiles,
  // and reviews show the reviewer's name (privacy policy). Only the name is read from the profile.
  const [{ data: { user } }, { data: reviews }, { data: homestay }] = await Promise.all([
    supabase.auth.getUser(),
    admin
      .from('reviews')
      .select('id, rating, comment, created_at, host_reply, host_reply_at, profiles ( full_name )')
      .eq('homestay_id', homestayId)
      .order('created_at', { ascending: false }),
    admin.from('homestays').select('host_user_id').eq('id', homestayId).maybeSingle(),
  ])

  // The homestay's own host (linked in Admin → Homestays) replies to reviews instead of writing one.
  // Only this yes/no reaches the page, never the linked account.
  const isHost = !!user && homestay?.host_user_id === user.id

  const reviewList: ReviewWithProfile[] = (reviews ?? []) as any

  const avgRating =
    reviewList.length > 0
      ? reviewList.reduce((sum, r) => sum + r.rating, 0) / reviewList.length
      : null

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold text-stone-900">Community Reviews</h2>
        {avgRating !== null && (
          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            <span className="text-sm font-semibold text-amber-800">
              {avgRating.toFixed(1)}
            </span>
            <span className="text-xs text-amber-600">
              ({reviewList.length} {reviewList.length === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}
      </div>

      {isHost ? (
        <div className="bg-brand-50 border border-brand-200 rounded-2xl p-5 text-sm text-brand-800">
          You&apos;re the host of this homestay, so you can&apos;t review it. Use the Reply button under a guest&apos;s review to answer them.
        </div>
      ) : (
        <ReviewForm homestayId={homestayId} slug={slug} user={user} />
      )}

      {reviewList.length === 0 ? (
        <p className="text-sm text-stone-400 italic">
          {isHost ? 'No reviews yet. When guests review your homestay, you can reply here.' : 'No reviews yet. Be the first to share your experience.'}
        </p>
      ) : (
        <ReviewList reviews={reviewList} hostSlug={isHost ? slug : undefined} />
      )}
    </section>
  )
}