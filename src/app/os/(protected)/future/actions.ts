'use server'

import { randomUUID } from 'crypto'
import { revalidatePath } from 'next/cache'

import { getDbPool, query } from '@/lib/db'
import { getFutureDay, jakartaDate, requireFutureUser, scheduleMatches, validDate, type Schedule } from '@/lib/future'

function value(data: FormData, name: string) { return String(data.get(name) ?? '').trim() }
function optional(data: FormData, name: string) { return value(data, name) || null }
function needed(data: FormData, name: string) { const result = value(data, name); if (!result) throw new Error(`${name} is required`); return result }
function number(data: FormData, name: string) { const raw = optional(data, name); if (!raw) return null; const result = Number(raw); if (!Number.isFinite(result) || result < 0) throw new Error(`${name} must be a positive number`); return result }
function refresh() { for (const path of ['/os/future', '/os/future/my-day', '/os/future/streams', '/os/future/activities', '/os/future/projects', '/os/future/items']) revalidatePath(path) }
async function owned(userId: string, table: string, id: string) {
  const tables = new Set(['future_life_domains', 'future_streams', 'future_projects', 'future_milestones', 'future_trackable_items', 'future_activities', 'future_schedules'])
  if (!tables.has(table)) throw new Error('Invalid entity')
  const result = await query<{ id: string; stream_id?: string; project_id?: string; activity_id?: string }>(`SELECT * FROM ${table} WHERE id = $1 AND user_id = $2`, [id, userId])
  if (!result.rows[0]) throw new Error('Record not found')
  return result.rows[0]
}

export async function createStream(data: FormData) {
  const userId = await requireFutureUser()
  const domainId = needed(data, 'lifeDomainId')
  await owned(userId, 'future_life_domains', domainId)
  await query('INSERT INTO future_streams (user_id, life_domain_id, name, description) VALUES ($1, $2, $3, $4)', [userId, domainId, needed(data, 'name'), optional(data, 'description')])
  refresh()
}

export async function getMyDayActivityOptions() {
  const userId = await requireFutureUser()
  const [domains, streams, activities] = await Promise.all([
    query<{ key: string; name: string }>('SELECT key, name FROM future_life_domains WHERE user_id = $1 ORDER BY sort_order', [userId]),
    query<{ id: string; name: string; domain_key: string }>(`
      SELECT s.id, s.name, d.key AS domain_key
      FROM future_streams s JOIN future_life_domains d ON d.id = s.life_domain_id
      WHERE s.user_id = $1 AND s.status = 'active' ORDER BY d.sort_order, s.name
    `, [userId]),
    query<{ id: string; stream_id: string; name: string; measurement_kind: string; trackable_item_id: string | null }>(`
      SELECT a.id, a.stream_id, a.name, a.measurement_kind, a.trackable_item_id
      FROM future_activities a JOIN future_streams s ON s.id = a.stream_id
      WHERE a.user_id = $1 AND a.status = 'active' AND s.status = 'active' ORDER BY a.name
    `, [userId]),
  ])
  return { domains: domains.rows, streams: streams.rows, activities: activities.rows }
}

export async function deleteStream(data: FormData): Promise<{ ok: boolean; message: string }> {
  const userId = await requireFutureUser()
  const id = value(data, 'id')
  const confirmation = String(data.get('confirmation') ?? '')
  if (!id) return { ok: false, message: 'Stream not found.' }

  const stream = await query<{ name: string }>('SELECT name FROM future_streams WHERE id = $1 AND user_id = $2', [id, userId])
  const name = stream.rows[0]?.name
  if (!name) return { ok: false, message: 'Stream not found.' }
  if (confirmation !== name) return { ok: false, message: 'Type the Stream name exactly to confirm.' }

  const result = await query(`
    DELETE FROM future_streams s
    WHERE s.id = $1 AND s.user_id = $2
      AND NOT EXISTS (SELECT 1 FROM future_projects p WHERE p.stream_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM future_activities a WHERE a.stream_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM future_trackable_items i WHERE i.stream_id = s.id)
      AND NOT EXISTS (SELECT 1 FROM future_activity_logs l WHERE l.stream_id = s.id)
    RETURNING s.id
  `, [id, userId])
  if (!result.rowCount) return { ok: false, message: 'This Stream has Projects, Activities, Trackable Items, or Activity Logs. Archive it instead.' }

  refresh()
  return { ok: true, message: 'Stream deleted.' }
}

