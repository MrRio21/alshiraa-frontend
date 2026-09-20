import { useResourceOptions, type ResourceOptionParams } from '@/lib/resourceOptions'
import { t } from '@/i18n/t'

interface ResourceOptionSelectProps {
  resourcePath: string
  value: number | null
  onChange: (id: number | null) => void
  params?: ResourceOptionParams
  disabled?: boolean
  allowEmpty?: boolean
  emptyLabel?: string
  className?: string
  enabled?: boolean
  skipGlobalErrorHandler?: boolean
  errorMessage?: string
  selectedFallback?: { id: number; name: string } | null
  loadingLabel?: string
}

export function ResourceOptionSelect({
  resourcePath,
  value,
  onChange,
  params,
  disabled,
  allowEmpty = true,
  emptyLabel = t('— اختر —'),
  className = 'input w-full',
  enabled = true,
  skipGlobalErrorHandler = false,
  errorMessage,
  selectedFallback,
  loadingLabel = t('جارٍ التحميل...'),
}: ResourceOptionSelectProps) {
  const { data, isLoading, error } = useResourceOptions(resourcePath, params, {
    enabled,
    skipGlobalErrorHandler,
  })
  const items = data ?? []
  const hasFallback =
    selectedFallback != null && !items.some((item) => item.id === selectedFallback.id)

  if (error && errorMessage) {
    return (
      <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
        {errorMessage}
      </p>
    )
  }

  return (
    <select
      className={className}
      disabled={disabled || isLoading || !enabled}
      value={value ?? ''}
      onChange={(event) => {
        const raw = event.target.value
        onChange(raw === '' ? null : Number(raw))
      }}
    >
      {(allowEmpty || value == null) && (
        <option value="">{isLoading ? loadingLabel : emptyLabel}</option>
      )}
      {hasFallback ? (
        <option value={selectedFallback.id}>{selectedFallback.name}</option>
      ) : null}
      {items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </select>
  )
}
