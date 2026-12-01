import { jakartaDate, validDate } from './future'

export function getRange(params: { from?: string; to?: string }) {
  const today = jakartaDate()
  const start = new Date(`${today}T12:00:00Z`)
  start.setUTCDate(start.getUTCDate() - 29)
  const from = validDate(params.from ?? '') ? params.from! : start.toISOString().slice(0, 10)
  const to = validDate(params.to ?? '') ? params.to! : today
  return from <= to ? { from, to } : { from: to, to: from }
}
