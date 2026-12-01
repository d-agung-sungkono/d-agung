import { futureDomainBrand } from '@/lib/future-domain-brand'

type Focus = { key: string; active_days: number }

const center = { x: 250, y: 210 }
const radius = 136
const angle = (index: number) => (-Math.PI / 2) + index * (Math.PI / 3)
const point = (index: number, distance: number) => ({
  x: center.x + Math.cos(angle(index)) * distance,
  y: center.y + Math.sin(angle(index)) * distance,
})
const polygon = (distance: number) => futureDomainBrand.map((_, index) => {
  const p = point(index, distance)
  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
}).join(' ')

export default function FutureWeeklyRadar({ focus }: { focus: Focus[] }) {
  const byKey = new Map(focus.map((entry) => [entry.key, entry.active_days]))
  const shape = futureDomainBrand.map((domain, index) => {
    const activeDays = Math.min(7, Math.max(0, byKey.get(domain.key) ?? 0))
    const p = point(index, activeDays / 7 * radius)
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`
  }).join(' ')

  return <svg aria-label="Radar chart of days with Activity Logs in each area during the last seven days" role="img" viewBox="0 0 500 425">
    <title>Weekly focus, last 7 days</title>
    {[1, 3, 5, 7].map((day) => <polygon fill={day === 7 ? '#fafbfa' : 'none'} key={day} points={polygon(day / 7 * radius)} stroke="#e2e7e3" strokeWidth="1" />)}
    {futureDomainBrand.map((domain, index) => {
      const outer = point(index, radius)
      const label = point(index, radius + 38)
      const count = byKey.get(domain.key) ?? 0
      return <g key={domain.key}>
        <line stroke="#e2e7e3" x1={center.x} x2={outer.x} y1={center.y} y2={outer.y} />
        <circle cx={outer.x} cy={outer.y} fill={domain.color} r="4" />
        <text dominantBaseline="middle" fill={domain.color} fontSize="13" fontWeight="700" textAnchor={label.x < center.x - 12 ? 'end' : label.x > center.x + 12 ? 'start' : 'middle'} x={label.x} y={label.y}>{domain.shortName}</text>
        <title>{domain.name}: {count} of 7 days with logs</title>
      </g>
    })}
    <polygon fill="rgba(35, 42, 37, .13)" points={shape} stroke="#252d27" strokeLinejoin="round" strokeWidth="2.5" />
    {futureDomainBrand.map((domain, index) => {
      const count = Math.min(7, Math.max(0, byKey.get(domain.key) ?? 0))
      const p = point(index, count / 7 * radius)
      return <circle cx={p.x} cy={p.y} fill={domain.color} key={domain.key} r="5.5" stroke="white" strokeWidth="2" />
    })}
  </svg>
}
