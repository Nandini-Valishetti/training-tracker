import Link from 'next/link'

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[linear-gradient(140deg,#f4fbff_0%,#edf5ff_30%,#eef8f4_100%)] px-6 py-10">
      <div className="mx-auto max-w-7xl">
        <section className="relative overflow-hidden rounded-[2.25rem] border border-white/70 bg-white/65 px-8 py-10 shadow-[0_40px_100px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:px-12 lg:py-14">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(93,173,255,0.24),transparent_24%),radial-gradient(circle_at_bottom_right,rgba(54,215,183,0.18),transparent_28%)]" />
          <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
            <section>
              <p className="inline-flex rounded-full bg-[#10213a] px-4 py-2 text-sm font-semibold uppercase tracking-[0.18em] text-white">
                Mail Training Console
              </p>
              <h1 className="mt-6 max-w-3xl text-5xl font-black tracking-tight text-slate-950 sm:text-6xl">
                Secure profile training tracker with authenticator MFA
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
                Run developer onboarding, training status, task reviews, feedback visibility,
                notifications, and audit history from one role-aware workspace with Google Authenticator sign-in.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                <Link href="/login" className="rounded-full bg-[#10213a] px-7 py-3.5 font-semibold text-white shadow-lg shadow-slate-300 transition hover:bg-[#183257]">
                  Login with MFA
                </Link>
                <Link href="/register" className="rounded-full border border-slate-300 bg-white px-7 py-3.5 font-semibold text-slate-900 transition hover:border-sky-300 hover:bg-sky-50">
                  HR Invite Flow
                </Link>
                <Link href="/setup-profile" className="rounded-full border border-emerald-200 bg-emerald-50 px-7 py-3.5 font-semibold text-emerald-900 transition hover:bg-emerald-100">
                  Complete Profile
                </Link>
              </div>
            </section>

            <section className="grid gap-4">
              <div className="rounded-[1.75rem] bg-[#10213a] p-6 text-white shadow-xl">
                <h2 className="text-xl font-bold">What this app includes</h2>
                <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-200">
                  <li>Google Authenticator MFA for every login</li>
                  <li>Docker-backed PostgreSQL persistence</li>
                  <li>Role-based HR, Lead, Senior, and Junior views</li>
                  <li>Task assignment, feedback, notifications, and audit logs</li>
                </ul>
              </div>

              <div className="rounded-[1.75rem] bg-white p-6 shadow-xl">
                <h2 className="text-xl font-bold text-slate-950">Starter account</h2>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  The backend can seed an HR user automatically when Docker starts, so your admin
                  account is available right away after migrations run.
                </p>
              </div>

              <div className="rounded-[1.75rem] bg-emerald-50 p-6 shadow-xl">
                <h2 className="text-xl font-bold text-emerald-950">Recommended flow</h2>
                <ol className="mt-3 space-y-2 text-sm leading-7 text-emerald-900">
                  <li>1. HR signs in and opens Profiles.</li>
                  <li>2. HR creates an employee invite with email and role.</li>
                  <li>3. The employee opens the setup link, creates a password, and fills profile details.</li>
                  <li>4. The activated profile appears across the dashboard, tasks, feedback, and audit flows.</li>
                </ol>
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  )
}