export async function createProject(data: FormData) {
  const userId = await requireFutureUser()
  const streamId = needed(data, 'streamId')
  await owned(userId, 'future_streams', streamId)
  await query('INSERT INTO future_projects (user_id, stream_id, name, objective) VALUES ($1, $2, $3, $4)', [userId, streamId, needed(data, 'name'), optional(data, 'objective')])
  refresh()
}

export async function updateProject(data: FormData) {
  const userId = await requireFutureUser()
  const id = needed(data, 'id')
  const streamId = needed(data, 'streamId')
  const project = await owned(userId, 'future_projects', id)
  await owned(userId, 'future_streams', streamId)
  if (project.stream_id !== streamId) {
    const linked = await query(`SELECT 1 FROM future_activities WHERE project_id = $1 UNION ALL SELECT 1 FROM future_activity_logs WHERE project_id = $1 LIMIT 1`, [id])
    if (linked.rowCount) throw new Error('This Project has linked Activities or logs. Keep its Stream, or unlink them first.')
  }
  await query('UPDATE future_projects SET stream_id = $1, name = $2, objective = $3, updated_at = now() WHERE id = $4 AND user_id = $5', [streamId, needed(data, 'name'), optional(data, 'objective'), id, userId])
  refresh()
}

export async function createMilestone(data: FormData) {
  const userId = await requireFutureUser()
  const projectId = needed(data, 'projectId')
  await owned(userId, 'future_projects', projectId)
  const targetOn = optional(data, 'targetOn')
  if (targetOn && !validDate(targetOn)) throw new Error('Invalid target date')
  await query('INSERT INTO future_milestones (user_id, project_id, name, target_on) VALUES ($1, $2, $3, $4)', [userId, projectId, needed(data, 'name'), targetOn])
  refresh()
}

export async function updateMilestone(data: FormData) {
  const userId = await requireFutureUser()
  const id = needed(data, 'id')
  await owned(userId, 'future_milestones', id)
  const projectId = needed(data, 'projectId')
  await owned(userId, 'future_projects', projectId)
  const targetOn = optional(data, 'targetOn')
  if (targetOn && !validDate(targetOn)) throw new Error('Invalid target date')
  const current = await query<{ project_id: string }>('SELECT project_id FROM future_milestones WHERE id = $1 AND user_id = $2', [id, userId])
  if (current.rows[0]?.project_id !== projectId) {
    const linked = await query(`SELECT 1 FROM future_activities WHERE milestone_id = $1 UNION ALL SELECT 1 FROM future_activity_logs WHERE milestone_id = $1 LIMIT 1`, [id])
    if (linked.rowCount) throw new Error('This Milestone has linked Activities or logs. Keep its Project, or unlink them first.')
  }
  await query('UPDATE future_milestones SET project_id = $1, name = $2, target_on = $3, updated_at = now() WHERE id = $4 AND user_id = $5', [projectId, needed(data, 'name'), targetOn, id, userId])
  refresh()
}

export async function createItem(data: FormData) {
  const userId = await requireFutureUser()
  const streamId = needed(data, 'streamId')
  await owned(userId, 'future_streams', streamId)
  const type = value(data, 'type') || 'other'
  if (!['book', 'journal_paper', 'other'].includes(type)) throw new Error('Invalid type')
  const totalPages = number(data, 'totalPages')
  if (totalPages !== null && (!Number.isInteger(totalPages) || totalPages < 1)) throw new Error('Invalid total pages')
  await query('INSERT INTO future_trackable_items (user_id, stream_id, type, title, total_pages, metadata) VALUES ($1, $2, $3, $4, $5, $6::jsonb)', [userId, streamId, type, needed(data, 'title'), totalPages, JSON.stringify({ author: optional(data, 'author'), url: optional(data, 'url') })])
  refresh()
}

