'use client'

import { Button, Group, Modal, Text } from '@mantine/core'
import { useRouter } from 'next/navigation'
import { type FormEvent, type ReactNode, useState, useTransition } from 'react'

import styles from './future.module.css'

type FutureAddModalProps = {
  action: (data: FormData) => Promise<void>
  children: ReactNode
  disabled?: boolean
  initiallyOpen?: boolean
  label: string
  submitLabel?: string
  title: string
  variant?: 'primary' | 'secondary'
  showPlus?: boolean
}

export default function FutureAddModal({ action, children, disabled = false, initiallyOpen = false, label, submitLabel, title, variant = 'primary', showPlus = true }: FutureAddModalProps) {
  const router = useRouter()
  const [opened, setOpened] = useState(initiallyOpen)
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function close() {
    if (pending) return
    setOpened(false)
    setError('')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    startTransition(async () => {
      try {
        await action(data)
        setOpened(false)
        setError('')
        router.refresh()
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Could not save. Please try again.')
      }
    })
  }

  return <>
    <button className={variant === 'secondary' ? styles.modalTriggerSecondary : styles.modalTrigger} disabled={disabled} onClick={() => setOpened(true)} type="button">{showPlus ? '+ ' : ''}{label}</button>
    {opened ? <Modal centered onClose={close} opened size="lg" title={title}>
      <form className={styles.modalForm} onSubmit={submit}>
        {children}
        {error ? <Text c="red" role="alert" size="sm">{error}</Text> : null}
        <Group justify="flex-end" mt="sm"><Button disabled={pending} onClick={close} variant="default">Cancel</Button><Button loading={pending} type="submit">{submitLabel ?? label}</Button></Group>
      </form>
    </Modal> : null}
  </>
}
