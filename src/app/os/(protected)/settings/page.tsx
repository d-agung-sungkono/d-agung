import Link from 'next/link'
import { IconClock, IconShare2 } from '@tabler/icons-react'

import { logoutFromOs } from '@/app/os/actions'

import styles from '@/components/os/os-settings.module.css'

export default function OsSettingsPage() {
  return <div className={styles.page}>
    <header><p className={styles.eyebrow}>Agung OS</p><h1>Settings</h1><p>Settings and tools shared across your work.</p></header>
    <div className={styles.grid}>
      <section className={styles.card}><IconClock aria-hidden="true" size={22} stroke={1.8} /><h2>Time zone</h2><p>Daily schedules and My Day use <strong>Asia/Jakarta (WIB)</strong>.</p><span className={styles.note}>Current system setting</span></section>
      <section className={styles.card}><IconShare2 aria-hidden="true" size={22} stroke={1.8} /><h2>Social Media</h2><p>Manage the accounts and channels used across your work.</p><Link href="/os/socmeds">Open Social Media</Link></section>
    </div>
    <form action={logoutFromOs} className={styles.session}><div><h2>Session</h2><p>Sign out of Agung OS on this device.</p></div><button type="submit">Logout</button></form>
  </div>
}
