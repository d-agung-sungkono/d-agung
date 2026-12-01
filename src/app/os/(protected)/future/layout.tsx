import type { ReactNode } from 'react'

import styles from '@/components/os/future.module.css'
import FutureTabs from '@/components/os/future-tabs'

export default function FutureLayout({ children }: { children: ReactNode }) {
  return <div className={styles.wrap} data-future-root>
    <FutureTabs />
    {children}
  </div>
}
