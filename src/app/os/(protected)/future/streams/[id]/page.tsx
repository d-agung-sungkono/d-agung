import { notFound } from 'next/navigation'

import styles from '@/components/os/future.module.css'
import { getFutureBase, getFutureLogs, requireFutureUser } from '@/lib/future'
import { getRange } from '@/lib/future-range'

export default async function StreamDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string; to?: string }> }) {
  const userId = await requireFutureUser()
  const id = (await params).id
  const range = getRange(await searchParams)
  const data = await getFutureBase(userId)
  const stream = data.streams.find((entry) => entry.id === id)
  if (!stream) notFound()
  const logs = await getFutureLogs(userId, range.from, range.to, id)
  const projects = data.projects.filter((entry) => entry.stream_id === id)
  const items = data.items.filter((entry) => entry.stream_id === id)
  const activities = data.activities.filter((entry) => entry.stream_id === id)
  const minutes = logs.reduce((sum, log) => sum + Number(log.duration_minutes ?? 0), 0)
  const dates = new Set(logs.map((log) => log.local_date))
  const domain = data.domains.find((entry) => entry.id === stream.life_domain_id)
  return <><header className={`${styles.top} ${styles.streamDetailHeader} ${domain ? styles[`domain_${domain.key}`] : ''}`}><div><p className={styles.eyebrow}>{domain?.name}</p><h1 className={styles.title}>{stream.name}</h1><p className={styles.sub}>{stream.description ?? 'Stream detail and Activity history.'}</p></div></header>
    <form className={styles.form}><label>From<input defaultValue={range.from} name="from" type="date" /></label><label>To<input defaultValue={range.to} name="to" type="date" /></label><button>Apply range</button></form>
    <div className={styles.grid} style={{ marginTop: '1rem' }}><div className={styles.card}><h3>{logs.length} Activity Logs</h3><p className={styles.muted}>Across {dates.size} days in this range</p></div><div className={styles.card}><h3>{minutes} minutes</h3><p className={styles.muted}>Only time that was recorded</p></div><div className={styles.card}><h3>{logs[0]?.local_date ?? 'No recent Activity'}</h3><p className={styles.muted}>Last attention in range</p></div></div>
    <h2 className={styles.sectionTitle}>Projects and Milestones</h2><div className={styles.grid}>{projects.length ? projects.map((project) => <section className={styles.card} key={project.id}><h3>{project.name} <span className={styles.badge}>{project.status}</span></h3><p className={styles.muted}>{project.objective}</p>{data.milestones.filter((milestone) => milestone.project_id === project.id).map((milestone) => <p key={milestone.id}>• {milestone.name} <span className={styles.muted}>({milestone.status})</span></p>)}</section>) : <p className={styles.empty}>No Projects in this Stream.</p>}</div>
    <h2 className={styles.sectionTitle}>Trackable Items</h2><div className={styles.grid}>{items.length ? items.map((item) => <section className={styles.card} key={item.id}><h3>{item.title}</h3><p className={styles.muted}>{item.type} · {item.status}</p>{item.total_pages ? <p>Page {item.current_page} of {item.total_pages}</p> : item.progress_percent !== null ? <p>{item.progress_percent}% progress</p> : null}<p className={styles.muted}>{logs.filter((log) => log.trackable_item_id === item.id).length} sessions in range</p></section>) : <p className={styles.empty}>No Trackable Items in this Stream.</p>}</div>
    <h2 className={styles.sectionTitle}>Activities</h2><section className={styles.card}>{activities.length ? activities.map((activity) => <div className={styles.row} key={activity.id}><div className={styles.rowMain}><strong>{activity.name}</strong><span className={styles.muted}>{activity.measurement_kind} · {logs.filter((log) => log.activity_id === activity.id).length} logs</span></div><span className={styles.badge}>{activity.status}</span></div>) : <p className={styles.empty}>No Activities in this Stream.</p>}</section>
    <h2 className={styles.sectionTitle}>Activity history</h2><section className={styles.card}>{logs.length ? logs.map((log) => <div className={styles.row} key={log.id}><div className={styles.rowMain}><strong>{log.activity_name}</strong><span className={styles.muted}>{log.local_date}{log.trackable_item_title ? ` · ${log.trackable_item_title}` : ''}{log.duration_minutes ? ` · ${log.duration_minutes} min` : ''}{log.pages_read ? ` · ${log.pages_read} pages` : ''}{log.latest_page !== null ? ` · page ${log.latest_page}` : ''}{log.quantity ? ` · ${log.quantity}` : ''}{log.distance_km ? ` · ${log.distance_km} km` : ''}{log.percentage ? ` · ${log.percentage}%` : ''}</span>{log.notes ? <p>{log.notes}</p> : null}</div></div>) : <p className={styles.empty}>No Activity Logs in this date range.</p>}</section>
  </>
}
