'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api'
import { getApiErrorMessage } from '@/lib/auth'
import AuthShell from '@/components/AuthShell'

function SetupProfileContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const [githubUrl, setGithubUrl] = useState('')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [skills, setSkills] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [password, setPassword] = useState('')
  const [inviteMeta, setInviteMeta] = useState<{ name: string; email: string; role: string } | null>(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const loadInvite = async () => {
      if (!token) {
        return
      }

      try {
        const response = await api.get(`/profile/invite/${token}`)
        setInviteMeta(response.data)
      } catch (error) {
        setMessage(getApiErrorMessage(error, 'Invite link is invalid or expired.'))
      }
    }

    void loadInvite()
  }, [token])

  const handleSubmit = async () => {
    if (token && password.length < 6) {
      setMessage('Password must be at least 6 characters long.')
      return
    }

    setLoading(true)
    try {
      const payload = {
        githubUrl,
        linkedinUrl,
        photoUrl,
        skills: skills
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      }

      if (token) {
        await api.post('/profile/complete-invite', {
          token,
          password,
          ...payload
        })
      } else {
        await api.post('/profile/setup', payload)
      }

      setMessage('Profile setup submitted successfully')
      router.replace(
        token
          ? `/login?email=${encodeURIComponent(inviteMeta?.email ?? '')}&setup=complete`
          : '/dashboard'
      )
      router.refresh()
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Profile setup failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Profile Completion"
      title="Finish your training profile"
      description="Add your public links, skills, and profile image to complete the onboarding part of your training tracker account."
    >
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-violet-700">
            Complete setup
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            Tell the team who you are
          </h2>
          {inviteMeta ? (
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Invite for {inviteMeta.name} | {inviteMeta.email} |{' '}
              {inviteMeta.role.replace('_', ' ')}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          {token ? (
            <input
              type="password"
              placeholder="Create your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              suppressHydrationWarning
            />
          ) : null}
          <input
            placeholder="GitHub URL"
            value={githubUrl}
            onChange={(event) => setGithubUrl(event.target.value)}
            suppressHydrationWarning
          />
          <input
            placeholder="LinkedIn URL"
            value={linkedinUrl}
            onChange={(event) => setLinkedinUrl(event.target.value)}
            suppressHydrationWarning
          />
          <input
            placeholder="Skills (comma separated)"
            value={skills}
            onChange={(event) => setSkills(event.target.value)}
            suppressHydrationWarning
          />
          <input
            placeholder="Profile photo URL"
            value={photoUrl}
            onChange={(event) => setPhotoUrl(event.target.value)}
            suppressHydrationWarning
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full rounded-2xl bg-violet-600 px-5 py-3 font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
          suppressHydrationWarning
        >
          {loading ? 'Saving profile...' : token ? 'Activate profile' : 'Save profile'}
        </button>

        {message ? (
          <div className="rounded-2xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm text-violet-900">
            {message}
          </div>
        ) : null}
      </div>
    </AuthShell>
  )
}

export default function SetupProfilePage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-700">Loading setup...</div>}>
      <SetupProfileContent />
    </Suspense>
  )
}
