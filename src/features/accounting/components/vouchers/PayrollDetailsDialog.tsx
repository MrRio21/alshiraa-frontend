import { formatDate } from '@/lib/formatDate'
import { Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { usePayrollLineDetails } from '../../hooks/usePayroll'
import type { PayrollLine } from '../../types/payroll.type'
import { AmountText } from '../shared/AmountText'

const SECTION = 'space-y-1.5'
const HEAD = 'text-xs font-semibold uppercase tracking-wide text-slate-500'
const ROW = 'flex items-center justify-between gap-3 px-3 py-1.5 text-sm'

/** Where the salary, the driver allowance and the deduction of one month come from. */
export function PayrollDetailsDialog({ employeeId, month, line, open, onClose }: {
  employeeId: number
  month: string
  line: PayrollLine
  open: boolean
  onClose: () => void
}) {
  const { data, isLoading } = usePayrollLineDetails(employeeId, month, open)
  const additions = data?.adjustments.filter((row) => row.kind === 'addition') ?? []
  const deductions = data?.adjustments.filter((row) => row.kind === 'deduction') ?? []

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {t('تفاصيل المستحق')} — {line.name}
            <span className="ms-2 font-mono text-sm font-normal text-slate-500">{formatDate(month)}</span>
          </DialogTitle>
        </DialogHeader>

        {isLoading || !data ? (
          <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-slate-400" /></div>
        ) : (
          <div className="space-y-4" data-testid="payroll-details">
            <section className={SECTION}>
              <h3 className={HEAD}>{t('المرتب')}</h3>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                <div className={ROW}>
                  <span>
                    {t('الراتب الأساسي')}
                    {data.contract ? (
                      <span className="ms-2 text-xs text-slate-500">
                        {t('عقد')} <span className="font-mono">{data.contract.number ?? `#${data.contract.id}`}</span>
                        {' · '}<span className="tabular-nums">{formatDate(data.contract.start_date)}</span>
                        {data.contract.end_date ? <> – <span className="tabular-nums">{formatDate(data.contract.end_date)}</span></> : null}
                      </span>
                    ) : (
                      <span className="ms-2 text-xs text-red-600">{t('لا يوجد عقد ساري في هذا الشهر')}</span>
                    )}
                  </span>
                  <AmountText value={line.basic} size="sm" />
                </div>
                {additions.map((row) => (
                  <div key={row.id} className={ROW}>
                    <span>+ {row.title}{row.notes ? <span className="ms-2 text-xs text-slate-500">{row.notes}</span> : null}</span>
                    <AmountText value={row.amount} size="sm" className="text-emerald-700" />
                  </div>
                ))}
                {deductions.map((row) => (
                  <div key={row.id} className={ROW}>
                    <span>− {row.title}{row.notes ? <span className="ms-2 text-xs text-slate-500">{row.notes}</span> : null}</span>
                    <AmountText value={row.amount} size="sm" className="text-red-600" />
                  </div>
                ))}
                {additions.length + deductions.length === 0 ? (
                  <p className="px-3 py-1.5 text-xs text-slate-500">{t('لا توجد إضافات أو خصومات من الموارد البشرية لهذا الشهر')}</p>
                ) : null}
                <div className={cn(ROW, 'bg-slate-50 font-semibold')}>
                  <span>{t('المرتب')}</span>
                  <AmountText value={line.salary} size="sm" />
                </div>
              </div>
            </section>

            {data.allowance ? (
              <section className={SECTION}>
                <h3 className={HEAD}>{t('رد السائق غير المصروف')}</h3>
                {data.allowance.lines.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 px-3 py-2 text-xs text-slate-500">{t('لا يوجد رد مستحق للسائق')}</p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-xs text-slate-500">
                        <tr>
                          <th className="px-3 py-1.5 text-start">{t('التاريخ')}</th>
                          <th className="px-3 py-1.5 text-start">{t('المستند')}</th>
                          <th className="px-3 py-1.5 text-start">{t('له')}</th>
                          <th className="px-3 py-1.5 text-start">{t('عليه')}</th>
                          <th className="px-3 py-1.5 text-start">{t('الرصيد')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {data.allowance.lines.map((row, index) => (
                          <tr key={`${row.number}-${index}`}>
                            <td className="px-3 py-1.5 text-xs tabular-nums text-slate-600">{formatDate(row.date)}</td>
                            <td className="px-3 py-1.5">
                              <span className="text-xs text-slate-500">{row.document}</span>{' '}
                              <span className="font-mono text-xs">{row.number}</span>
                              {row.shipment ? <span className="block font-mono text-xs text-slate-400">{row.shipment}</span> : null}
                            </td>
                            <td className="px-3 py-1.5">{Number(row.credit) > 0 ? <AmountText value={row.credit} size="sm" className="text-emerald-700" /> : '—'}</td>
                            <td className="px-3 py-1.5">{Number(row.debit) > 0 ? <AmountText value={row.debit} size="sm" className="text-amber-700" /> : '—'}</td>
                            <td className="px-3 py-1.5"><AmountText value={row.balance} size="sm" /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <p className="text-xs text-slate-500">
                  {t('يُصرف مع المرتب')}: <AmountText value={line.allowance} size="sm" className="font-semibold text-emerald-700" />
                </p>
              </section>
            ) : null}

            <section className={SECTION}>
              <h3 className={HEAD}>{t('أقساط السلف')}</h3>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                <div className={ROW}><span>{t('المستحق حتى هذا الشهر')}</span><AmountText value={line.advance_due} size="sm" /></div>
                <div className={ROW}><span>{t('يُخصم الآن')}</span><AmountText value={line.advance_deduction} size="sm" className="text-amber-700" /></div>
                {Number(line.advance_carried) > 0 ? (
                  <div className={ROW}><span>{t('يُرحَّل للشهر القادم')}</span><AmountText value={line.advance_carried} size="sm" /></div>
                ) : null}
              </div>
            </section>

            <div className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2 text-sm font-semibold text-navy-800">
              <span>{t('الصافي')} = {t('المرتب')} + {t('رد السائق')} − {t('الأقساط')}</span>
              <AmountText value={line.net} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
