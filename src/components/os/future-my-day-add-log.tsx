'use client'

import { Button, Group, Modal, Text } from '@mantine/core'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState, useTransition } from 'react'

import { addActivityToDay, createActivityForDay, getMyDayActivityOptions } from '@/app/os/(protected)/future/actions'

import FutureSearchSelect from './future-search-select'
import styles from './future.module.css'

type Options = Awaited<ReturnType<typeof getMyDayActivityOptions>>

export default function MyDayAddLog({ date }: { date: string }) {
  const router = useRouter()
  const [opened, setOpened] = useState(false)
  const [loading, setLoading] = useState(false)
  const [pending, startTransition] = useTransition()
  const [options, setOptions] = useState<Options | null>(null)
  const [mode, setMode] = useState<'existing' | 'new'>('existing')
  const [search, setSearch] = useState('')
  const [domain, setDomain] = useState('')
  const [activityId, setActivityId] = useState('')
  const [error, setError] = useState('')
  const selected = options?.activities.find((activity) => activity.id === activityId)
  const selectedStream = options?.streams.find((stream) => stream.id === selected?.stream_id)

  async function open() {
    setOpened(true)
    setError('')
    setLoading(true)
    try {
      setOptions(await getMyDayActivityOptions())
    } catch {
      setError('Could not load Activities. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function close() {
    if (pending) return
    setOpened(false)
    setActivityId('')
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    data.set('localDate', date)
    if (mode === 'existing') {
      if (!selected) return
      data.set('activityId', selected.id)
    }
    startTransition(async () => {
      try {
        if (mode === 'existing') await addActivityToDay(data)
        else await createActivityForDay(data)
        setOpened(false)
        setActivityId('')
        setError('')
        router.refresh()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not add Activity. Please try again.')
      }
    })
  }

  const matches = options?.activities.filter((activity) => {
    const stream = options.streams.find((entry) => entry.id === activity.stream_id)
    if (domain && stream?.domain_key !== domain) return false
    return `${activity.name} ${stream?.name ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  }) ?? []
  return <>
    <button className={styles.modalTrigger} onClick={open} type="button">+ Add Activity</button>
    {opened ? <Modal centered onClose={close} opened size="lg" title="Add to My Day">
      <div className={styles.logMode}>
        <button aria-pressed={mode === 'existing'} className={mode === 'existing' ? styles.logModeActive : ''} onClick={() => { setMode('existing'); setError('') }} type="button">Existing Activity</button>
        <button aria-pressed={mode === 'new'} className={mode === 'new' ? styles.logModeActive : ''} onClick={() => { setMode('new'); setError('') }} type="button">New Activity</button>
      </div>
      <p className={styles.muted}>Add an unchecked Activity for {date}. Check it when you have done it.</p>
      {loading ? <p className={styles.muted}>Loading Activities…</p> : mode === 'new' ? <form className={styles.modalForm} onSubmit={submit}>
        <label>Stream<FutureSearchSelect label="Stream" name="streamId" options={options?.streams.map((stream) => ({ value: stream.id, label: stream.name })) ?? []} required /></label>
        <label>Activity name<input name="name" required /></label><label>Notes (optional)<textarea name="notes" /></label>
        {error ? <Text c="red" role="alert" size="sm">{error}</Text> : null}
        <Group justify="flex-end"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button loading={pending} type="submit">Add to checklist</Button></Group>
      </form> : selected ? <form className={styles.modalForm} onSubmit={submit}>
        <button className={styles.logBack} onClick={() => { setActivityId(''); setError('') }} type="button">← Choose another Activity</button>
        <div className={styles.logSelected}><strong>{selected.name}</strong><span>{selectedStream?.name}</span></div>
        {error ? <Text c="red" role="alert" size="sm">{error}</Text> : null}
        <Group justify="flex-end"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button loading={pending} type="submit">Add to checklist</Button></Group>
      </form> : <>
        <div className={styles.logSearch}><input aria-label="Search Activities" onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Search Activities…" type="search" value={search} /><FutureSearchSelect clearable label="Filter Area" onChange={setDomain} options={options?.domains.map((entry) => ({ value: entry.key, label: entry.name })) ?? []} placeholder="All Areas" value={domain} /></div>
        <div className={styles.logPickerList}>{matches.length ? options?.domains.map((entry) => {
          const group = matches.filter((activity) => options.streams.find((stream) => stream.id === activity.stream_id)?.domain_key === entry.key)
          if (!group.length) return null
          return <section className={styles[`domain_${entry.key}`]} key={entry.key}><p className={styles.logGroupTitle}>{entry.name}</p>{group.map((activity) => <button className={styles.logPickerOption} key={activity.id} onClick={() => { setActivityId(activity.id); setError('') }} type="button"><span>{activity.name}<small>{options.streams.find((stream) => stream.id === activity.stream_id)?.name}</small></span><span aria-hidden="true">→</span></button>)}</section>
        }) : <p className={styles.empty}>No Activities found. You can create a new Activity.</p>}</div>
        {error ? <Text c="red" mt="sm" role="alert" size="sm">{error}</Text> : null}
      </>}
    </Modal> : null}
  </>
}
