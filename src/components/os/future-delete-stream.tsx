'use client'

import { Button, Group, Modal, Text, TextInput } from '@mantine/core'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { deleteStream } from '@/app/os/(protected)/future/actions'

import styles from './future.module.css'

export default function DeleteStreamButton({ id, name, hasRelatedData }: { id: string; name: string; hasRelatedData: boolean }) {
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

  function confirmDelete() {
    if (confirmation !== name || hasRelatedData) return
    const data = new FormData()
    data.set('id', id)
    data.set('confirmation', confirmation)
    startTransition(async () => {
      try {
        const result = await deleteStream(data)
        if (!result.ok) {
          setError(result.message)
          return
        }
        setOpened(false)
        setConfirmation('')
        setError('')
        router.refresh()
      } catch {
        setError('Could not delete this Stream. Please try again.')
      }
    })
  }

  return <>
    <button className={styles.deleteTrigger} onClick={() => setOpened(true)} type="button">Delete Stream</button>
    <Modal centered onClose={close} opened={opened} title={`Delete ${name}?`}>
      <Text size="sm">This permanently removes the Stream. Type <strong>{name}</strong> below to confirm.</Text>
      {hasRelatedData ? <Text c="red" mt="sm" size="sm">This Stream contains Projects, Activities, Trackable Items, or Activity Logs. Archive it before reorganizing those records; it cannot be deleted yet.</Text> : null}
      <TextInput autoComplete="off" autoFocus label="Stream name" mt="md" onChange={(event) => { setConfirmation(event.currentTarget.value); setError('') }} placeholder={name} value={confirmation} />
      {error ? <Text c="red" mt="xs" role="alert" size="sm">{error}</Text> : null}
      <Group justify="flex-end" mt="lg"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button color="red" disabled={hasRelatedData || confirmation !== name} loading={pending} onClick={confirmDelete}>Delete Stream</Button></Group>
    </Modal>
  </>
}
