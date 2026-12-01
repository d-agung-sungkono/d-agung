import FutureSearchSelect from '@/components/os/future-search-select'
import Link from 'next/link'

import { createStream, setEntityStatus } from '@/app/os/(protected)/future/actions'
import FutureAddModal from '@/components/os/future-add-modal'
import FutureCatalogFilters from '@/components/os/future-catalog-filters'
import DeleteStreamButton from '@/components/os/future-delete-stream'
import styles from '@/components/os/future.module.css'
import { getFutureBase, getFutureLogs, getStreamLastActivity, requireFutureUser } from '@/lib/future'
import { getRange } from '@/lib/future-range'

export default async function StreamsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; domain?: string; q?: string; add?: string }> }) {
  const userId = await requireFutureUser()
  const params = await searchParams
  const range = getRange(params)
  const [data, logs, lastActivity] = await Promise.all([getFutureBase(userId), getFutureLogs(userId, range.from, range.to), getStreamLastActivity(userId)])
  const selectedDomain = data.domains.find((domain) => domain.key === params.domain)
  const search = (params.q ?? '').trim().toLocaleLowerCase()
  const visible = data.streams.filter((stream) => {
    if (selectedDomain && stream.life_domain_id !== selectedDomain.id) return false
    return !search || `${stream.name} ${stream.description ?? ''}`.toLocaleLowerCase().includes(search)
  })

  return <>
    <header className={styles.top}><div><p className={styles.eyebrow}>Daily</p><h1 className={styles.title}>Stream Recap</h1><p className={styles.sub}>See what received attention, with counts and recorded time kept separate.</p></div>
      <FutureAddModal action={createStream} initiallyOpen={params.add === '1'} label="Add Stream" title="Add Stream">
        <label>Area<FutureSearchSelect defaultValue={selectedDomain?.id ?? undefined} label="Area" name="lifeDomainId" options={data.domains.map((domain) => ({ value: domain.id, label: domain.name }))} required /></label>
        <label>Name<input name="name" required /></label><label>Description<textarea name="description" /></label>
      </FutureAddModal>
    </header>

    <div className={styles.overviewToolbar}><div><p className={styles.toolbarLabel}>Overview</p><p className={styles.toolbarHint}>{visible.length} Streams shown</p></div>
      <form className={`${styles.form} ${styles.rangeForm}`}><input name="q" type="hidden" value={params.q ?? ''} /><input name="domain" type="hidden" value={params.domain ?? ''} /><label>From<input defaultValue={range.from} name="from" type="date" /></label><label>To<input defaultValue={range.to} name="to" type="date" /></label><button>Apply range</button></form>
    </div>
    <FutureCatalogFilters domain={params.domain} domains={data.domains} hidden={{ from: range.from, to: range.to }} path="/os/future/streams" q={params.q} />

    {visible.length ? data.domains.map((domain) => {
      const streams = visible.filter((stream) => stream.life_domain_id === domain.id)
      if (!streams.length) return null
      return <section className={`${styles.domainGroup} ${styles[`domain_${domain.key}`]}`} key={domain.id}>
        <div className={styles.domainGroupHeader}><h2>{domain.name}</h2><span>{streams.length} Streams</span></div>
        <div className={styles.grid}>{streams.map((stream) => {
          const recent = logs.filter((log) => log.stream_id === stream.id)
          const minutes = recent.reduce((sum, log) => sum + Number(log.duration_minutes ?? 0), 0)
          const last = lastActivity.get(stream.id) ?? 'Never logged'
          const hasRelatedData = data.projects.some((project) => project.stream_id === stream.id) || data.activities.some((activity) => activity.stream_id === stream.id) || data.items.some((item) => item.stream_id === stream.id) || lastActivity.has(stream.id)
          return <article className={`${styles.card} ${styles.streamCard}`} key={stream.id}><p className={styles.eyebrow}>{domain.name}</p><h3><Link className={styles.link} href={`/os/future/streams/${stream.id}?from=${range.from}&to=${range.to}`}>{stream.name}</Link></h3><p className={styles.muted}>{stream.description}</p><p>{recent.length} Activity Logs · {minutes} minutes recorded</p><p className={styles.muted}>Last Activity Log: {last}</p><div className={styles.streamActions}><form action={setEntityStatus} className={styles.form}><input name="entity" type="hidden" value="stream" /><input name="id" type="hidden" value={stream.id} /><label>Status<FutureSearchSelect defaultValue={stream.status} label="Status" name="status" options={[{ value: 'active', label: 'Active' }, { value: 'archived', label: 'Archived' }]} /></label><button className={styles.quiet}>Save</button></form><DeleteStreamButton hasRelatedData={hasRelatedData} id={stream.id} name={stream.name} /></div></article>
        })}</div>
      </section>
    }) : <p className={styles.empty}>No Streams match these filters.</p>}
  </>
}
