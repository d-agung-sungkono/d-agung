'use client'

import { Button, Group, Modal, Text, TextInput } from '@mantine/core'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { removeActivityFromDay } from '@/app/os/(protected)/future/actions'

import styles from './future.module.css'

export default function FutureRemoveDayActivity({ scheduleId, date, name }: { scheduleId: string; date: string; name: string }) {
  const router = useRouter()
  const [opened, setOpened] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function close() {
    if (pending) return
    setOpened(false)
    setConfirmation('')
    setError('')
  }

  function remove() {
    if (confirmation !== name) return
    const data = new FormData()
    data.set('scheduleId', scheduleId)
    data.set('localDate', date)
    data.set('confirmation', confirmation)
    startTransition(async () => {
      try {
        const result = await removeActivityFromDay(data)
        if (!result.ok) { setError(result.message); return }
        setOpened(false)
        setConfirmation('')
        setError('')
        router.refresh()
      } catch {
        setError('Could not remove this Activity. Please try again.')
      }
    })
  }

  return <>
    <button aria-label={`Remove ${name} from ${date}`} className={styles.dayRemove} onClick={() => setOpened(true)} type="button">Remove</button>
    <Modal centered onClose={close} opened={opened} title="Remove from this day?">
      <Text size="sm">Remove <strong>{name}</strong> from the checklist for {date}. Recurring Activities stay scheduled on other days. A checklist log for this date will also be removed; measured Activity Logs remain in history. Type the Activity name to confirm.</Text>
      <TextInput autoComplete="off" autoFocus label="Activity name" mt="md" onChange={(event) => { setConfirmation(event.currentTarget.value); setError('') }} placeholder={name} value={confirmation} />
      {error ? <Text c="red" mt="xs" role="alert" size="sm">{error}</Text> : null}
      <Group justify="flex-end" mt="lg"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button color="red" disabled={confirmation !== name} loading={pending} onClick={remove}>Remove from day</Button></Group>
    </Modal>
  </>
}
