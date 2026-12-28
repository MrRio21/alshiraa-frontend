import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

export type InvoicesTab = 'issued' | 'ready'

/** Switches an invoices page between the issued ones and what is ready to invoice. */
export function InvoiceTabs({ label, value, onChange }: { label: string; value: InvoicesTab; onChange: (tab: InvoicesTab) => void }) {
  const tabs: { key: InvoicesTab; label: string }[] = [
    { key: 'issued', label: t('الفواتير المصدرة') },
    { key: 'ready', label: t('جاهزة للفوترة') },
  ]

  return (
    <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="tablist" aria-label={label}>
      {tabs.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={value === item.key}
          className={cn(
            'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
            value === item.key ? 'bg-white text-navy-800 shadow-sm' : 'text-slate-500 hover:text-slate-800',
          )}
          onClick={() => onChange(item.key)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
