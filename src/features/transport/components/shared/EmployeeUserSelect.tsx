import { useMemo, useState } from 'react'
import { useUsers } from '@/features/users/hooks/useUsers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { getErrorMessage } from '@/lib/axios'
import { SearchableSelect } from './SearchableSelect'

interface EmployeeUserSelectProps {
  value: number | null | undefined
  onChange: (value: number | null) => void
  disabled?: boolean
  selectedLabel?: string | null
}

export function EmployeeUserSelect({
  value,
  onChange,
  disabled,
  selectedLabel,
}: EmployeeUserSelectProps) {
  const [search, setSearch] = useState('')
  const { data, isLoading, error } = useUsers({
    user_type: 'employee',
    search: search || undefined,
    per_page: 50,
    page: 1,
  })

  const users = getPaginatedItems(data)
  const options = useMemo(
    () =>
      users.map((user) => ({
        value: user.id,
        label: user.name,
        hint: user.email,
      })),
    [users]
  )

  const selectedFallback = useMemo(() => {
    if (!value) return null
    const existing = options.find((option) => option.value === value)
    if (existing) return existing
    if (selectedLabel) return { value, label: selectedLabel }
    return null
  }, [options, selectedLabel, value])

  return (
    <SearchableSelect
      value={value}
      onChange={onChange}
      options={options}
      onSearchChange={setSearch}
      isLoading={isLoading}
      disabled={disabled}
      placeholder="اختر المستخدم"
      emptyLabel="لا يوجد موظفون"
      selectedFallback={selectedFallback}
      errorMessage={error ? `تعذر تحميل المستخدمين — ${getErrorMessage(error)}` : undefined}
    />
  )
}
