import 'server-only'

import { query } from '@/lib/db'
import { getOsSession } from '@/lib/os-auth'

export const domainSeeds = [
  ['career', 'Career'],
  ['business_wealth', 'Business & Wealth'],
  ['knowledge_growth', 'Knowledge & Growth'],
  ['personal_brand', 'Personal Brand'],
  ['health_fitness', 'Health & Fitness'],
  ['personal_life', 'Personal Life'],
] as const

export type Domain = { id: string; key: string; name: string; sort_order: number }
export type Stream = { id: string; life_domain_id: string; name: string; description: string | null; status: string }
export type Project = { id: string; stream_id: string; name: string; objective: string | null; status: string }
export type Milestone = { id: string; project_id: string; name: string; status: string; target_on: string | null }
export type Item = { id: string; stream_id: string; type: string; title: string; status: string; total_pages: number | null; current_page: number; progress_percent: number | null; metadata: Record<string, unknown> }
export type Activity = { id: string; stream_id: string; project_id: string | null; milestone_id: string | null; trackable_item_id: string | null; name: string; notes: string | null; status: string; measurement_kind: string; target_value: string | null; target_unit: string | null }
export type DayActivity = Activity & { stream_name: string; domain_key: string }
export type Schedule = { id: string; activity_id: string; series_id: string; version: number; recurrence: string; weekdays: number[]; month_day: number | null; one_time_on: string | null; local_time: string | null; timezone: string; effective_from: string; effective_until: string | null; status: string }
export type ScheduleException = { series_id: string; occurrence_on: string; action: string; replacement_on: string | null; replacement_time: string | null }
export type ActivityLog = { id: string; activity_id: string; stream_id: string; life_domain_id: string; trackable_item_id: string | null; schedule_id: string | null; scheduled_on: string | null; local_date: string; activity_name: string; stream_name: string; life_domain_name: string; trackable_item_title: string | null; duration_minutes: string | null; pages_read: string | null; latest_page: number | null; quantity: string | null; distance_km: string | null; percentage: string | null; notes: string | null; measurement_kind: string; created_at: string }

export async function requireFutureUser() {
  const session = await getOsSession()
  if (!session) throw new Error('Unauthorized')
  return session.userId
}

export async function ensureFutureDomains(userId: string) {
  await query(`
    INSERT INTO future_life_domains (user_id, key, name, sort_order)
    SELECT $1, d.key, d.name, d.sort_order
    FROM (VALUES
      ('career', 'Career', 1), ('business_wealth', 'Business & Wealth', 2),
      ('knowledge_growth', 'Knowledge & Growth', 3), ('personal_brand', 'Personal Brand', 4),
      ('health_fitness', 'Health & Fitness', 5), ('personal_life', 'Personal Life', 6)
    ) AS d(key, name, sort_order)
    ON CONFLICT (user_id, key) DO NOTHING
  `, [userId])
}

export async function getFutureBase(userId: string) {
  await ensureFutureDomains(userId)
  const [domains, streams, projects, milestones, items, activities, schedules] = await Promise.all([
    query<Domain>('SELECT id, key, name, sort_order FROM future_life_domains WHERE user_id = $1 ORDER BY sort_order', [userId]),
    query<Stream>('SELECT id, life_domain_id, name, description, status FROM future_streams WHERE user_id = $1 ORDER BY name', [userId]),
    query<Project>('SELECT id, stream_id, name, objective, status FROM future_projects WHERE user_id = $1 ORDER BY name', [userId]),
    query<Milestone>('SELECT id, project_id, name, status, target_on::text AS target_on FROM future_milestones WHERE user_id = $1 ORDER BY name', [userId]),
    query<Item>('SELECT id, stream_id, type, title, status, total_pages, current_page, progress_percent, metadata FROM future_trackable_items WHERE user_id = $1 ORDER BY title', [userId]),
    query<Activity>('SELECT id, stream_id, project_id, milestone_id, trackable_item_id, name, notes, status, measurement_kind, target_value, target_unit FROM future_activities WHERE user_id = $1 ORDER BY name', [userId]),
    query<Schedule>('SELECT id, activity_id, series_id, version, recurrence, weekdays, month_day, one_time_on::text AS one_time_on, local_time, timezone, effective_from::text AS effective_from, effective_until::text AS effective_until, status FROM future_schedules WHERE user_id = $1 ORDER BY created_at DESC', [userId]),
  ])
  return { domains: domains.rows, streams: streams.rows, projects: projects.rows, milestones: milestones.rows, items: items.rows, activities: activities.rows, schedules: schedules.rows }
}

export async function getFutureWeeklyFocus(userId: string, from: string, to: string) {
  await ensureFutureDomains(userId)
  const result = await query<{ key: string; name: string; active_days: number; log_count: number; minutes: number }>(`
    SELECT d.key, d.name,
      COUNT(DISTINCT l.local_date)::int AS active_days,
      COUNT(l.id)::int AS log_count,
      COALESCE(SUM(l.duration_minutes), 0)::float8 AS minutes
    FROM future_life_domains d
    LEFT JOIN future_activity_logs l ON l.life_domain_id = d.id AND l.user_id = d.user_id
      AND l.local_date BETWEEN $2::date AND $3::date
    WHERE d.user_id = $1
    GROUP BY d.id, d.key, d.name, d.sort_order
    ORDER BY d.sort_order
  `, [userId, from, to])
  return result.rows
}

