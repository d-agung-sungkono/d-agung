'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import styles from './future.module.css'

const tabs = [
  ['My Day', '/os/future/my-day'],
  ['Overview', '/os/future'],
  ['Streams', '/os/future/streams'],
  ['Activities', '/os/future/activities'],
  ['Projects', '/os/future/projects'],
  ['Trackable Items', '/os/future/items'],
] as const

export default function FutureTabs() {
  const pathname = usePathname()
  return <nav className={styles.tabs} aria-label="Daily navigation">
    {tabs.map(([name, href]) => {
      const active = href === '/os/future' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)
      return <Link aria-current={active ? 'page' : undefined} className={`${styles.tab} ${active ? styles.active : ''}`} href={href} key={href}>{name}</Link>
    })}
  </nav>
}
