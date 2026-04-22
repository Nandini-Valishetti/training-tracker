import './globals.css'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Mail',
  description: 'Mail profile training tracker with Google Authenticator MFA'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