export async function updateItem(data: FormData) {
  const userId = await requireFutureUser()
  const id = needed(data, 'id')
  const streamId = needed(data, 'streamId')
  const item = await owned(userId, 'future_trackable_items', id)
  await owned(userId, 'future_streams', streamId)
  if (item.stream_id !== streamId) {
    const linked = await query(`SELECT 1 FROM future_activities WHERE trackable_item_id = $1 UNION ALL SELECT 1 FROM future_activity_logs WHERE trackable_item_id = $1 LIMIT 1`, [id])
    if (linked.rowCount) throw new Error('This Item has linked Activities or logs. Keep its Stream, or unlink them first.')
  }
  const type = needed(data, 'type')
  if (!['book', 'journal_paper', 'other'].includes(type)) throw new Error('Invalid type')
  const totalPages = number(data, 'totalPages')
  const currentPage = number(data, 'currentPage') ?? 0
  const progress = number(data, 'progressPercent')
  if (totalPages !== null && (!Number.isInteger(totalPages) || totalPages < 1)) throw new Error('Invalid total pages')
  if (!Number.isInteger(currentPage) || (totalPages !== null && currentPage > totalPages)) throw new Error('Current page exceeds total pages')
  if (progress !== null && progress > 100) throw new Error('Progress exceeds 100%')
  await query(`UPDATE future_trackable_items SET stream_id = $1, type = $2, title = $3, total_pages = $4, current_page = $5, progress_percent = $6, metadata = metadata || $7::jsonb, updated_at = now() WHERE id = $8 AND user_id = $9`,
    [streamId, type, needed(data, 'title'), totalPages, currentPage, progress, JSON.stringify({ author: optional(data, 'author'), url: optional(data, 'url') }), id, userId])
  refresh()
}

