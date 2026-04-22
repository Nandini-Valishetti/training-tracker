'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api'
import { clearTabAuthToken, getApiErrorMessage, setTabAuthToken } from '@/lib/auth'
import AuthShell from '@/components/AuthShell'

function LoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') ?? '')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'credentials' | 'totp'>('credentials')
  const [mfaSetupRequired, setMfaSetupRequired] = useState(false)
  const [setupKey, setSetupKey] = useState('')
  const [otpauthUrl, setOtpauthUrl] = useState('')
  const [message, setMessage] = useState(
    searchParams.get('setup') === 'complete'
      ? 'Profile activated. Sign in with your new password, then set up Google Authenticator.'
      : ''
  )
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    setLoading(true)
    try {
      clearTabAuthToken()
      const response = await api.post('/auth/login', { email, password })
      setMfaSetupRequired(Boolean(response.data.mfaSetupRequired))
      setSetupKey(response.data.setupKey ?? '')
      setOtpauthUrl(response.data.otpauthUrl ?? '')
      setMessage(response.data.message ?? 'Password verified. Enter your authenticator code.')
      setStep('totp')
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Login failed. Check your email and password.'))
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyTotp = async () => {
    setLoading(true)
    try {
      const response = await api.post('/auth/verify-totp', { email, code })
      if (response.data.token) {
        setTabAuthToken(response.data.token)
      }
      setMessage('Login successful')
      router.push('/dashboard')
      router.refresh()
    } catch (error) {
      setMessage(getApiErrorMessage(error, 'Authenticator verification failed. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const handleBackToPassword = () => {
    setStep('credentials')
    setCode('')
    setMfaSetupRequired(false)
    setSetupKey('')
    setOtpauthUrl('')
    setMessage('')
  }

  return (
    <AuthShell
      eyebrow="Mail Secure Access"
      title="Sign in with password and Google Authenticator"
      description="Your login uses two steps. First verify your password, then enter the current code from Google Authenticator or another TOTP app."
      footer={
        <p className="text-sm text-slate-600">
          Need an account?{' '}
          <Link href="/register" className="font-semibold text-sky-700 hover:text-sky-800">
            Create one here
          </Link>
        </p>
      }
    >
      <div className="space-y-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-sky-700">
            {step === 'credentials' ? 'Step 1 of 2' : 'Step 2 of 2'}
          </p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            {step === 'credentials' ? 'Welcome back' : 'Authenticator code'}
          </h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            {step === 'credentials'
              ? 'Use your Training Tracker account credentials to continue.'
              : mfaSetupRequired
                ? 'Open Google Authenticator, add a setup key, then enter the 6-digit code it generates.'
                : 'Enter the 6-digit code from Google Authenticator.'}
          </p>
        </div>

        {step === 'credentials' ? (
          <div className="space-y-4">
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              suppressHydrationWarning
            />
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              suppressHydrationWarning
            />
            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full rounded-2xl bg-[#10213a] px-5 py-3 font-semibold text-white transition hover:bg-[#183257] disabled:opacity-60"
              suppressHydrationWarning
            >
              {loading ? 'Checking...' : 'Continue'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {mfaSetupRequired ? (
              <div className="space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-4 text-sm text-emerald-950">
                <p className="font-semibold">First-time authenticator setup</p>
                <p>
                  In Google Authenticator, choose Add code, then Enter setup key. Use your email
                  as the account name and paste this setup key:
                </p>
                <code className="block break-all rounded-xl bg-white px-3 py-2 font-mono text-emerald-900">
                  {setupKey}
                </code>
                {otpauthUrl ? (
                  <details>
                    <summary className="cursor-pointer font-semibold">Show otpauth URI</summary>
                    <code className="mt-2 block break-all rounded-xl bg-white px-3 py-2 font-mono text-emerald-900">
                      {otpauthUrl}
                    </code>
                  </details>
                ) : null}
              </div>
            ) : null}
            <input
              inputMode="numeric"
              maxLength={6}
              placeholder="Enter 6-digit authenticator code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              suppressHydrationWarning
            />
            <button
              onClick={handleVerifyTotp}
              disabled={loading}
              className="w-full rounded-2xl bg-[#10213a] px-5 py-3 font-semibold text-white transition hover:bg-[#183257] disabled:opacity-60"
              suppressHydrationWarning
            >
              {loading ? 'Verifying...' : 'Verify Authenticator Code'}
            </button>
            <button
              onClick={handleBackToPassword}
              disabled={loading}
              className="w-full rounded-2xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              suppressHydrationWarning
            >
              Back to password
            </button>
          </div>
        )}

        {message ? (
          <div className="rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">
            {message}
          </div>
        ) : null}
      </div>
    </AuthShell>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-700">Loading login...</div>}>
      <LoginContent />
    </Suspense>
  )
}
