import Link from 'next/link'

import styles from '@/components/os/future.module.css'
import { getFutureBase, getFutureLogs, requireFutureUser } from '@/lib/future'
import { getRange } from '@/lib/future-range'

export default async function FutureOverviewPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const userId = await requireFutureUser()
  const range = getRange(await searchParams)
  const [data, logs] = await Promise.all([getFutureBase(userId), getFutureLogs(userId, range.from, range.to)])

  return <>
    <header className={styles.top}>
      <div>
        <p className={styles.eyebrow}>Daily / Overview</p>
        <h1 className={styles.title}>Your areas, at a glance.</h1>
        <p className={styles.sub}>A simple look at where your time and attention have gone.</p>
      </div>
      <Link className={styles.button} href="/os/future/my-day">Open My Day <span aria-hidden="true">↗</span></Link>
    </header>

    <div className={styles.overviewToolbar}>
      <div><p className={styles.toolbarLabel}>Overview</p><p className={styles.toolbarHint}>Showing Activity Logs from the selected period</p></div>
      <form className={`${styles.form} ${styles.rangeForm}`}>
        <label>From<input defaultValue={range.from} name="from" type="date" /></label>
        <label>To<input defaultValue={range.to} name="to" type="date" /></label>
        <button>Apply range</button>
      </form>
    </div>

    <div className={styles.overviewGrid}>
      {data.domains.map((domain) => {
        const domainLogs = logs.filter((log) => log.life_domain_id === domain.id)
        const domainStreams = data.streams.filter((stream) => stream.life_domain_id === domain.id)
        const minutes = domainLogs.reduce((sum, log) => sum + Number(log.duration_minutes ?? 0), 0)
        const activeStreams = new Set(domainLogs.map((log) => log.stream_id)).size
        return <section className={`${styles.domainCard} ${styles[`domain_${domain.key}`]}`} key={domain.id}>
          <div className={styles.domainCardTop}>
            <span className={styles.domainNumber}>{String(domain.sort_order).padStart(2, '0')}</span>
            <span className={styles.domainType}>Area</span>
          </div>
          <h2 className={styles.domainTitle}>{domain.name}</h2>
          <div className={styles.domainMetrics}>
            <div><strong>{domainLogs.length}</strong><span>Activity Logs</span></div>
            <div><strong>{minutes}</strong><span>Minutes logged</span></div>
          </div>
          <div className={styles.domainCardBottom}>
            <p>{domainStreams.length} Streams <span aria-hidden="true">·</span> {activeStreams} active in range</p>
            {domainStreams.length ? <div className={styles.domainStreamList}>
              {domainStreams.map((stream) => <Link href={`/os/future/streams/${stream.id}?from=${range.from}&to=${range.to}`} key={stream.id}>
                <span>{stream.name}</span><span aria-hidden="true">↗</span>
              </Link>)}
            </div> : <Link className={styles.domainAddLink} href={`/os/future/streams?domain=${domain.key}&add=1`}>Add your first Stream <span aria-hidden="true">↗</span></Link>}
          </div>
        </section>
      })}
    </div>

    <div className={styles.recentHeading}><div><p className={styles.eyebrow}>Activity history</p><h2 className={styles.sectionTitle}>Recent accomplishments</h2></div><Link className={styles.subtleLink} href="/os/future/streams">Explore Streams ↗</Link></div>
    <section className={styles.card}>{logs.length ? logs.slice(0, 12).map((log) => {
      const domain = data.domains.find((item) => item.id === log.life_domain_id)
      return <div className={styles.row} key={log.id}><div className={styles.rowMain}><strong>{log.activity_name}</strong><span className={styles.muted}>{log.local_date} · {log.stream_name}{log.trackable_item_title ? ` · ${log.trackable_item_title}` : ''}</span></div><span className={`${styles.logDomain} ${domain ? styles[`domain_${domain.key}`] : ''}`}>{domain?.name}</span></div>
    }) : <div className={styles.recentEmpty}><span className={styles.recentEmptyMark} aria-hidden="true">◇</span><strong>Your story starts with one Activity.</strong><p>Record something in My Day, or create a Stream to give it a place.</p><Link href="/os/future/my-day">Go to My Day ↗</Link></div>}</section>
  </>
}