export async function createActivity(data: FormData) {
  const userId = await requireFutureUser()
  const streamId = needed(data, 'streamId')
  await owned(userId, 'future_streams', streamId)
  const projectId = optional(data, 'projectId')
  const milestoneId = optional(data, 'milestoneId')
  const itemId = optional(data, 'trackableItemId')
  if (projectId && (await owned(userId, 'future_projects', projectId)).stream_id !== streamId) throw new Error('Project belongs to another Stream')
  if (milestoneId) {
    const milestone = await owned(userId, 'future_milestones', milestoneId)
    if (!projectId || milestone.project_id !== projectId) throw new Error('Milestone must belong to selected Project')
  }
  if (itemId && (await owned(userId, 'future_trackable_items', itemId)).stream_id !== streamId) throw new Error('Trackable Item belongs to another Stream')
  const kind = value(data, 'measurementKind') || 'checklist'
  if (!['checklist', 'duration', 'pages', 'quantity', 'distance', 'percentage'].includes(kind)) throw new Error('Invalid measurement')
  const target = number(data, 'targetValue')
  if (target !== null && target <= 0) throw new Error('Target must exceed zero')
  await query(`INSERT INTO future_activities (user_id, stream_id, project_id, milestone_id, trackable_item_id, name, notes, measurement_kind, target_value, target_unit)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [userId, streamId, projectId, milestoneId, itemId, needed(data, 'name'), optional(data, 'notes'), kind, target, optional(data, 'targetUnit')])
  refresh()
}

export async function updateActivity(data: FormData) {
  const userId = await requireFutureUser()
  const id = needed(data, 'id')
  await owned(userId, 'future_activities', id)
  const streamId = needed(data, 'streamId')
  await owned(userId, 'future_streams', streamId)
  const projectId = optional(data, 'projectId')
  const milestoneId = optional(data, 'milestoneId')
  const itemId = optional(data, 'trackableItemId')
  if (projectId && (await owned(userId, 'future_projects', projectId)).stream_id !== streamId) throw new Error('Project belongs to another Stream')
  if (milestoneId && (!projectId || (await owned(userId, 'future_milestones', milestoneId)).project_id !== projectId)) throw new Error('Milestone must belong to selected Project')
  if (itemId && (await owned(userId, 'future_trackable_items', itemId)).stream_id !== streamId) throw new Error('Trackable Item belongs to another Stream')
  const kind = needed(data, 'measurementKind')
  if (!['checklist', 'duration', 'pages', 'quantity', 'distance', 'percentage'].includes(kind)) throw new Error('Invalid measurement')
  const target = number(data, 'targetValue')
  if (target !== null && target <= 0) throw new Error('Target must exceed zero')
  await query(`UPDATE future_activities SET stream_id = $1, project_id = $2, milestone_id = $3, trackable_item_id = $4, name = $5, notes = $6, measurement_kind = $7, target_value = $8, target_unit = $9, updated_at = now() WHERE id = $10 AND user_id = $11`,
    [streamId, projectId, milestoneId, itemId, needed(data, 'name'), optional(data, 'notes'), kind, target, optional(data, 'targetUnit'), id, userId])
  refresh()
}

export async function deleteFutureEntity(data: FormData): Promise<{ ok: boolean; message: string }> {
  const userId = await requireFutureUser()
  const entity = needed(data, 'entity')
  const id = needed(data, 'id')
  const config = {
    activity: { table: 'future_activities', title: 'name', blocker: `EXISTS (SELECT 1 FROM future_activity_logs WHERE activity_id = $1)`, message: 'This Activity has logs. Archive it to preserve its history.' },
    project: { table: 'future_projects', title: 'name', blocker: `EXISTS (SELECT 1 FROM future_milestones WHERE project_id = $1) OR EXISTS (SELECT 1 FROM future_activities WHERE project_id = $1) OR EXISTS (SELECT 1 FROM future_activity_logs WHERE project_id = $1)`, message: 'This Project has Milestones, Activities, or logs. Remove or unlink them first, or archive the Project.' },
    item: { table: 'future_trackable_items', title: 'title', blocker: `EXISTS (SELECT 1 FROM future_activities WHERE trackable_item_id = $1) OR EXISTS (SELECT 1 FROM future_activity_logs WHERE trackable_item_id = $1)`, message: 'This Item is linked to Activities or logs. Remove those links first, or archive the Item.' },
    milestone: { table: 'future_milestones', title: 'name', blocker: `EXISTS (SELECT 1 FROM future_activities WHERE milestone_id = $1) OR EXISTS (SELECT 1 FROM future_activity_logs WHERE milestone_id = $1)`, message: 'This Milestone is linked to Activities or logs. Remove those links first.' },
  }[entity as 'activity' | 'project' | 'item' | 'milestone']
  if (!config) return { ok: false, message: 'Invalid entity.' }
  const client = await getDbPool().connect()
  try {
    await client.query('BEGIN')
    const current = await client.query<{ name: string }>(`SELECT ${config.title} AS name FROM ${config.table} WHERE id = $1 AND user_id = $2 FOR UPDATE`, [id, userId])
    const name = current.rows[0]?.name
    if (!name) { await client.query('ROLLBACK'); return { ok: false, message: 'Record not found.' } }
    if (value(data, 'confirmation') !== name) { await client.query('ROLLBACK'); return { ok: false, message: 'Type the name exactly to confirm.' } }
    const blocked = await client.query(`SELECT ${config.blocker} AS blocked`, [id])
    if (blocked.rows[0]?.blocked) { await client.query('ROLLBACK'); return { ok: false, message: config.message } }
    if (entity === 'activity') {
      await client.query(`DELETE FROM future_schedule_exceptions WHERE user_id = $1 AND series_id IN (SELECT series_id FROM future_schedules WHERE activity_id = $2)`, [userId, id])
    }
    await client.query(`DELETE FROM ${config.table} WHERE id = $1 AND user_id = $2`, [id, userId])
    await client.query('COMMIT')
    refresh()
    return { ok: true, message: 'Deleted.' }
  } catch (error) {
    await client.query('ROLLBACK')
    if (error && typeof error === 'object' && 'code' in error && error.code === '23503') return { ok: false, message: config.message }
    throw error
  } finally { client.release() }
}

function scheduleInput(data: FormData) {
  const recurrence = needed(data, 'recurrence')
  if (!['daily', 'weekdays', 'once', 'monthly'].includes(recurrence)) throw new Error('Invalid recurrence')
  const weekdays = data.getAll('weekdays').map((day) => Number(day)).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
  if (recurrence === 'weekdays' && !weekdays.length) throw new Error('Select at least one weekday')
  const monthDay = recurrence === 'monthly' ? Number(needed(data, 'monthDay')) : null
  if (monthDay !== null && (!Number.isInteger(monthDay) || monthDay < 1 || monthDay > 31)) throw new Error('Choose a day from 1 to 31')
  const start = needed(data, 'effectiveFrom')
  const oneTimeOn = recurrence === 'once' ? needed(data, 'oneTimeOn') : null
  if (!validDate(start) || (oneTimeOn && !validDate(oneTimeOn))) throw new Error('Invalid date')
  if (oneTimeOn && oneTimeOn < start) throw new Error('One-time date must be on or after start date')
  const localTime = optional(data, 'localTime')
  if (localTime && !/^\d{2}:\d{2}$/.test(localTime)) throw new Error('Invalid time')
  return { recurrence, weekdays, monthDay, start, oneTimeOn, localTime }
}

export async function createSchedule(data: FormData) {
  const userId = await requireFutureUser()
  const activityId = needed(data, 'activityId')
  await owned(userId, 'future_activities', activityId)
  const input = scheduleInput(data)
  await query(`INSERT INTO future_schedules (user_id, activity_id, series_id, version, recurrence, weekdays, month_day, one_time_on, local_time, effective_from)
    VALUES ($1,$2,$3,1,$4,$5,$6,$7,$8,$9)`, [userId, activityId, randomUUID(), input.recurrence, input.weekdays, input.monthDay, input.oneTimeOn, input.localTime, input.start])
  refresh()
}

export async function addActivityToDay(data: FormData) {
  const userId = await requireFutureUser()
  const activityId = needed(data, 'activityId')
  const localDate = needed(data, 'localDate')
  if (!validDate(localDate)) throw new Error('Invalid date')

  const activity = await query(`
    SELECT a.id FROM future_activities a
    JOIN future_streams s ON s.id = a.stream_id AND s.user_id = a.user_id
    WHERE a.id = $1 AND a.user_id = $2 AND a.status = 'active' AND s.status = 'active'
  `, [activityId, userId])
  if (!activity.rowCount) throw new Error('Activity is not available')

  const day = await getFutureDay(userId, localDate)
  if (day.due.some(({ activity: due }) => due.id === activityId)) throw new Error('This Activity is already on the checklist for that date')

  await query(`INSERT INTO future_schedules
    (user_id, activity_id, series_id, version, recurrence, one_time_on, effective_from)
    VALUES ($1, $2, $3, 1, 'once', $4, $4)`, [userId, activityId, randomUUID(), localDate])
  refresh()
}

export async function removeActivityFromDay(data: FormData): Promise<{ ok: boolean; message: string }> {
  const userId = await requireFutureUser()
  const scheduleId = value(data, 'scheduleId')
  const localDate = value(data, 'localDate')
  const confirmation = value(data, 'confirmation')
  if (!scheduleId || !validDate(localDate)) return { ok: false, message: 'Invalid checklist entry.' }

  const day = await getFutureDay(userId, localDate)
  const entry = day.due.find(({ schedule }) => schedule.id === scheduleId)
  if (!entry) return { ok: false, message: 'Activity is not on this date.' }
  if (confirmation !== entry.activity.name) return { ok: false, message: 'Type the Activity name exactly.' }

  const client = await getDbPool().connect()
  try {
    await client.query('BEGIN')
    const schedule = await client.query<{ id: string; series_id: string; recurrence: string }>(
      'SELECT id, series_id, recurrence FROM future_schedules WHERE id = $1 AND user_id = $2 FOR UPDATE', [scheduleId, userId])
    const row = schedule.rows[0]
    if (!row) throw new Error('Schedule not found')
    await client.query(`DELETE FROM future_activity_logs
      WHERE user_id = $1 AND schedule_id = $2 AND scheduled_on = $3 AND measurement_kind = 'checklist'`, [userId, scheduleId, localDate])
    if (row.recurrence === 'once') {
      await client.query('DELETE FROM future_schedules WHERE id = $1 AND user_id = $2', [scheduleId, userId])
    } else {
      const moved = await client.query<{ occurrence_on: string }>(`
        SELECT occurrence_on::text AS occurrence_on FROM future_schedule_exceptions
        WHERE user_id = $1 AND series_id = $2 AND action = 'reschedule' AND replacement_on = $3
        LIMIT 1`, [userId, row.series_id, localDate])
      const occurrenceOn = moved.rows[0]?.occurrence_on ?? localDate
      await client.query(`INSERT INTO future_schedule_exceptions (user_id, series_id, occurrence_on, action)
        VALUES ($1, $2, $3, 'skip') ON CONFLICT (user_id, series_id, occurrence_on)
        DO UPDATE SET action = 'skip', replacement_on = NULL, replacement_time = NULL`, [userId, row.series_id, occurrenceOn])
    }
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  refresh()
  return { ok: true, message: 'Removed from this date.' }
}

export async function reviseSchedule(data: FormData) {
  const userId = await requireFutureUser()
  const scheduleId = needed(data, 'scheduleId')
  const input = scheduleInput(data)
  const client = await getDbPool().connect()
  try {
    await client.query('BEGIN')
    const current = await client.query<{ id: string; activity_id: string; series_id: string; version: number; effective_from: string }>(
      'SELECT id, activity_id, series_id, version, effective_from::text AS effective_from FROM future_schedules WHERE id = $1 AND user_id = $2 FOR UPDATE', [scheduleId, userId])
    const row = current.rows[0]
    if (!row || input.start <= row.effective_from) throw new Error('Choose a date after the current version starts')
    const later = await client.query('SELECT 1 FROM future_schedules WHERE series_id = $1 AND version > $2', [row.series_id, row.version])
    if (later.rowCount) throw new Error('Revise the latest Schedule version')
    await client.query("UPDATE future_schedules SET effective_until = ($1::date - INTERVAL '1 day')::date WHERE id = $2", [input.start, scheduleId])
    await client.query(`INSERT INTO future_schedules (user_id, activity_id, series_id, version, recurrence, weekdays, month_day, one_time_on, local_time, effective_from)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [userId, row.activity_id, row.series_id, row.version + 1, input.recurrence, input.weekdays, input.monthDay, input.oneTimeOn, input.localTime, input.start])
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  refresh()
}

