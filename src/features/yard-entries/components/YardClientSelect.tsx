import { useState } from 'react'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { t } from '@/i18n/t'

interface YardClientSelectProps {
  value: number | null
  onChange: (id: number | null) => void
  className?: string
  /** Start with transport's clients in the list too. */
  allClients?: boolean
}

/**
 * Client of a yard entry: yard clients, or transport clients too when asked.
 * Saving the entry adds a transport client to the yards (done by the server),
 * so nobody registers the same client twice.
 */
export function YardClientSelect({ value, onChange, className, allClients = false }: YardClientSelectProps) {
  const [withTransport, setWithTransport] = useState(allClients)

  return (
    <div className="space-y-1.5">
      <ClientSelect
        value={value}
        onChange={onChange}
        activity={withTransport ? undefined : 'yards'}
        allowEmpty
        emptyLabel={t('— اختر العميل —')}
        className={className}
      />
      <label className="flex items-center gap-2 text-xs text-slate-500">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300"
          checked={withTransport}
          onChange={(e) => {
            setWithTransport(e.target.checked)
            // the chosen client may not be in the shorter list
            if (!e.target.checked) onChange(null)
          }}
        />
        {t('إظهار عملاء النقل أيضاً (يُضاف العميل للساحات عند الحفظ)')}
      </label>
    </div>
  )
}
