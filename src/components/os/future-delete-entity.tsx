'use client'

import { Button, Group, Modal, Text, TextInput } from '@mantine/core'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { deleteFutureEntity } from '@/app/os/(protected)/future/actions'

import styles from './future.module.css'

export default function FutureDeleteEntity({ entity, id, name }: { entity: 'activity' | 'project' | 'item' | 'milestone'; id: string; name: string }) {
  const router = useRouter()
  const [opened, setOpened] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const label = entity === 'item' ? 'Trackable Item' : entity[0].toUpperCase() + entity.slice(1)

  function close() {
    if (pending) return
    setOpened(false)
    setConfirmation('')
    setError('')
  }

  function confirmDelete() {
    if (confirmation !== name) return
    const data = new FormData()
    data.set('entity', entity)
    data.set('id', id)
    data.set('confirmation', confirmation)
    startTransition(async () => {
      try {
        const result = await deleteFutureEntity(data)
        if (!result.ok) { setError(result.message); return }
        setOpened(false)
        setConfirmation('')
        setError('')
        router.refresh()
      } catch {
        setError(`Could not delete this ${label}. Please try again.`)
      }
    })
  }

  return <>
    <button className={styles.deleteTrigger} onClick={() => setOpened(true)} type="button">Delete</button>
    <Modal centered onClose={close} opened={opened} title={`Delete ${label}?`}>
      <Text size="sm">This permanently removes <strong>{name}</strong>. If it has linked Activities, Milestones, or logs, deletion will be blocked to preserve that data. Type its name to confirm.</Text>
      <TextInput autoComplete="off" autoFocus label={`${label} name`} mt="md" onChange={(event) => { setConfirmation(event.currentTarget.value); setError('') }} placeholder={name} value={confirmation} />
      {error ? <Text c="red" mt="xs" role="alert" size="sm">{error}</Text> : null}
      <Group justify="flex-end" mt="lg"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button color="red" disabled={confirmation !== name} loading={pending} onClick={confirmDelete}>Delete {label}</Button></Group>
    </Modal>
  </>
}