export async function setScheduleException(data: FormData) {
  const userId = await requireFutureUser()
  const scheduleId = needed(data, 'scheduleId')
  const schedule = await query<Schedule>('SELECT *, one_time_on::text AS one_time_on, effective_from::text AS effective_from, effective_until::text AS effective_until FROM future_schedules WHERE id = $1 AND user_id = $2', [scheduleId, userId])
  const row = schedule.rows[0]
  if (!row) throw new Error('Schedule not found')
  const occurrenceOn = needed(data, 'occurrenceOn')
  const action = needed(data, 'action')
  const replacementOn = optional(data, 'replacementOn')
  if (!validDate(occurrenceOn) || !scheduleMatches(row, occurrenceOn)) throw new Error('Date is not an occurrence of this Schedule')
  if (!['skip', 'reschedule'].includes(action) || (action === 'reschedule' && (!replacementOn || !validDate(replacementOn)))) throw new Error('Invalid exception')
  await query(`INSERT INTO future_schedule_exceptions (user_id, series_id, occurrence_on, action, replacement_on, replacement_time)
    VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (user_id, series_id, occurrence_on)
    DO UPDATE SET action = EXCLUDED.action, replacement_on = EXCLUDED.replacement_on, replacement_time = EXCLUDED.replacement_time`,
  [userId, row.series_id, occurrenceOn, action, action === 'reschedule' ? replacementOn : null, action === 'reschedule' ? optional(data, 'replacementTime') : null])
  refresh()
}

