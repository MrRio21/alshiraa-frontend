import { NumberInput } from '@/components/ui/number-input'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { t } from '@/i18n/t'
import { fromCents } from '../expenses/expenseFormUtils'
import type { NoteLineRow, NoteLinesDraft } from './noteLines'

/** Every line of the invoice with its current unit price and a box for the new one. */
export function NoteLinesTable({
  rows,
  type,
  prices,
  onChange,
  draft,
  errors,
}: {
  rows: NoteLineRow[]
  type: 'reduction' | 'addition'
  prices: Record<number, string>
  onChange: (lineId: number, value: string) => void
  draft: NoteLinesDraft
  /** line id => a server error */
  errors: Record<number, string>
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-600" data-testid="note-lines-hint">
        {type === 'reduction'
          ? t('اكتب سعر الوحدة الجديد (وليس إجمالي البند) أمام البنود التي ستخفضها فقط، واترك الباقي فارغاً.')
          : t('اكتب سعر الوحدة الجديد (وليس إجمالي البند) أمام البنود التي ستزيدها فقط، واترك الباقي فارغاً.')}
      </p>
      <div className="max-h-80 overflow-y-auto rounded-lg border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-2 text-start">#</th>
              <th className="p-2 text-start">{t('البند')}</th>
              <th className="p-2 text-start">{t('الكمية')}</th>
              <th className="p-2 text-start">{t('سعر الوحدة الحالي')}</th>
              <th className="p-2 text-start">{t('سعر الوحدة الجديد')}</th>
              <th className="p-2 text-start">{t('الفرق')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => {
              const message = draft.invalid[row.id] ?? errors[row.id]
              return (
                <tr key={row.id} className="border-t border-slate-100 align-middle">
                  <td className="p-2 font-mono">{index + 1}</td>
                  <td className="p-2">{row.description}</td>
                  <td className="p-2 font-mono" dir="ltr">{Number(row.quantity)}</td>
                  <td className="p-2 font-mono" dir="ltr">{formatMoney(row.currentUnitPrice)}</td>
                  <td className="w-40 p-2">
                    <NumberInput
                      aria-label={`${t('سعر الوحدة الجديد')} ${index + 1}`}
                      value={prices[row.id] ?? ''}
                      onValueChange={(value) => onChange(row.id, value)}
                    />
                    {message ? <p className="mt-1 text-xs text-red-500">{message}</p> : null}
                  </td>
                  <td className="p-2 font-mono" dir="ltr">
                    {draft.differences[row.id] ? formatMoney(fromCents(draft.differences[row.id])) : '—'}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
