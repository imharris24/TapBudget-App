import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Roboto_Mono } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const robotoMono = Roboto_Mono({ subsets: ['latin'], variable: '--font-roboto-mono' })

export const metadata: Metadata = {
  title: 'TapBudget – Fast, Private Personal Finance Tracker',
  description: 'Track expenses in seconds. Zero cloud, zero ads, zero tracking. Privacy-first budgeting for Android.',
  generator: 'TapBudget · PeachX Technologies',
  metadataBase: new URL('https://tapbudget.app'),
  openGraph: {
    title: 'TapBudget – Money in a tap.',
    description: 'A fast, private personal finance tracker for Android.',
    type: 'website',
    images: ['https://hebbkx1anhila5yf.public.blob.vercel-storage.com/icon-O1KRbiprJDtUKzZd6QSVZEQZ2JsKk0.png'],
  },
  icons: {
    icon: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/icon-O1KRbiprJDtUKzZd6QSVZEQZ2JsKk0.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#F8FAFC',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`bg-background ${inter.variable} ${robotoMono.variable}`}><body className="antialiased">{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
