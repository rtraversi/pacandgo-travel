import type { Metadata } from 'next'
import { Playfair_Display, Inter } from 'next/font/google'
import './globals.css'
import { THEME_BOOT_SCRIPT } from '@/lib/portalTheme'

const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets: ['latin'],
  display: 'swap',
})

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'PAC and GO Travel', template: '%s | PAC and GO Travel' },
  description: 'Your trusted travel agency for cruises, vacations, and adventures worldwide.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the boot script sets the portal's theme attributes
    // on <html> before React hydrates; only this element's attributes are exempt.
    <html lang="en" className={`${playfair.variable} ${inter.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full antialiased">{children}</body>
    </html>
  )
}
