import type { UseFormRegisterReturn } from 'react-hook-form'
import { AlertTriangle } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n/t'
import type { YardExitPreview } from '../../types/yardExit.type'
import { formatYardMoney } from '../../utils/yardStay'
import { Field } from './Field'

interface OverCreditNoticeProps {
  credit: NonNullable<YardExitPreview['credit']>
  /** Whether this user may let the client over the limit, giving a reason. */
  canPass: boolean
  field: UseFormRegisterReturn
  error?: string
}

/** With this exit the client would owe the yards more than their credit limit. */
export function OverCreditNotice({ credit, canPass, field, error }: OverCreditNoticeProps) {
  return (
    <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
      <div role="status">
        <p className="flex items-center gap-1.5 font-semibold text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {t('تجاوز العميل حد الائتمان')}
        </p>
        <dl className="mt-2 space-y-1 text-slate-700">
          {[
            [t('حد الائتمان'), credit.limit],
            [t('المستحق مع هذا الخروج، شامل الضريبة'), credit.owed],
          ].map(([label, amount]) => (
            <div key={label} className="flex items-baseline justify-between gap-3">
              <dt>{label}</dt>
              <dd className="shrink-0 font-medium">{formatYardMoney(Number(amount))}</dd>
            </div>
          ))}
        </dl>
        {!canPass && <p className="mt-2 text-amber-800">{t('يُرجى تحصيل المستحق أولًا، أو الرجوع إلى المدير.')}</p>}
      </div>
      {canPass && (
        <Field label={t('سبب الموافقة')} htmlFor="over-credit-reason" required error={error}>
          <Input id="over-credit-reason" maxLength={500} form="yard-exit-form" {...field} />
        </Field>
      )}
    </div>
  )
}
