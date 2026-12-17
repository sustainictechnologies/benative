import nodemailer from 'nodemailer'
import { createAdminClient } from '@/lib/supabase/admin'
import { SITE_URL } from '@/lib/site'

// Emails about a new review: the homestay's host (the account linked in Admin → Homestays) and a copy
// to BeNative support. Kept out of the 'use server' actions file so a browser can't call it directly;
// only submitReview does, after the review is saved. Never throws: a failed email doesn't undo the review.

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
})

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL ?? process.env.GMAIL_USER!

const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating)
const firstWord = (name: string | null | undefined) => name?.trim().split(/\s+/)[0] || ''

export async function emailNewReview(review: {
  homestayId: string
  reviewerId: string
  rating: number
  comment: string
}): Promise<void> {
  try {
    const admin = createAdminClient()

    const [{ data: homestay }, { data: reviewer }] = await Promise.all([
      admin.from('homestays').select('title, slug, host_name, host_user_id').eq('id', review.homestayId).single(),
      admin.from('profiles').select('full_name').eq('id', review.reviewerId).maybeSingle(),
    ])
    if (!homestay) return

    let hostEmail: string | undefined
    if (homestay.host_user_id) {
      const { data } = await admin.auth.admin.getUserById(homestay.host_user_id)
      hostEmail = data.user?.email ?? undefined
    }

    const pageUrl  = `${SITE_URL}/homestays/${homestay.slug}`
    const guest    = reviewer?.full_name?.trim() || 'A guest'
    const ratingLn = `${stars(review.rating)}  (${review.rating} out of 5)`

    const mails: Promise<unknown>[] = []

    if (hostEmail) {
      mails.push(transporter.sendMail({
        from:    `"BeNative" <${process.env.GMAIL_USER}>`,
        to:      hostEmail,
        subject: `New review for ${homestay.title}: ${review.rating} out of 5`,
        text: [
          `Hi ${firstWord(homestay.host_name) || 'there'},`,
          ``,
          `${firstWord(guest) || guest} just left a review for ${homestay.title} on BeNative.`,
          ``,
          `Rating: ${ratingLn}`,
          ``,
          `"${review.comment}"`,
          ``,
          `To reply, open your homestay page and sign in with this email. A "Reply as host" button`,
          `shows under the review, only for you, and your reply appears there for everyone:`,
          pageUrl,
          ``,
          `You can also reply from your Host Dashboard:`,
          `${SITE_URL}/host/dashboard`,
          ``,
          `Warm regards,`,
          `The BeNative Team`,
        ].join('\n'),
      }))
    }

    if (SUPPORT_EMAIL && SUPPORT_EMAIL.toLowerCase() !== hostEmail?.toLowerCase()) {
      mails.push(transporter.sendMail({
        from:    `"BeNative Reviews" <${process.env.GMAIL_USER}>`,
        to:      SUPPORT_EMAIL,
        subject: `New review: ${homestay.title} (${review.rating} out of 5)`,
        text: [
          `A new review was posted on BeNative.`,
          ``,
          `Homestay : ${homestay.title}`,
          `Page     : ${pageUrl}`,
          `Guest    : ${guest}`,
          `Rating   : ${ratingLn}`,
          ``,
          `"${review.comment}"`,
          ``,
          hostEmail
            ? `The host was emailed at ${hostEmail}.`
            : `No host was emailed: this homestay has no host account linked (Admin → Homestays → Link host).`,
          ``,
          `To remove a review: ${SITE_URL}/admin/reviews`,
        ].join('\n'),
      }))
    }

    const results = await Promise.allSettled(mails)
    for (const r of results) {
      if (r.status === 'rejected') console.error('Review email failed:', r.reason instanceof Error ? r.reason.message : r.reason)
    }
  } catch (e) {
    console.error('Review email failed:', e instanceof Error ? e.message : e)
  }
}
