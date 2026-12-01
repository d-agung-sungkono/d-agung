import FutureSearchSelect from '@/components/os/future-search-select'
import { createItem, setEntityStatus, updateItem } from '@/app/os/(protected)/future/actions'
import FutureAddModal from '@/components/os/future-add-modal'
import FutureCatalogFilters from '@/components/os/future-catalog-filters'
import FutureDeleteEntity from '@/components/os/future-delete-entity'
import styles from '@/components/os/future.module.css'
import { getFutureBase, requireFutureUser } from '@/lib/future'

export default async function ItemsPage({ searchParams }: { searchParams: Promise<{ q?: string; domain?: string }> }) {
  const userId = await requireFutureUser()
  const [data, params] = await Promise.all([getFutureBase(userId), searchParams])
  const search = (params.q ?? '').trim().toLocaleLowerCase()
  const visible = data.items.filter((item) => {
    const stream = data.streams.find((entry) => entry.id === item.stream_id)
    const domain = data.domains.find((entry) => entry.id === stream?.life_domain_id)
    if (params.domain && domain?.key !== params.domain) return false
    return !search || `${item.title} ${stream?.name ?? ''} ${item.type}`.toLocaleLowerCase().includes(search)
  })

  return <>
    <header className={styles.top}><div><p className={styles.eyebrow}>Daily</p><h1 className={styles.title}>Trackable Items</h1><p className={styles.sub}>Keep progress across sessions, including multiple books or papers at once.</p></div>
      <FutureAddModal action={createItem} disabled={!data.streams.length} label="Add Trackable Item" title="Add Trackable Item">
        <label>Stream<FutureSearchSelect label="Stream" name="streamId" options={data.streams.filter((stream) => stream.status === 'active').map((stream) => ({ value: stream.id, label: stream.name }))} required /></label>
        <label>Type<FutureSearchSelect defaultValue="book" label="Type" name="type" options={[{ value: 'book', label: 'Book' }, { value: 'journal_paper', label: 'Journal paper' }, { value: 'other', label: 'Other' }]} /></label>
        <label>Title<input name="title" required /></label><label>Total pages (optional)<input min="1" name="totalPages" type="number" /></label><label>Author (optional)<input name="author" /></label><label>URL (optional)<input name="url" type="url" /></label>
      </FutureAddModal>
    </header>
    <FutureCatalogFilters domain={params.domain} domains={data.domains} path="/os/future/items" q={params.q} />
    <p className={styles.muted}>{visible.length} Trackable Items shown</p>
    {visible.length ? data.domains.map((domain) => {
      const items = visible.filter((item) => data.streams.find((stream) => stream.id === item.stream_id)?.life_domain_id === domain.id)
      if (!items.length) return null
      return <section className={`${styles.domainGroup} ${styles[`domain_${domain.key}`]}`} key={domain.id}>
        <div className={styles.domainGroupHeader}><h2>{domain.name}</h2><span>{items.length} Trackable Items</span></div>
        <div className={styles.grid}>{items.map((item) => {
          const stream = data.streams.find((entry) => entry.id === item.stream_id)
          return <article className={`${styles.card} ${styles.streamCard}`} key={item.id}><p className={styles.eyebrow}>{stream?.name}</p><h3>{item.title}</h3><p className={styles.muted}>{item.type}{typeof item.metadata?.author === 'string' && item.metadata.author ? ` · ${item.metadata.author}` : ''}</p>{item.total_pages ? <p>Page {item.current_page} of {item.total_pages}</p> : <p>Current page: {item.current_page}{item.progress_percent !== null ? ` · ${item.progress_percent}%` : ''}</p>}<form action={setEntityStatus} className={styles.form}><input name="entity" type="hidden" value="item" /><input name="id" type="hidden" value={item.id} /><label>Status<FutureSearchSelect defaultValue={item.status} label="Status" name="status" options={[{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }, { value: 'completed', label: 'Completed' }, { value: 'archived', label: 'Archived' }]} /></label><button className={styles.quiet}>Save</button></form>
            <div className={styles.entityActions}>
              <FutureAddModal action={updateItem} label="Edit" showPlus={false} submitLabel="Save changes" title={`Edit ${item.title}`} variant="secondary">
                <input name="id" type="hidden" value={item.id} />
                <label>Stream<FutureSearchSelect defaultValue={item.stream_id} label="Stream" name="streamId" options={data.streams.map((entry) => ({ value: entry.id, label: entry.name }))} required /></label>
                <label>Type<FutureSearchSelect defaultValue={item.type} label="Type" name="type" options={[{ value: 'book', label: 'Book' }, { value: 'journal_paper', label: 'Journal paper' }, { value: 'other', label: 'Other' }]} /></label>
                <label>Title<input defaultValue={item.title} name="title" required /></label>
                <label>Total pages (optional)<input defaultValue={item.total_pages ?? ''} min="1" name="totalPages" type="number" /></label>
                <label>Current page<input defaultValue={item.current_page} min="0" name="currentPage" type="number" /></label>
                <label>Progress % (optional)<input defaultValue={item.progress_percent ?? ''} max="100" min="0" name="progressPercent" step="any" type="number" /></label>
                <label>Author (optional)<input defaultValue={typeof item.metadata?.author === 'string' ? item.metadata.author : ''} name="author" /></label>
                <label>URL (optional)<input defaultValue={typeof item.metadata?.url === 'string' ? item.metadata.url : ''} name="url" type="url" /></label>
              </FutureAddModal>
              <FutureDeleteEntity entity="item" id={item.id} name={item.title} />
            </div>
          </article>
        })}</div>
      </section>
    }) : <p className={styles.empty}>No Trackable Items match these filters.</p>}
  </>
}
