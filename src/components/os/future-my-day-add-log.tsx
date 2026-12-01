'use client'

import { Button, Group, Modal, Text } from '@mantine/core'
import { useRouter } from 'next/navigation'
import { type FormEvent, useState, useTransition } from 'react'

import { getMyDayLogOptions, recordActivity, recordSpontaneousActivity } from '@/app/os/(protected)/future/actions'

import FutureSearchSelect from './future-search-select'
import styles from './future.module.css'

type Options = Awaited<ReturnType<typeof getMyDayLogOptions>>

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
  const [itemId, setItemId] = useState('')
  const [error, setError] = useState('')
  const selected = options?.activities.find((activity) => activity.id === activityId)
  const selectedStream = options?.streams.find((stream) => stream.id === selected?.stream_id)

  async function open() {
    setOpened(true)
    setError('')
    setLoading(true)
    try {
      setOptions(await getMyDayLogOptions())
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
    setItemId('')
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
        if (mode === 'existing') await recordActivity(data)
        else await recordSpontaneousActivity(data)
        setOpened(false)
        setActivityId('')
        setItemId('')
        setError('')
        router.refresh()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not record Activity. Please try again.')
      }
    })
  }

  const matches = options?.activities.filter((activity) => {
    const stream = options.streams.find((entry) => entry.id === activity.stream_id)
    if (domain && stream?.domain_key !== domain) return false
    return `${activity.name} ${stream?.name ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
  }) ?? []
  const itemChoices = options?.items.filter((item) => item.stream_id === selected?.stream_id) ?? []

  return <>
    <button className={styles.modalTrigger} onClick={open} type="button">+ Add Log</button>
    {opened ? <Modal centered onClose={close} opened size="lg" title="Add Activity Log">
      <div className={styles.logMode}>
        <button aria-pressed={mode === 'existing'} className={mode === 'existing' ? styles.logModeActive : ''} onClick={() => { setMode('existing'); setError('') }} type="button">Existing Activity</button>
        <button aria-pressed={mode === 'new'} className={mode === 'new' ? styles.logModeActive : ''} onClick={() => { setMode('new'); setError('') }} type="button">New spontaneous Activity</button>
      </div>
      <p className={styles.muted}>Recording for {date} · Asia/Jakarta</p>
      {loading ? <p className={styles.muted}>Loading Activities…</p> : mode === 'new' ? <form className={styles.modalForm} onSubmit={submit}>
        <label>Stream<FutureSearchSelect label="Stream" name="streamId" options={options?.streams.map((stream) => ({ value: stream.id, label: stream.name })) ?? []} required /></label>
        <label>Activity name<input name="name" required /></label><label>Notes (optional)<textarea name="notes" /></label>
        {error ? <Text c="red" role="alert" size="sm">{error}</Text> : null}
        <Group justify="flex-end"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button loading={pending} type="submit">Add & log</Button></Group>
      </form> : selected ? <form className={styles.modalForm} onSubmit={submit}>
        <button className={styles.logBack} onClick={() => { setActivityId(''); setItemId(''); setError('') }} type="button">← Choose another Activity</button>
        <div className={styles.logSelected}><strong>{selected.name}</strong><span>{selectedStream?.name}</span></div>
        {!selected.trackable_item_id && itemChoices.length ? <label>Trackable Item (optional)<FutureSearchSelect clearable label="Trackable Item" name="trackableItemId" onChange={setItemId} options={itemChoices.map((item) => ({ value: item.id, label: item.title }))} placeholder="None" value={itemId} /></label> : null}
        <label>Minutes {selected.measurement_kind === 'duration' ? '' : '(optional)'}<input min="0" name="durationMinutes" required={selected.measurement_kind === 'duration'} step="1" type="number" /></label>
        {selected.measurement_kind === 'pages' ? <><label>Pages read<input min="0" name="pagesRead" step="1" type="number" /></label><label>Latest page<input min="0" name="latestPage" step="1" type="number" /></label></> : selected.trackable_item_id || itemId ? <label>Latest page (optional)<input min="0" name="latestPage" step="1" type="number" /></label> : null}
        {selected.measurement_kind === 'quantity' ? <label>Quantity<input min="0" name="quantity" required step="any" type="number" /></label> : null}
        {selected.measurement_kind === 'distance' ? <label>Distance (km)<input min="0" name="distanceKm" required step="any" type="number" /></label> : null}
        {selected.measurement_kind === 'percentage' ? <label>Percentage<input max="100" min="0" name="percentage" required step="any" type="number" /></label> : null}
        <label>Notes (optional)<textarea name="notes" /></label>
        {error ? <Text c="red" role="alert" size="sm">{error}</Text> : null}
        <Group justify="flex-end"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button loading={pending} type="submit">Record Activity</Button></Group>
      </form> : <>
        <div className={styles.logSearch}><input aria-label="Search Activities" onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Search Activities…" type="search" value={search} /><FutureSearchSelect clearable label="Filter Area" onChange={setDomain} options={options?.domains.map((entry) => ({ value: entry.key, label: entry.name })) ?? []} placeholder="All Areas" value={domain} /></div>
        <div className={styles.logPickerList}>{matches.length ? options?.domains.map((entry) => {
          const group = matches.filter((activity) => options.streams.find((stream) => stream.id === activity.stream_id)?.domain_key === entry.key)
          if (!group.length) return null
          return <section className={styles[`domain_${entry.key}`]} key={entry.key}><p className={styles.logGroupTitle}>{entry.name}</p>{group.map((activity) => <button className={styles.logPickerOption} key={activity.id} onClick={() => { setActivityId(activity.id); setItemId(''); setError('') }} type="button"><span>{activity.name}<small>{options.streams.find((stream) => stream.id === activity.stream_id)?.name}</small></span><span aria-hidden="true">→</span></button>)}</section>
        }) : <p className={styles.empty}>No Activities found. You can create a spontaneous Activity.</p>}</div>
        {error ? <Text c="red" mt="sm" role="alert" size="sm">{error}</Text> : null}
      </>}
    </Modal> : null}
  </>
}
