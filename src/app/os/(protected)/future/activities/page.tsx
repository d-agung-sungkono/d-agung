import FutureSearchSelect from '@/components/os/future-search-select'
import { createActivity, createSchedule, reviseSchedule, setEntityStatus, setScheduleException, updateActivity } from '@/app/os/(protected)/future/actions'
import FutureAddModal from '@/components/os/future-add-modal'
import FutureCatalogFilters from '@/components/os/future-catalog-filters'
import FutureDeleteEntity from '@/components/os/future-delete-entity'
import styles from '@/components/os/future.module.css'
import { getFutureBase, jakartaDate, requireFutureUser } from '@/lib/future'

const weekdays = [['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat'], ['0', 'Sun']]

function ScheduleFields({ date }: { date: string }) { return <>
  <label>Recurrence<FutureSearchSelect defaultValue="daily" label="Recurrence" name="recurrence" options={[{ value: 'daily', label: 'Daily' }, { value: 'weekdays', label: 'Selected weekdays' }, { value: 'monthly', label: 'Monthly' }, { value: 'once', label: 'One-time' }]} /></label>
  <span className={styles.weekdays}>{weekdays.map(([day, label]) => <label key={day}><input name="weekdays" type="checkbox" value={day} />{label}</label>)}</span>
  <label>Day of month<input max="31" min="1" name="monthDay" type="number" /></label>
  <label>One-time date<input name="oneTimeOn" type="date" /></label><label>Starts<input defaultValue={date} name="effectiveFrom" required type="date" /></label><label>Time (optional)<input name="localTime" type="time" /></label>
  <span className={styles.muted}>For monthly schedules, enter a day of month. Months without that day are skipped.</span>
</> }

