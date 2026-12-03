import Link from 'next/link'
import type { Metadata } from 'next'

import { systems } from '@/data/systems'

import styles from './systems.module.css'

export const metadata: Metadata = {
  title: 'Systems',
  description: 'A selected index of software systems and products built by D. Agung Sungkono for real operational workloads.',
  alternates: { canonical: '/systems' },
  openGraph: { title: 'Systems | D. Agung Sungkono', description: 'Software systems and products built for real operational workloads.', url: '/systems' },
}

function formatStatus(status: string): string {
  if (status.trim() === 'running') return 'launching'
  return status.trim().replace('-', ' ')
}

export default function SystemsPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Systems</p>
        <h1 className={styles.title}>Real systems built for operational impact.</h1>
        <p className={styles.intro}>
          A working index of platforms designed to carry real workloads, adapt
          to change, and stay reliable over time.
        </p>
      </header>

      <section aria-label="Systems list">
        <ul className={styles.list}>
          {systems.map((system) => (
            <li key={system.slug} className={styles.item}>
              <Link href={`/systems/${system.slug}`} className={styles.link}>
                <div className={styles.meta}>
                  <span className={styles.status}>{formatStatus(system.status)}</span>
                  <span className={styles.dot} aria-hidden="true">
                    •
                  </span>
                  <span className={styles.year}>{system.year}</span>
                  {system.featured ? (
                    <>
                      <span className={styles.dot} aria-hidden="true">
                        •
                      </span>
                      <span className={styles.featured}>Featured</span>
                    </>
                  ) : null}
                  {system.openForCollaboration ? (
                    <>
                      <span className={styles.dot} aria-hidden="true">
                        •
                      </span>
                      <span className={styles.featured}>Open for collaboration</span>
                    </>
                  ) : null}
                </div>

                <h2 className={styles.systemTitle}>{system.title}</h2>
                <p className={styles.summary}>{system.summary}</p>
              </Link>
              {system.productUrl ? (
                <p className={styles.externalWrap}>
                  <a
                    href={system.productUrl}
                    className={styles.externalLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {system.productLabel ?? 'Visit Product'} <span aria-hidden="true">↗</span>
                  </a>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        <p className={styles.note}>
          Selected systems shown. More production systems will be added.
        </p>
      </section>
    </main>
  )
}
