import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { CheckCircle2, Eye, Loader2, Lock, Printer, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { formatAmount } from '../shared/formatAmount'
import { REPORT_HEAD, REPORT_ROW, REPORT_TABLE, REPORT_WRAP } from '../shared/reportStyles'
import { VAT_SETTLEMENTS_CANCEL, VAT_SETTLEMENTS_SETTLE } from '../../constants/permissions'
import { useCancelVatSettlement, useSettleVatPeriod, useVatPeriods, useVatReturn } from '../../hooks/useVatSettlements'
import type { VatPeriodRow, VatReturnLine, VatReturnSide } from '../../types/vatSettlement.type'
import { printVatReturn } from '../vouchers/printPdf'

const KIND_LABELS: Record<string, string> = {
  get client_invoice() { return t('فاتورة عميل') },
  get client_invoice_note() { return t('إشعار على فاتورة عميل') },
  get purchase_invoice() { return t('فاتورة مشتريات') },
  get purchase_invoice_note() { return t('إشعار على فاتورة مشتريات') },
  get payment_voucher() { return t('سند صرف') },
  get service_expense() { return t('مصروف خدمة') },
  get general_receipt() { return t('سند قبض عام') },
  get fixed_asset_disposal() { return t('بيع أصل ثابت') },
  get journal_entry() { return t('قيد') },
}
const NOTE_TYPES: Record<string, string> = { get reduction() { return t('تخفيض') }, get addition() { return t('إضافة') } }

function Money({ value, bold }: { value: string | null; bold?: boolean }) {
  return (
    <span dir="ltr" className={cn('font-mono tabular-nums', bold && 'font-semibold')}>
      {value === null ? '—' : formatAmount(value)}
    </span>
  )
}

function periodLabel(row: { start: string; end: string }) {
  return `${row.start} → ${row.end}`
}

/** الإقرار الضريبي: every VAT period with its VAT, the return of one period, settling in order and reopening the latest. */
export function VatReturnPanel() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data, isLoading } = useVatPeriods()
  const [selected, setSelected] = useState<{ start: string; end: string } | null>(null)
  const [settling, setSettling] = useState<VatPeriodRow | null>(null)
  const [cancelling, setCancelling] = useState<VatPeriodRow | null>(null)

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-800">{t('الإقرار الضريبي')}</h2>
        <p className="text-sm text-slate-500">
          {t('الفترة الضريبية')}: {data?.mode === 'monthly' ? t('شهري') : t('ربع سنوي')} · {t('تُسوّى الفترات بالترتيب، وبعد التسوية لا يتغير ضريبة الفترة إلا بإشعار بتاريخ في فترة جديدة.')}
        </p>
      </div>

      <div className={REPORT_WRAP}>
        {isLoading ? (
          <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin text-slate-400" />
        ) : (
          <table className={REPORT_TABLE}>
            <thead className={REPORT_HEAD}>
              <tr>
                <th className="p-2 text-start">{t('الفترة')}</th>
                <th className="p-2 text-start">{t('ضريبة المبيعات')}</th>
                <th className="p-2 text-start">{t('ضريبة المشتريات')}</th>
                <th className="p-2 text-start">{t('الصافي')}</th>
                <th className="p-2 text-start">{t('الحالة')}</th>
                <th className="p-2 text-start" />
              </tr>
            </thead>
            <tbody>
              {(data?.periods ?? []).map((row) => (
                <tr key={row.start} className={cn('border-t border-slate-100', selected?.start === row.start && 'bg-navy-50/40')}>
                  <td className="p-2 font-mono" dir="ltr">{periodLabel(row)}</td>
                  <td className="p-2"><Money value={row.output_vat} /></td>
                  <td className="p-2"><Money value={row.input_vat} /></td>
                  <td className="p-2"><Money value={row.net_vat} bold /></td>
                  <td className="p-2">
                    {row.status === 'settled' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                        <Lock className="h-3 w-3" />
                        {t('تمت التسوية')} {row.number}
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{row.finished ? t('مفتوحة') : t('جارية')}</span>
                    )}
                  </td>
                  <td className="p-2">
                    <div className="flex flex-wrap justify-end gap-2">
                      <Button size="sm" variant="outline" onClick={() => setSelected({ start: row.start, end: row.end })} aria-label={`${t('عرض')} ${row.start}`}>
                        <Eye className="ms-1 h-4 w-4" />
                        {t('عرض')}
                      </Button>
                      {row.can_settle && hasPermission(VAT_SETTLEMENTS_SETTLE) ? (
                        <Button size="sm" onClick={() => setSettling(row)}>
                          <CheckCircle2 className="ms-1 h-4 w-4" />
                          {t('تسوية الفترة')}
                        </Button>
                      ) : null}
                      {row.can_cancel && row.id && hasPermission(VAT_SETTLEMENTS_CANCEL) ? (
                        <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => setCancelling(row)}>
                          <Undo2 className="ms-1 h-4 w-4" />
                          {t('إلغاء التسوية')}
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected ? <PeriodReturn period={selected} /> : null}
      {settling ? <SettleDialog row={settling} onClose={() => setSettling(null)} /> : null}
      {cancelling ? <CancelDialog row={cancelling} onClose={() => setCancelling(null)} /> : null}
    </div>
  )
}

function PeriodReturn({ period }: { period: { start: string; end: string } }) {
  const { data, isLoading } = useVatReturn(period)

  if (isLoading || !data) return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />

  const net = Number(data.net_vat)
  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5" data-testid="vat-return">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-800">
          {t('الإقرار الضريبي')} <span className="font-mono text-sm" dir="ltr">{periodLabel(data)}</span>
        </h2>
        <Button variant="outline" onClick={() => printVatReturn(data.start, data.end)}>
          <Printer className="ms-1 h-4 w-4" />
          {t('طباعة / PDF')}
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">{t('ضريبة المبيعات')}</p>
          <Money value={data.sales.vat} bold />
        </div>
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-slate-500">{t('ضريبة المشتريات')}</p>
          <Money value={data.purchases.vat} bold />
        </div>
        <div className={cn('rounded-lg p-3', net >= 0 ? 'bg-amber-50' : 'bg-emerald-50')}>
          <p className="text-xs text-slate-500">{net >= 0 ? t('صافي مستحق للهيئة') : t('رصيد لصالح الشركة')}</p>
          <Money value={Math.abs(net).toFixed(2)} bold />
        </div>
      </div>
      <ReturnTable title={t('المبيعات')} side={data.sales} />
      <ReturnTable title={t('المشتريات')} side={data.purchases} />
    </div>
  )
}

function documentLabel(line: VatReturnLine) {
  const kind = KIND_LABELS[line.kind] ?? line.kind
  const type = line.type && NOTE_TYPES[line.type] ? ` (${NOTE_TYPES[line.type]})` : ''
  const label = `${kind}${type}`
  return line.reversed ? t('إلغاء {{document}}', { document: label }) : label
}

function ReturnTable({ title, side }: { title: string; side: VatReturnSide }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
      <div className="overflow-x-auto rounded-lg border border-slate-100">
        <table className={REPORT_TABLE}>
          <thead className={REPORT_HEAD}>
            <tr>
              <th className="p-2 text-start">#</th>
              <th className="p-2 text-start">{t('التاريخ')}</th>
              <th className="p-2 text-start">{t('المستند')}</th>
              <th className="p-2 text-start">{t('قبل الضريبة')}</th>
              <th className="p-2 text-start">{t('الضريبة')}</th>
            </tr>
          </thead>
          <tbody>
            {side.lines.length === 0 ? (
              <tr><td colSpan={5} className="p-3 text-center text-slate-400">{t('لا توجد مستندات')}</td></tr>
            ) : (
              side.lines.map((line, index) => (
                <tr key={`${line.kind}-${line.number}-${index}`} className={REPORT_ROW}>
                  <td className="p-2">{index + 1}</td>
                  <td className="p-2 font-mono" dir="ltr">{formatDate(line.date)}</td>
                  <td className="p-2">{documentLabel(line)} {line.number ? <span className="font-mono text-slate-500">· {line.number}</span> : null}</td>
                  <td className="p-2"><Money value={line.taxable_amount} /></td>
                  <td className="p-2"><Money value={line.vat} /></td>
                </tr>
              ))
            )}
            <tr className="border-t border-slate-200 bg-slate-50 font-semibold">
              <td className="p-2" colSpan={3}>{t('الإجمالي')}</td>
              <td className="p-2"><Money value={side.taxable_amount} /></td>
              <td className="p-2"><Money value={side.vat} /></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}

function SettleDialog({ row, onClose }: { row: VatPeriodRow; onClose: () => void }) {
  const settle = useSettleVatPeriod()
  const net = Number(row.net_vat)
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('تسوية الفترة')} <span className="font-mono text-sm" dir="ltr">{periodLabel(row)}</span></DialogTitle>
          <DialogDescription>
            {t('سيُسجل قيد التسوية بتاريخ آخر يوم في الفترة: تُقفل ضريبة المبيعات وضريبة المشتريات على «ضريبة القيمة المضافة المستحقة». بعدها لا يمكن إنشاء أو تعديل أو إلغاء أي مستند عليه ضريبة بتاريخ داخل الفترة.')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1 text-sm">
          <p>{t('ضريبة المبيعات')}: <Money value={row.output_vat} /></p>
          <p>{t('ضريبة المشتريات')}: <Money value={row.input_vat} /></p>
          <p className="font-semibold">{net >= 0 ? t('صافي مستحق للهيئة') : t('رصيد لصالح الشركة')}: <Money value={Math.abs(net).toFixed(2)} bold /></p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button type="button" disabled={settle.isPending} onClick={() => settle.mutate(row.start, { onSuccess: onClose })}>
            {settle.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('تأكيد التسوية')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ row, onClose }: { row: VatPeriodRow; onClose: () => void }) {
  const cancel = useCancelVatSettlement()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء التسوية')} {row.number}</DialogTitle>
          <DialogDescription>{t('سيُلغى قيد التسوية ويُعاد فتح الفترة. استخدمه فقط إذا لم يُقدَّم الإقرار للهيئة بعد.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="vat-cancel-reason">{t('السبب')} <span className="text-red-500">*</span></Label>
          <textarea id="vat-cancel-reason" className="input min-h-[56px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
          {error ? <p className="text-sm text-red-500">{error}</p> : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            className="bg-red-600 hover:bg-red-700"
            disabled={cancel.isPending}
            onClick={() => (reason.trim() ? cancel.mutate({ id: row.id as number, reason: reason.trim() }, { onSuccess: onClose }) : setError(t('اكتب السبب')))}
          >
            {cancel.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('تأكيد الإلغاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