export async function setEntityStatus(data: FormData) {
  const userId = await requireFutureUser()
  const entity = needed(data, 'entity')
  const id = needed(data, 'id')
  const status = needed(data, 'status')
  const options: Record<string, { table: string; states: string[] }> = {
    stream: { table: 'future_streams', states: ['active', 'archived'] },
    project: { table: 'future_projects', states: ['active', 'paused', 'completed', 'archived'] },
    milestone: { table: 'future_milestones', states: ['open', 'completed'] },
    item: { table: 'future_trackable_items', states: ['active', 'paused', 'completed', 'archived'] },
    activity: { table: 'future_activities', states: ['active', 'paused', 'archived'] },
    schedule: { table: 'future_schedules', states: ['active', 'paused'] },
  }
  const option = options[entity]
  if (!option || !option.states.includes(status)) throw new Error('Invalid status')
  const completedOn = entity === 'project' || entity === 'milestone' ? ", completed_on = CASE WHEN $1 = 'completed' THEN COALESCE(completed_on, CURRENT_DATE) ELSE NULL END" : ''
  const result = await query(`UPDATE ${option.table} SET status = $1${completedOn} WHERE id = $2 AND user_id = $3 RETURNING id`, [status, id, userId])
  if (!result.rowCount) throw new Error('Record not found')
  refresh()
}

