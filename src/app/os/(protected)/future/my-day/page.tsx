import FutureSearchSelect from '@/components/os/future-search-select'
import Link from 'next/link'

import { recordActivity, uncheckActivity } from '@/app/os/(protected)/future/actions'
import FutureAddModal from '@/components/os/future-add-modal'
import FutureDayDatePicker from '@/components/os/future-day-date-picker'
import FutureRemoveDayActivity from '@/components/os/future-remove-day-activity'
import MyDayAddLog from '@/components/os/future-my-day-add-log'
import styles from '@/components/os/future.module.css'
import { getFutureDay, jakartaDate, requireFutureUser, validDate, type Activity, type Item } from '@/lib/future'

function shift(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function LogFields({ activity, items }: { activity: Activity; items: Item[] }) {
  const choices = items.filter((item) => item.stream_id === activity.stream_id && item.status !== 'archived')
  return <>
    {!activity.trackable_item_id && choices.length ? <label>Trackable Item (optional)<FutureSearchSelect clearable label="Trackable Item" name="trackableItemId" options={choices.map((item) => ({ value: item.id, label: item.title }))} placeholder="None" /></label> : null}
    <label>Minutes {activity.measurement_kind === 'duration' ? '' : '(optional)'}<input min="0" name="durationMinutes" required={activity.measurement_kind === 'duration'} step="1" type="number" /></label>
    {activity.measurement_kind === 'pages' ? <label>Pages read<input min="0" name="pagesRead" step="1" type="number" /></label> : null}
    {(activity.measurement_kind === 'pages' || activity.trackable_item_id || choices.length > 0) ? <label>Latest page (optional)<input min="0" name="latestPage" step="1" type="number" /></label> : null}
    {activity.measurement_kind === 'quantity' ? <label>Quantity<input min="0" name="quantity" required step="any" type="number" /></label> : null}
    {activity.measurement_kind === 'distance' ? <label>Distance (km)<input min="0" name="distanceKm" required step="any" type="number" /></label> : null}
    {activity.measurement_kind === 'percentage' ? <label>Percentage<input max="100" min="0" name="percentage" required step="any" type="number" /></label> : null}
    <label>Notes (optional)<textarea name="notes" placeholder="What happened?" /></label>
  </>
}

export default async function MyDayPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const userId = await requireFutureUser()
  const requested = (await searchParams).date ?? jakartaDate()
  const date = validDate(requested) ? requested : jakartaDate()
  const data = await getFutureDay(userId, date)
  const completed = new Map(data.logs.filter((log) => log.schedule_id && log.scheduled_on === date).map((log) => [`${log.schedule_id}:${log.activity_id}`, log]))
  const dateLogs = data.logs.filter((log) => log.local_date === date)

  return <>
    <header className={styles.top}><div><h1 className={styles.title}>My Day</h1><p className={styles.sub}>Activities for {date} in Asia/Jakarta.</p></div></header>
    <div className={styles.dayToolbar}>
      <MyDayAddLog date={date} />
      <div className={styles.dateNav}><Link href={`/os/future/my-day?date=${shift(date, -1)}`} aria-label="Previous day" scroll={false}>←</Link><FutureDayDatePicker date={date} /><Link href={`/os/future/my-day?date=${shift(date, 1)}`} aria-label="Next day" scroll={false}>→</Link></div>
    </div>

    <section className={styles.card}><h3>Daily Checklist</h3>
      {data.due.length ? data.due.map(({ schedule, activity, time }) => {
        const log = completed.get(`${schedule.id}:${activity.id}`)
        const isDone = Boolean(log)
        const simple = activity.measurement_kind === 'checklist' && !activity.trackable_item_id
        return <div className={`${styles.row} ${styles.dayActivityRow} ${styles[`domain_${activity.domain_key}`]}`} key={`${schedule.id}:${date}`}>
          <div className={styles.dayActivityMain}>
            {simple ? isDone ? <form action={uncheckActivity}><input name="logId" type="hidden" value={log?.id} /><button aria-label={`Uncheck ${activity.name}`} className={`${styles.check} ${styles.done}`} title="Uncheck Activity">✓</button></form> : <form action={recordActivity}><input name="activityId" type="hidden" value={activity.id} /><input name="scheduleId" type="hidden" value={schedule.id} /><input name="localDate" type="hidden" value={date} /><button aria-label={`Complete ${activity.name}`} className={styles.check} title="Complete Activity" /></form> : <span className={`${styles.check} ${isDone ? styles.done : ''}`} aria-hidden="true">{isDone ? '✓' : '·'}</span>}
            <div className={styles.rowMain}><strong>{activity.name}</strong><span className={styles.muted}>{time ? `${time.slice(0, 5)} · ` : ''}<span className={styles.domainText}>{activity.stream_name}</span>{activity.target_value ? ` · target ${activity.target_value} ${activity.target_unit ?? ''}` : ''}</span>{activity.notes ? <p className={styles.small}>{activity.notes}</p> : null}</div>
          </div>
          <div className={styles.dayActivityActions}>
            {!simple ? <FutureAddModal action={recordActivity} label={isDone ? 'Add another log' : 'Record Activity'} title={`Record ${activity.name}`} variant="secondary"><input name="activityId" type="hidden" value={activity.id} /><input name="scheduleId" type="hidden" value={schedule.id} /><input name="localDate" type="hidden" value={date} /><LogFields activity={activity} items={data.items} /></FutureAddModal> : <span className={styles.badge}>{isDone ? 'Logged' : 'Scheduled'}</span>}
            <FutureRemoveDayActivity date={date} name={activity.name} scheduleId={schedule.id} />
          </div>
        </div>
      }) : <p className={styles.empty}>No Activities for this date. Add an Activity to start your checklist.</p>}
    </section>

    <h2 className={styles.sectionTitle}>Activity Logs</h2>
    <section className={styles.card}>{dateLogs.length ? dateLogs.map((log) => <div className={styles.row} key={log.id}><div className={styles.rowMain}><strong>{log.activity_name}</strong><span className={styles.muted}>{log.stream_name}{log.trackable_item_title ? ` · ${log.trackable_item_title}` : ''}{log.duration_minutes ? ` · ${log.duration_minutes} min` : ''}{log.pages_read ? ` · ${log.pages_read} pages` : ''}{log.latest_page !== null ? ` · page ${log.latest_page}` : ''}{log.quantity ? ` · ${log.quantity}` : ''}{log.distance_km ? ` · ${log.distance_km} km` : ''}{log.percentage ? ` · ${log.percentage}%` : ''}</span>{log.notes ? <p className={styles.small}>{log.notes}</p> : null}</div><span className={styles.badge}>Logged</span></div>) : <p className={styles.empty}>No Activity Logs for this date.</p>}</section>
  </>
}