export function jakartaDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

export function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function scheduleMatches(schedule: Schedule, date: string) {
  if (schedule.status !== 'active' || schedule.effective_from > date || (schedule.effective_until && schedule.effective_until < date)) return false
  if (schedule.recurrence === 'once') return schedule.one_time_on === date
  if (schedule.recurrence === 'daily') return true
  if (schedule.recurrence === 'monthly') return Number(date.slice(8, 10)) === schedule.month_day
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
  return schedule.weekdays.includes(weekday)
}

export async function getFutureDay(userId: string, date: string) {
  const [schedules, exceptions, logs] = await Promise.all([
    query<Schedule>(`
      SELECT id, activity_id, series_id, version, recurrence, weekdays, month_day,
        one_time_on::text AS one_time_on, local_time, timezone,
        effective_from::text AS effective_from, effective_until::text AS effective_until, status
      FROM future_schedules
      WHERE user_id = $1 AND status = 'active'
        AND ((effective_from <= $2 AND (effective_until IS NULL OR effective_until >= $2))
          OR series_id IN (SELECT series_id FROM future_schedule_exceptions WHERE user_id = $1 AND replacement_on = $2))
    `, [userId, date]),
    query<ScheduleException>('SELECT series_id, occurrence_on::text AS occurrence_on, action, replacement_on::text AS replacement_on, replacement_time FROM future_schedule_exceptions WHERE user_id = $1 AND (occurrence_on = $2 OR replacement_on = $2)', [userId, date]),
    query<ActivityLog>('SELECT l.*, l.local_date::text AS local_date, l.scheduled_on::text AS scheduled_on FROM future_activity_logs l WHERE l.user_id = $1 AND (l.local_date = $2 OR l.scheduled_on = $2) ORDER BY l.created_at DESC', [userId, date]),
  ])
  const activityIds = [...new Set(schedules.rows.map((schedule) => schedule.activity_id))]
  const activities = activityIds.length ? (await query<DayActivity>(`
    SELECT a.id, a.stream_id, a.project_id, a.milestone_id, a.trackable_item_id,
      a.name, a.notes, a.status, a.measurement_kind, a.target_value, a.target_unit,
      s.name AS stream_name, d.key AS domain_key
    FROM future_activities a
    JOIN future_streams s ON s.id = a.stream_id AND s.user_id = a.user_id
    JOIN future_life_domains d ON d.id = s.life_domain_id AND d.user_id = a.user_id
    WHERE a.user_id = $1 AND a.id = ANY($2::uuid[]) AND a.status = 'active' AND s.status = 'active'
  `, [userId, activityIds])).rows : []
  const due = schedules.rows.flatMap((schedule) => {
    const activity = activities.find((entry) => entry.id === schedule.activity_id)
    if (!activity) return []
    const exception = exceptions.rows.find((entry) => entry.series_id === schedule.series_id && entry.occurrence_on === date)
    if (exception?.action === 'skip' || exception?.action === 'reschedule') return []
    if (scheduleMatches(schedule, date)) return [{ schedule, activity, time: schedule.local_time }]
    const moved = exceptions.rows.find((entry) => entry.series_id === schedule.series_id && entry.replacement_on === date && entry.action === 'reschedule' && scheduleMatches(schedule, entry.occurrence_on))
    return moved ? [{ schedule, activity, time: moved.replacement_time ?? schedule.local_time }] : []
  }).sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99') || a.activity.name.localeCompare(b.activity.name))
  const itemStreamIds = [...new Set(due.filter(({ activity }) => activity.measurement_kind !== 'checklist' && !activity.trackable_item_id).map(({ activity }) => activity.stream_id))]
  const items = itemStreamIds.length ? (await query<Item>(`
    SELECT id, stream_id, type, title, status, total_pages, current_page, progress_percent, metadata
    FROM future_trackable_items WHERE user_id = $1 AND stream_id = ANY($2::uuid[]) AND status <> 'archived'
    ORDER BY title
  `, [userId, itemStreamIds])).rows : []
  return { due, items, logs: logs.rows }
}

export async function getFutureLogs(userId: string, from: string, to: string, streamId?: string) {
  const result = await query<ActivityLog>(`
    SELECT l.*, l.local_date::text AS local_date, l.scheduled_on::text AS scheduled_on FROM future_activity_logs l
    WHERE l.user_id = $1 AND l.local_date BETWEEN $2 AND $3
      AND ($4::uuid IS NULL OR l.stream_id = $4)
    ORDER BY l.local_date DESC, l.occurred_at DESC
  `, [userId, from, to, streamId ?? null])
  return result.rows
}

export async function getStreamLastActivity(userId: string) {
  const result = await query<{ stream_id: string; last_on: string }>(`
    SELECT stream_id, MAX(local_date)::text AS last_on
    FROM future_activity_logs WHERE user_id = $1 GROUP BY stream_id
  `, [userId])
  return new Map(result.rows.map((row) => [row.stream_id, row.last_on]))
}
