import Link from 'next/link'
import { connection } from 'next/server'
import type { CSSProperties } from 'react'

import DbUnavailable from '@/components/os/db-unavailable'
import FutureWeeklyRadar from '@/components/os/future-weekly-radar'
import OsLiveClock from '@/components/os/os-live-clock'
import styles from '@/components/os/os-dashboard.module.css'
import { futureDomainBrand } from '@/lib/future-domain-brand'
import { getFutureLogs, getFutureWeeklyFocus, jakartaDate, requireFutureUser } from '@/lib/future'

function greeting() {
  const hour = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Jakarta' }).format(new Date()))
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
}

function daysBefore(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() - days)
  return value.toISOString().slice(0, 10)
}

export default async function OsHomePage() {
  await connection()
  const userId = await requireFutureUser()
  const today = jakartaDate()
  const from = daysBefore(today, 6)
  let unavailable = false
  let focus: Awaited<ReturnType<typeof getFutureWeeklyFocus>> = []
  let logs: Awaited<ReturnType<typeof getFutureLogs>> = []
  try {
    const result = await Promise.all([getFutureWeeklyFocus(userId, from, today), getFutureLogs(userId, from, today)])
    focus = result[0]
    logs = result[1]
  } catch (error) {
    unavailable = true
    console.error('Failed to load Daily dashboard', error)
  }
  const byKey = new Map(focus.map((entry) => [entry.key, entry]))
  const activeDays = new Set(logs.map((log) => log.local_date)).size
  const totalMinutes = focus.reduce((sum, domain) => sum + Number(domain.minutes), 0)
  const todayLogs = logs.filter((log) => log.local_date === today)

  return <div className={styles.dashboard}>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>Agung OS / Dashboard</p><h1>{greeting()}, Agung.</h1><p className={styles.intro}>A view of where your attention went, based on Activity Logs.</p></div>
      <OsLiveClock />
    </header>
    {unavailable ? <DbUnavailable message="Could not load activity data." /> : null}

    <section aria-labelledby="weekly-focus-title" className={styles.focusSection}>
      <div className={styles.focusTop}>
        <div><p className={styles.eyebrow}>Last 7 days · {from} to {today}</p><h2 id="weekly-focus-title">Your week at a glance</h2><p>Each axis shows how many days had at least one Activity Log in that area.</p></div>
        <Link className={styles.primaryLink} href="/os/future/my-day">Open My Day</Link>
      </div>
      <div className={styles.focusBody}>
        <figure className={styles.radarFigure}><FutureWeeklyRadar focus={focus} /><figcaption>{logs.length ? '0–7 days per domain · Sessions and minutes are shown separately below.' : 'No logs in this period yet. The chart will fill as you record Activities.'}</figcaption></figure>
        <div className={styles.weeklySummary}>
          <div className={styles.summaryHeading}><h3>This week at a glance</h3><span>Rolling 7 days</span></div>
          <div className={styles.summaryMetrics}>
            <div><strong>{activeDays}<small>/ 7</small></strong><span>Days with logs</span></div>
            <div><strong>{logs.length}</strong><span>Activity Logs</span></div>
            <div><strong>{Number(totalMinutes.toFixed(1))}</strong><span>Minutes recorded</span></div>
          </div>
          <div className={styles.todayNote}><span className={styles.todayDot} />{todayLogs.length ? `${todayLogs.length} Activity ${todayLogs.length === 1 ? 'Log' : 'Logs'} recorded today` : 'No Activity Logs recorded today yet'}</div>
          <Link className={styles.textLink} href="/os/future">Explore all areas</Link>
        </div>
      </div>
    </section>

    <section aria-labelledby="domain-heading" className={styles.domainsSection}>
      <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>My Areas</p><h2 id="domain-heading">Where the week went</h2></div><Link className={styles.textLink} href="/os/future/streams">View all Streams</Link></div>
      <div className={styles.domainGrid}>{futureDomainBrand.map((domain) => {
        const row = byKey.get(domain.key)
        return <Link className={styles.domainCard} href={`/os/future/streams?domain=${domain.key}`} key={domain.key} style={{ '--domain-color': domain.color, '--domain-tint': domain.tint } as CSSProperties}>
          <span className={styles.domainName}>{domain.name}</span>
          <strong>{row?.active_days ?? 0}<small> / 7 days</small></strong>
          <span className={styles.domainDetail}>{row?.log_count ?? 0} logs · {Number(row?.minutes ?? 0)} min recorded</span>
        </Link>
      })}</div>
    </section>

    <section aria-labelledby="recent-heading" className={styles.recentSection}>
      <div className={styles.sectionHeader}><div><p className={styles.eyebrow}>Recent activity</p><h2 id="recent-heading">Latest logs</h2></div><Link className={styles.textLink} href="/os/future/my-day">Go to My Day</Link></div>
      <div className={styles.recentList}>{logs.length ? logs.slice(0, 5).map((log) => {
        const domain = futureDomainBrand.find((entry) => entry.name === log.life_domain_name)
        return <div className={styles.recentRow} key={log.id}><span aria-hidden="true" className={styles.recentDot} style={{ background: domain?.color ?? '#737b74' }} /><div><strong>{log.activity_name}</strong><span>{log.local_date} · {log.stream_name}{log.trackable_item_title ? ` · ${log.trackable_item_title}` : ''}</span></div><span className={styles.recentDomain}>{log.life_domain_name}</span></div>
      }) : <p className={styles.empty}>No Activity Logs in the last 7 days. Start in My Day when you want to record something.</p>}</div>
    </section>
  </div>
}
