'use client'

import { useRouter } from 'next/navigation'

export default function FutureDayDatePicker({ date }: { date: string }) {
  const router = useRouter()

  return <input
    aria-label="Selected date"
    defaultValue={date}
    key={date}
    onChange={(event) => {
      const selectedDate = event.currentTarget.value
      if (/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) && selectedDate !== date) {
        router.push(`/os/future/my-day?date=${selectedDate}`, { scroll: false })
      }
    }}
    type="date"
  />
}
