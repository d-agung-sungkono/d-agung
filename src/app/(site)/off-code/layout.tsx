import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Off Code',
  description: 'Movement, memory, and places visited by D. Agung Sungkono across Indonesia and beyond.',
  alternates: { canonical: '/off-code' },
  openGraph: { title: 'Off Code | D. Agung Sungkono', description: 'Movement, memory, and places visited across Indonesia and beyond.', url: '/off-code' },
}

export default function OffCodeLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children
}
