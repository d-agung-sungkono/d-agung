import FutureSearchSelect from '@/components/os/future-search-select'
import { createMilestone, createProject, setEntityStatus, updateMilestone, updateProject } from '@/app/os/(protected)/future/actions'
import FutureAddModal from '@/components/os/future-add-modal'
import FutureCatalogFilters from '@/components/os/future-catalog-filters'
import FutureDeleteEntity from '@/components/os/future-delete-entity'
import styles from '@/components/os/future.module.css'
import { getFutureBase, requireFutureUser } from '@/lib/future'

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ q?: string; domain?: string }> }) {
  const userId = await requireFutureUser()
  const [data, params] = await Promise.all([getFutureBase(userId), searchParams])
  const search = (params.q ?? '').trim().toLocaleLowerCase()
  const visible = data.projects.filter((project) => {
    const stream = data.streams.find((entry) => entry.id === project.stream_id)
    const domain = data.domains.find((entry) => entry.id === stream?.life_domain_id)
    if (params.domain && domain?.key !== params.domain) return false
    return !search || `${project.name} ${stream?.name ?? ''} ${project.objective ?? ''}`.toLocaleLowerCase().includes(search)
  })

  return <>
    <header className={styles.top}><div><p className={styles.eyebrow}>Daily</p><h1 className={styles.title}>Projects & Milestones</h1><p className={styles.sub}>Use Projects when an initiative has a defined objective.</p></div>
      <div className={styles.headerActions}>
        <FutureAddModal action={createProject} disabled={!data.streams.length} label="Add Project" title="Add Project">
          <label>Stream<FutureSearchSelect label="Stream" name="streamId" options={data.streams.filter((stream) => stream.status === 'active').map((stream) => ({ value: stream.id, label: stream.name }))} required /></label>
          <label>Name<input name="name" required /></label><label>Objective<textarea name="objective" /></label>
        </FutureAddModal>
        <FutureAddModal action={createMilestone} disabled={!data.projects.length} label="Add Milestone" title="Add Milestone" variant="secondary">
          <label>Project<FutureSearchSelect label="Project" name="projectId" options={data.projects.map((project) => ({ value: project.id, label: project.name }))} required /></label>
          <label>Name<input name="name" required /></label><label>Target date (optional)<input name="targetOn" type="date" /></label>
        </FutureAddModal>
      </div>
    </header>
    <FutureCatalogFilters domain={params.domain} domains={data.domains} path="/os/future/projects" q={params.q} />
    <p className={styles.muted}>{visible.length} Projects shown</p>
    {visible.length ? data.domains.map((domain) => {
      const projects = visible.filter((project) => data.streams.find((stream) => stream.id === project.stream_id)?.life_domain_id === domain.id)
      if (!projects.length) return null
      return <section className={`${styles.domainGroup} ${styles[`domain_${domain.key}`]}`} key={domain.id}>
        <div className={styles.domainGroupHeader}><h2>{domain.name}</h2><span>{projects.length} Projects</span></div>
        <div className={styles.grid}>{projects.map((project) => {
          const stream = data.streams.find((entry) => entry.id === project.stream_id)
          return <article className={`${styles.card} ${styles.streamCard}`} key={project.id}>
            <p className={styles.eyebrow}>{stream?.name}</p><h3>{project.name}</h3><p className={styles.muted}>{project.objective}</p>
            <form action={setEntityStatus} className={styles.form}><input name="entity" type="hidden" value="project" /><input name="id" type="hidden" value={project.id} /><label>Status<FutureSearchSelect defaultValue={project.status} label="Status" name="status" options={[{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }, { value: 'completed', label: 'Completed' }, { value: 'archived', label: 'Archived' }]} /></label><button className={styles.quiet}>Save</button></form>
            <div className={styles.entityActions}>
              <FutureAddModal action={updateProject} label="Edit" showPlus={false} submitLabel="Save changes" title={`Edit ${project.name}`} variant="secondary">
                <input name="id" type="hidden" value={project.id} />
                <label>Stream<FutureSearchSelect defaultValue={project.stream_id} label="Stream" name="streamId" options={data.streams.map((entry) => ({ value: entry.id, label: entry.name }))} required /></label>
                <label>Name<input defaultValue={project.name} name="name" required /></label>
                <label>Objective<textarea defaultValue={project.objective ?? ''} name="objective" /></label>
              </FutureAddModal>
              <FutureDeleteEntity entity="project" id={project.id} name={project.name} />
            </div>
            {data.milestones.filter((milestone) => milestone.project_id === project.id).map((milestone) => <div className={styles.row} key={milestone.id}>
              <div className={styles.rowMain}><strong>{milestone.name}</strong><span className={styles.muted}>{milestone.target_on ? `Target ${milestone.target_on}` : 'No target date'}</span></div>
              <div className={styles.entityActions}>
                <form action={setEntityStatus} className={styles.form}><input name="entity" type="hidden" value="milestone" /><input name="id" type="hidden" value={milestone.id} /><FutureSearchSelect defaultValue={milestone.status} label={`${milestone.name} status`} name="status" options={[{ value: 'open', label: 'Open' }, { value: 'completed', label: 'Completed' }]} /><button className={styles.quiet}>Save</button></form>
                <FutureAddModal action={updateMilestone} label="Edit" showPlus={false} submitLabel="Save changes" title={`Edit ${milestone.name}`} variant="secondary">
                  <input name="id" type="hidden" value={milestone.id} />
                  <label>Project<FutureSearchSelect defaultValue={milestone.project_id} label="Project" name="projectId" options={data.projects.map((entry) => ({ value: entry.id, label: entry.name }))} required /></label>
                  <label>Name<input defaultValue={milestone.name} name="name" required /></label>
                  <label>Target date (optional)<input defaultValue={milestone.target_on ?? ''} name="targetOn" type="date" /></label>
                </FutureAddModal>
                <FutureDeleteEntity entity="milestone" id={milestone.id} name={milestone.name} />
              </div>
            </div>)}
          </article>
        })}</div>
      </section>
    }) : <p className={styles.empty}>No Projects match these filters.</p>}
  </>
}
