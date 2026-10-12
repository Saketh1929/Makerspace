import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { Analytics } from '@vercel/analytics/next'
import { AuthProvider } from '@/lib/auth/auth-context'
import { RouteGuard } from '@/components/auth/route-guard'
import { RequestsProvider } from '@/components/requests/requests-context'
import { EventsProvider } from '@/components/events/events-context'
import { AppDataProvider } from '@/lib/app-data-context'
import { DamageProvider } from '@/components/damage/damage-context'
import { Toaster } from '@/components/ui/toaster'
import './globals.css'

const geist = localFont({
  src: './fonts/geist-latin.woff2',
  variable: '--font-geist-sans',
  display: 'swap',
});

const geistMono = localFont({
  src: './fonts/geist-mono-latin.woff2',
  variable: '--font-geist-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GITAM Makerspace | Build. Prototype. Innovate.',
  description: 'Empowering students, researchers and innovators through advanced makerspace facilities, collaborative projects, engineering excellence and product development.',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="bg-background" suppressHydrationWarning>
      <body className={`${geist.variable} ${geistMono.variable} font-sans antialiased`} suppressHydrationWarning>
        <AuthProvider>
          <AppDataProvider>
            <RequestsProvider>
              <EventsProvider>
                <DamageProvider>
                  <RouteGuard>{children}</RouteGuard>
                </DamageProvider>
              </EventsProvider>
            </RequestsProvider>
          </AppDataProvider>
        </AuthProvider>
        <Toaster />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