export async function recordActivity(data: FormData) {
  const userId = await requireFutureUser()
  const activityId = needed(data, 'activityId')
  const localDate = value(data, 'localDate') || jakartaDate()
  if (!validDate(localDate)) throw new Error('Invalid date')
  const scheduleId = optional(data, 'scheduleId')
  const itemId = optional(data, 'trackableItemId')
  const duration = number(data, 'durationMinutes')
  const pages = number(data, 'pagesRead')
  const latestPage = number(data, 'latestPage')
  const quantity = number(data, 'quantity')
  const distance = number(data, 'distanceKm')
  const percentage = number(data, 'percentage')
  if (latestPage !== null && !Number.isInteger(latestPage)) throw new Error('Latest page must be a whole number')
  if (percentage !== null && percentage > 100) throw new Error('Percentage exceeds 100')
  const client = await getDbPool().connect()
  try {
    await client.query('BEGIN')
    const activities = await client.query<{ id: string; name: string; stream_id: string; project_id: string | null; milestone_id: string | null; trackable_item_id: string | null; measurement_kind: string; status: string; stream_name: string; life_domain_id: string; life_domain_name: string; project_name: string | null; milestone_name: string | null }>(`
      SELECT a.*, s.name AS stream_name, s.life_domain_id, d.name AS life_domain_name,
        p.name AS project_name, m.name AS milestone_name
      FROM future_activities a JOIN future_streams s ON s.id = a.stream_id
      JOIN future_life_domains d ON d.id = s.life_domain_id
      LEFT JOIN future_projects p ON p.id = a.project_id
      LEFT JOIN future_milestones m ON m.id = a.milestone_id
      WHERE a.id = $1 AND a.user_id = $2`, [activityId, userId])
    const activity = activities.rows[0]
    if (!activity || activity.status === 'archived') throw new Error('Activity not available')
    if ((activity.measurement_kind === 'duration' && duration === null) ||
      (activity.measurement_kind === 'pages' && pages === null && latestPage === null) ||
      (activity.measurement_kind === 'quantity' && quantity === null) ||
      (activity.measurement_kind === 'distance' && distance === null) ||
      (activity.measurement_kind === 'percentage' && percentage === null)) throw new Error('Enter the configured measurement')
    const selectedItemId = itemId ?? activity.trackable_item_id
    const item = selectedItemId ? (await client.query<{ id: string; stream_id: string; title: string; total_pages: number | null; current_page: number }>(
      'SELECT id, stream_id, title, total_pages, current_page FROM future_trackable_items WHERE id = $1 AND user_id = $2 FOR UPDATE', [selectedItemId, userId])).rows[0] : null
    if (selectedItemId && (!item || item.stream_id !== activity.stream_id)) throw new Error('Trackable Item belongs to another Stream')
    let schedule: Schedule | null = null
    if (scheduleId) {
      schedule = (await client.query<Schedule>('SELECT *, one_time_on::text AS one_time_on, effective_from::text AS effective_from, effective_until::text AS effective_until FROM future_schedules WHERE id = $1 AND activity_id = $2 AND user_id = $3', [scheduleId, activityId, userId])).rows[0] ?? null
      if (!schedule) throw new Error('Schedule not found')
      const scheduleRow = schedule
      const exceptions = await client.query<{ occurrence_on: string; action: string; replacement_on: string | null; replacement_time: string | null }>('SELECT occurrence_on::text AS occurrence_on, action, replacement_on::text AS replacement_on, replacement_time FROM future_schedule_exceptions WHERE user_id = $1 AND series_id = $2 AND (occurrence_on = $3 OR replacement_on = $3)', [userId, schedule.series_id, localDate])
      const direct = scheduleMatches(schedule, localDate) && !exceptions.rows.some((entry) => entry.occurrence_on === localDate && (entry.action === 'skip' || entry.action === 'reschedule'))
      const moved = exceptions.rows.some((entry) => entry.action === 'reschedule' && entry.replacement_on === localDate && scheduleMatches(scheduleRow, entry.occurrence_on))
      if (!direct && !moved) throw new Error('Activity is not scheduled for this date')
      if (moved && !direct) schedule = { ...schedule, local_time: exceptions.rows.find((entry) => entry.action === 'reschedule' && entry.replacement_on === localDate)?.replacement_time ?? schedule.local_time }
    }
    if (item && latestPage !== null) {
      if (latestPage < item.current_page || (item.total_pages !== null && latestPage > item.total_pages)) throw new Error('Latest page is outside current progress or total pages')
      await client.query('UPDATE future_trackable_items SET current_page = $1, updated_at = now() WHERE id = $2', [latestPage, item.id])
    }
    if (item && percentage !== null) await client.query('UPDATE future_trackable_items SET progress_percent = $1, updated_at = now() WHERE id = $2', [percentage, item.id])
    const occurredAt = `${localDate}T${value(data, 'occurredTime') || new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())}:00+07:00`
    await client.query(`INSERT INTO future_activity_logs (
      user_id, activity_id, stream_id, life_domain_id, project_id, milestone_id, trackable_item_id, schedule_id,
      scheduled_on, scheduled_time, occurred_at, local_date, measurement_kind, duration_minutes, pages_read,
      latest_page, quantity, distance_km, percentage, notes, activity_name, stream_name, life_domain_name,
      project_name, milestone_name, trackable_item_title
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26)
    ON CONFLICT DO NOTHING`, [userId, activity.id, activity.stream_id, activity.life_domain_id, activity.project_id,
      activity.milestone_id, selectedItemId, schedule?.id ?? null, schedule ? localDate : null, schedule?.local_time ?? null,
      occurredAt, localDate, activity.measurement_kind, duration, pages, latestPage, quantity, distance, percentage,
      optional(data, 'notes'), activity.name, activity.stream_name, activity.life_domain_name, activity.project_name,
      activity.milestone_name, item?.title ?? null])
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  refresh()
}

export async function uncheckActivity(data: FormData) {
  const userId = await requireFutureUser()
  const logId = needed(data, 'logId')
  await query(`DELETE FROM future_activity_logs
    WHERE id = $1 AND user_id = $2 AND measurement_kind = 'checklist' AND schedule_id IS NOT NULL`, [logId, userId])
  refresh()
}

export async function createActivityForDay(data: FormData) {
  const userId = await requireFutureUser()
  const streamId = needed(data, 'streamId')
  const name = needed(data, 'name')
  const localDate = value(data, 'localDate') || jakartaDate()
  if (!validDate(localDate)) throw new Error('Invalid date')
  const client = await getDbPool().connect()
  try {
    await client.query('BEGIN')
    const stream = (await client.query<{ id: string; name: string; life_domain_id: string; domain_name: string }>(`
      SELECT s.id, s.name, s.life_domain_id, d.name AS domain_name
      FROM future_streams s JOIN future_life_domains d ON d.id = s.life_domain_id
      WHERE s.id = $1 AND s.user_id = $2 AND s.status = 'active'`, [streamId, userId])).rows[0]
    if (!stream) throw new Error('Stream not found')
    const duplicate = await client.query('SELECT 1 FROM future_activities WHERE user_id = $1 AND stream_id = $2 AND lower(name) = lower($3) LIMIT 1', [userId, streamId, name])
    if (duplicate.rowCount) throw new Error('An Activity with this name already exists in the Stream. Choose it from Existing Activity.')
    const activity = (await client.query<{ id: string }>(`
      INSERT INTO future_activities (user_id, stream_id, name, notes, measurement_kind)
      VALUES ($1, $2, $3, $4, 'checklist') RETURNING id`, [userId, streamId, name, optional(data, 'notes')])).rows[0]
    await client.query(`INSERT INTO future_schedules
      (user_id, activity_id, series_id, version, recurrence, one_time_on, effective_from)
      VALUES ($1, $2, $3, 1, 'once', $4, $4)`, [userId, activity.id, randomUUID(), localDate])
    await client.query('COMMIT')
  } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  refresh()
}
