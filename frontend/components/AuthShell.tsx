import Link from 'next/link'
import type { ReactNode } from 'react'

type AuthShellProps = {
  eyebrow: string
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}

export default function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer
}: AuthShellProps) {
  return (
    <main className="min-h-screen bg-[linear-gradient(135deg,#f6fbff_0%,#ecf4ff_35%,#eef8f2_100%)] px-4 py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative overflow-hidden rounded-[2rem] bg-[#10213a] p-8 text-white shadow-[0_30px_80px_rgba(16,33,58,0.35)] lg:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(118,200,255,0.32),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(91,214,158,0.22),transparent_30%)]" />
          <div className="relative z-10 flex h-full flex-col justify-between gap-8">
            <div>
              <p className="inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-100">
                {eyebrow}
              </p>
              <h1 className="mt-6 max-w-xl text-4xl font-black tracking-tight text-white sm:text-5xl">
                {title}
              </h1>
              <p className="mt-6 max-w-lg text-base leading-8 text-slate-200">
                {description}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/12 bg-white/8 p-5 backdrop-blur-sm">
                <p className="text-sm text-slate-200">MFA security</p>
                <p className="mt-2 text-lg font-semibold text-white">Google Authenticator codes</p>
              </div>
              <div className="rounded-2xl border border-white/12 bg-white/8 p-5 backdrop-blur-sm">
                <p className="text-sm text-slate-200">Role workflows</p>
                <p className="mt-2 text-lg font-semibold text-white">HR, Lead, Senior, Junior</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-slate-200">
              <Link href="/" className="rounded-full border border-white/20 px-4 py-2 hover:bg-white/10">
                Back to home
              </Link>
              <Link href="/dashboard" className="rounded-full border border-white/20 px-4 py-2 hover:bg-white/10">
                Open dashboard
              </Link>
            </div>
          </div>
        </section>

        <section className="flex items-center">
          <div className="w-full rounded-[2rem] border border-slate-200/80 bg-white/90 p-6 shadow-[0_24px_60px_rgba(17,24,39,0.08)] backdrop-blur lg:p-10">
            {children}
            {footer ? <div className="mt-6 border-t border-slate-200 pt-5">{footer}</div> : null}
          </div>
        </section>
      </div>
    </main>
  )
}
