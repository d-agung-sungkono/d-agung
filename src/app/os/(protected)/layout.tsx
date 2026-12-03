import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { MantineProvider } from '@mantine/core'

import OsHeader from '@/components/os/os-header'
import OsSidebar from '@/components/os/os-sidebar'
import styles from '@/components/os/os-shell.module.css'
import { getOsSession } from '@/lib/os-auth'

export const metadata: Metadata = {
  title: 'Agung OS',
}

type OsLayoutProps = {
  children: ReactNode
}

export default async function OsLayout({ children }: OsLayoutProps) {
  const session = await getOsSession()

  if (!session) {
    redirect('/os/login')
  }

  return (
    <MantineProvider theme={{ primaryColor: 'dark' }}>
      <div className={`${styles.shell} ${styles.structuredShell}`}>
        <OsHeader />
        <OsSidebar />
        <main className={styles.main}>
          <div className={styles.content}>{children}</div>
        </main>
      </div>
    </MantineProvider>
  )
}
