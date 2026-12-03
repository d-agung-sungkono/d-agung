import type { ReactNode } from 'react'
import type { Metadata } from 'next'

import ClosingPane from '@/components/common/ClosingPane'

type SiteLayoutProps = {
  children: ReactNode
}

export const metadata: Metadata = {
  title: {
    default: 'D. Agung Sungkono — Software Engineer',
    template: '%s | D. Agung Sungkono',
  },
  description: 'D. Agung Sungkono builds modular software systems, operational platforms, and products designed to stay useful under real-world pressure.',
  alternates: { canonical: '/' },
  keywords: ['D. Agung Sungkono', 'software engineer', 'systems architecture', 'operational platforms'],
  authors: [{ name: 'D. Agung Sungkono' }],
  creator: 'D. Agung Sungkono',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'D. Agung Sungkono',
    title: 'D. Agung Sungkono — Software Engineer',
    description: 'Modular software systems, operational platforms, and products built for real-world use.',
    images: [{ url: '/agung-portrait.jpg', width: 2016, height: 4480, alt: 'D. Agung Sungkono, software engineer' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'D. Agung Sungkono — Software Engineer',
    description: 'Modular software systems, operational platforms, and products built for real-world use.',
    images: ['/agung-portrait.jpg'],
  },
}

export default function SiteLayout({ children }: SiteLayoutProps) {
  return (
    <>
      {children}
      <ClosingPane />
    </>
  )
}
