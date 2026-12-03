'use client'

import { Select } from '@mantine/core'

type Option = { value: string; label: string }

export default function FutureSearchSelect({
  name, label, options, placeholder, defaultValue, value, onChange, required = false, clearable = false,
}: {
  name?: string
  label: string
  options: Option[]
  placeholder?: string
  defaultValue?: string
  value?: string
  onChange?: (value: string) => void
  required?: boolean
  clearable?: boolean
}) {
  return <Select
    aria-label={label}
    clearable={clearable}
    comboboxProps={{ withinPortal: true, zIndex: 1100 }}
    data={options}
    defaultValue={defaultValue}
    limit={50}
    maxDropdownHeight={240}
    name={name}
    nothingFoundMessage="No matching options"
    onChange={onChange ? (next) => onChange(next ?? '') : undefined}
    placeholder={placeholder ?? `Select ${label}`}
    required={required}
    searchable
    value={value}
  />
}