export default async function ActivitiesPage({ searchParams }: { searchParams: Promise<{ q?: string; domain?: string }> }) {
  const userId = await requireFutureUser()
  const [data, params] = await Promise.all([getFutureBase(userId), searchParams])
  const date = jakartaDate()
  const search = (params.q ?? '').trim().toLocaleLowerCase()
  const visible = data.activities.filter((activity) => {
    const stream = data.streams.find((entry) => entry.id === activity.stream_id)
    const domain = data.domains.find((entry) => entry.id === stream?.life_domain_id)
    if (params.domain && domain?.key !== params.domain) return false
    return !search || `${activity.name} ${stream?.name ?? ''} ${activity.notes ?? ''}`.toLocaleLowerCase().includes(search)
  })

  return <>
    <header className={styles.top}><div><h1 className={styles.title}>Activities & Schedules</h1><p className={styles.sub}>Configure once; scheduled Activities appear in My Day automatically.</p></div>
      <FutureAddModal action={createActivity} disabled={!data.streams.length} label="Add Activity" title="Add Activity">
        <label>Stream<FutureSearchSelect label="Stream" name="streamId" options={data.streams.filter((stream) => stream.status === 'active').map((stream) => ({ value: stream.id, label: stream.name }))} required /></label>
        <label>Name<input name="name" required /></label><label>Measurement<FutureSearchSelect defaultValue="checklist" label="Measurement" name="measurementKind" options={['checklist', 'duration', 'pages', 'quantity', 'distance', 'percentage'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} /></label>
        <label>Target (optional)<input min="0" name="targetValue" step="any" type="number" /></label><label>Target unit<input name="targetUnit" placeholder="minutes, pages…" /></label>
        <label>Project (optional)<FutureSearchSelect clearable label="Project" name="projectId" options={data.projects.map((project) => ({ value: project.id, label: project.name }))} placeholder="None" /></label>
        <label>Milestone (optional)<FutureSearchSelect clearable label="Milestone" name="milestoneId" options={data.milestones.map((milestone) => ({ value: milestone.id, label: milestone.name }))} placeholder="None" /></label>
        <label>Specific Trackable Item<FutureSearchSelect clearable label="Trackable Item" name="trackableItemId" options={data.items.map((item) => ({ value: item.id, label: item.title }))} placeholder="Select during logging" /></label>
        <label>Notes<textarea name="notes" /></label>
        <p className={styles.muted}>Project, Milestone, and Trackable Item must belong to the selected Stream.</p>
      </FutureAddModal>
    </header>
    <FutureCatalogFilters domain={params.domain} domains={data.domains} path="/os/future/activities" q={params.q} />
    <p className={styles.muted}>{visible.length} Activities shown</p>
    {visible.length ? data.domains.map((domain) => {
      const activities = visible.filter((activity) => data.streams.find((stream) => stream.id === activity.stream_id)?.life_domain_id === domain.id)
      if (!activities.length) return null
      return <section className={`${styles.domainGroup} ${styles[`domain_${domain.key}`]}`} key={domain.id}>
        <div className={styles.domainGroupHeader}><h2>{domain.name}</h2><span>{activities.length} Activities</span></div>
        <div className={styles.stack}>{activities.map((activity) => {
          const versions = data.schedules.filter((schedule) => schedule.activity_id === activity.id)
          const stream = data.streams.find((entry) => entry.id === activity.stream_id)
          return <article className={`${styles.card} ${styles.streamCard}`} key={activity.id}>
            <div className={styles.row}><div className={styles.rowMain}><strong>{activity.name}</strong><span className={styles.muted}>{stream?.name} · {activity.measurement_kind}{activity.target_value ? ` · target ${activity.target_value} ${activity.target_unit ?? ''}` : ''}</span></div><span className={styles.badge}>{activity.status}</span></div>
            <div className={styles.streamActions}><form action={setEntityStatus} className={styles.form}><input name="entity" type="hidden" value="activity" /><input name="id" type="hidden" value={activity.id} /><label>Status<FutureSearchSelect defaultValue={activity.status} label="Status" name="status" options={[{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }, { value: 'archived', label: 'Archived' }]} /></label><button className={styles.quiet}>Save</button></form>
              <div className={styles.entityActions}>
                <FutureAddModal action={updateActivity} label="Edit" showPlus={false} submitLabel="Save changes" title={`Edit ${activity.name}`} variant="secondary">
                  <input name="id" type="hidden" value={activity.id} />
                  <label>Stream<FutureSearchSelect defaultValue={activity.stream_id} label="Stream" name="streamId" options={data.streams.map((entry) => ({ value: entry.id, label: entry.name }))} required /></label>
                  <label>Name<input defaultValue={activity.name} name="name" required /></label>
                  <label>Measurement<FutureSearchSelect defaultValue={activity.measurement_kind} label="Measurement" name="measurementKind" options={['checklist', 'duration', 'pages', 'quantity', 'distance', 'percentage'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} /></label>
                  <label>Target (optional)<input defaultValue={activity.target_value ?? ''} min="0" name="targetValue" step="any" type="number" /></label>
                  <label>Target unit<input defaultValue={activity.target_unit ?? ''} name="targetUnit" /></label>
                  <label>Project (optional)<FutureSearchSelect clearable defaultValue={activity.project_id ?? undefined} label="Project" name="projectId" options={data.projects.map((project) => ({ value: project.id, label: project.name }))} placeholder="None" /></label>
                  <label>Milestone (optional)<FutureSearchSelect clearable defaultValue={activity.milestone_id ?? undefined} label="Milestone" name="milestoneId" options={data.milestones.map((milestone) => ({ value: milestone.id, label: milestone.name }))} placeholder="None" /></label>
                  <label>Specific Trackable Item<FutureSearchSelect clearable defaultValue={activity.trackable_item_id ?? undefined} label="Trackable Item" name="trackableItemId" options={data.items.map((item) => ({ value: item.id, label: item.title }))} placeholder="Select during logging" /></label>
                  <label>Notes<textarea defaultValue={activity.notes ?? ''} name="notes" /></label>
                  <p className={styles.muted}>Project, Milestone, and Trackable Item must belong to the selected Stream.</p>
                </FutureAddModal>
                <FutureAddModal action={createSchedule} label="Add Schedule" title={`Add Schedule · ${activity.name}`} variant="secondary"><input name="activityId" type="hidden" value={activity.id} /><ScheduleFields date={date} /></FutureAddModal>
                <FutureDeleteEntity entity="activity" id={activity.id} name={activity.name} />
              </div>
            </div>
            {versions.map((schedule) => <div className={styles.row} key={schedule.id}><div className={styles.rowMain}><strong>{schedule.recurrence === 'weekdays' ? `Weekdays ${schedule.weekdays.join(', ')}` : schedule.recurrence === 'monthly' ? `Monthly on day ${schedule.month_day}` : schedule.recurrence === 'once' ? `Once ${schedule.one_time_on}` : 'Daily'}</strong><span className={styles.muted}>{schedule.local_time?.slice(0, 5) ?? 'Any time'} · from {schedule.effective_from}{schedule.effective_until ? ` to ${schedule.effective_until}` : ''} · v{schedule.version} · {schedule.status}</span>
              {!schedule.effective_until && <><details><summary>Change future Schedule</summary><form action={reviseSchedule} className={styles.form}><input name="scheduleId" type="hidden" value={schedule.id} /><ScheduleFields date={date} /><button>Save new version</button></form></details><details><summary>Skip or reschedule one date</summary><form action={setScheduleException} className={styles.form}><input name="scheduleId" type="hidden" value={schedule.id} /><label>Date<input name="occurrenceOn" required type="date" /></label><label>Action<FutureSearchSelect defaultValue="skip" label="Action" name="action" options={[{ value: 'skip', label: 'Skip' }, { value: 'reschedule', label: 'Reschedule' }]} /></label><label>New date<input name="replacementOn" type="date" /></label><label>New time<input name="replacementTime" type="time" /></label><button>Save exception</button></form></details></>}
              </div></div>)}
          </article>
        })}</div>
      </section>
    }) : <p className={styles.empty}>No Activities match these filters.</p>}
  </>
}
