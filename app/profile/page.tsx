import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ProfileForm from './_components/ProfileForm'
import type { Metadata } from 'next'
import { NO_INDEX } from '@/lib/site'

export const metadata: Metadata = {
  title: 'My Profile · BeNative',
  robots: NO_INDEX,
}

export default async function ProfilePage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, avatar_url, phone, birth_date')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-[#f8f7f2]">
      <div className="max-w-2xl mx-auto px-4 py-12 space-y-6">

        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Profile</h1>
          <p className="text-sm text-stone-400 mt-1">Manage your account details and preferences</p>
        </div>

        {/* Profile edit card */}
        <ProfileForm
          userId={user.id}
          email={user.email ?? ''}
          initialName={profile?.full_name ?? ''}
          initialAvatarUrl={profile?.avatar_url ?? null}
          initialPhone={profile?.phone ?? null}
          initialBirthDate={profile?.birth_date ?? null}
        />

      </div>
    </div>
  )
}
