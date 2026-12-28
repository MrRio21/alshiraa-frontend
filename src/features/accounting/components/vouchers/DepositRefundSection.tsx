import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { useResourceOptions } from '@/lib/resourceOptions'
import { t } from '@/i18n/t'
import type { ClientActivity } from '@/features/clients/types/clientActivity'
import { formatAmount } from '../shared/formatAmount'

/**
 * رد أمانة عميل: the client (fixed on edit), his deposit balance and what
 * may be paid back. The server refuses more than the balance; the form says
 * so before saving and offers the whole balance in one click.
 */
export function DepositRefundSection({
  clientId,
  onClientChange,
  fixedName,
  available,
  amount,
  onAmountChange,
  error,
  activity,
}: {
  clientId: number | null
  onClientChange: (id: number | null) => void
  fixedName: string | null
  /** The balance that may be refunded (on edit, with this voucher's own amount back), null while unknown. */
  available: number | null
  amount: string
  onAmountChange: (amount: string) => void
  error?: string
  /** Only one side's clients. */
  activity?: ClientActivity
}) {
  const { data: clients = [], isLoading } = useResourceOptions('clients', activity ? { activity } : undefined, { enabled: fixedName === null, skipGlobalErrorHandler: true })
  const over = available !== null && Number(amount) > available

  return (
    <div className="space-y-3">
      <div className="max-w-md space-y-2">
        <Label htmlFor="pv-client">{t('العميل')} <span className="text-red-500">*</span></Label>
        {fixedName !== null ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">{fixedName}</p>
        ) : (
          <SelectField
            id="pv-client"
            options={clients.map((client) => ({ value: client.id, label: client.name }))}
            value={clientId}
            onChange={(id) => onClientChange(id === null ? null : Number(id))}
            placeholder={isLoading ? t('جارٍ التحميل...') : t('— اختر العميل —')}
            searchPlaceholder={t('ابحث باسم العميل...')}
          />
        )}
        {error ? <p className="text-sm text-red-500">{error}</p> : null}
      </div>

      {clientId !== null && available !== null ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5" data-testid="refund-available">
          <p className="text-sm text-slate-600">
            {t('المتاح للرد من أمانات العميل')}:{' '}
            <span dir="ltr" className="font-mono font-semibold text-slate-800">{formatAmount(available)}</span>
          </p>
          {available > 0 ? (
            <button
              type="button"
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-navy-700 hover:bg-navy-50"
              onClick={() => onAmountChange(available.toFixed(2))}
            >
              {t('المبلغ = كامل الرصيد')}
            </button>
          ) : null}
        </div>
      ) : null}
      {clientId !== null && available !== null && available <= 0 ? (
        <p className="text-sm text-amber-700" data-testid="refund-none">{t('لا يوجد رصيد أمانات للرد لهذا العميل.')}</p>
      ) : null}
      {over && available > 0 ? (
        <p className="text-sm text-red-600" data-testid="refund-over">
          {t('المبلغ أكبر من رصيد أمانات العميل')} ({formatAmount(available)})
        </p>
      ) : null}
    </div>
  )
}
