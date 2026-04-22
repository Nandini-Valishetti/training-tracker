'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import AuthShell from '@/components/AuthShell'
import { Role } from '@/types'

type CurrentUser = {
  role: Role
}

export default function RegisterPage() {
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadUser = async () => {
      try {
        const response = await api.get('/auth/me')
        setCurrentUser(response.data.user as CurrentUser)
      } catch {
        setCurrentUser(null)
      } finally {
        setLoading(false)
      }
    }

    void loadUser()
  }, [])

  return (
    <AuthShell
      eyebrow="HR Onboarding"
      title="Create employees with an invite link"
      description="Employee account creation now starts from the HR profile management screen so the system can send a secure setup link and activate the profile only after password setup is complete."
      footer={
        <p className="text-sm text-slate-600">
          Need to sign in first?{' '}
          <Link href="/login" className="font-semibold text-sky-700 hover:text-sky-800">
            Go to login
          </Link>
        </p>
      }
    >
      <div className="space-y-6">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600">
            Checking access...
          </div>
        ) : currentUser?.role === 'HR' ? (
          <>
            <div className="rounded-3xl border border-emerald-100 bg-emerald-50 px-5 py-5">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
                Recommended flow
              </p>
              <ol className="mt-3 space-y-3 text-sm leading-7 text-emerald-950">
                <li>1. HR creates the employee from the Profiles screen.</li>
                <li>2. The system emails a token-based setup link.</li>
                <li>3. The employee sets their password and profile details.</li>
                <li>4. The profile becomes active on the dashboard.</li>
              </ol>
            </div>

            <Link
              href="/profiles"
              className="inline-flex w-full justify-center rounded-2xl bg-emerald-600 px-5 py-3 font-semibold text-white transition hover:bg-emerald-700"
            >
              Open HR Profile Management
            </Link>
          </>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-4 text-sm text-amber-900">
              Only HR can create employee accounts. Sign in as HR, then use the Profiles page to
              create an invite and send the setup link.
            </div>
            <Link
              href="/login"
              className="inline-flex w-full justify-center rounded-2xl bg-[#10213a] px-5 py-3 font-semibold text-white transition hover:bg-[#183257]"
            >
              Sign in
            </Link>
          </div>
        )}
      </div>
    </AuthShell>
  )
}
