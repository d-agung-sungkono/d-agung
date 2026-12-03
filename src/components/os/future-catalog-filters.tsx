import Link from 'next/link'

import FutureSearchSelect from './future-search-select'
import styles from './future.module.css'

type DomainOption = { key: string; name: string }

export default function FutureCatalogFilters({ domains, domain, q, path, hidden = {} }: {
  domains: DomainOption[]
  domain?: string
  q?: string
  path: string
  hidden?: Record<string, string>
}) {
  return <form className={styles.catalogFilters} method="get">
    {Object.entries(hidden).map(([key, value]) => <input key={key} name={key} type="hidden" value={value} />)}
    <label>Search<input defaultValue={q ?? ''} name="q" placeholder="Search by name…" type="search" /></label>
    <label>Area<FutureSearchSelect clearable defaultValue={domain} label="Area" name="domain" options={domains.map((entry) => ({ value: entry.key, label: entry.name }))} placeholder="All Areas" /></label>
    <button type="submit">Apply filters</button>
    {(q || domain) ? <Link href={`${path}?${new URLSearchParams(hidden)}`}>Clear</Link> : null}
  </form>
}
