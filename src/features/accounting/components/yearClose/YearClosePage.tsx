import { useState } from 'react'
import { CheckCircle2, Loader2, Lock, Undo2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { formatAmount } from '../shared/formatAmount'
import { REPORT_HEAD, REPORT_ROW, REPORT_TABLE } from '../shared/reportStyles'
import { useAuthStore } from '@/store/authStore'
import { YEAR_CLOSE_CLOSE, YEAR_CLOSE_REOPEN } from '../../constants/permissions'
import { useCloseYear, useReopenYear, useYearClosePreview, useYearCloseYears } from '../../hooks/useYearClose'
import type { IncomeStatementLine, YearCloseCheck, YearCloseRow, YearClosing } from '../../types/yearClose.type'

function Money({ value, bold }: { value: string; bold?: boolean }) {
  return (
    <span dir="ltr" className={cn('font-mono tabular-nums', bold && 'font-semibold')}>
      {formatAmount(value)}
    </span>
  )
}

const CHECK_LABELS: Record<YearCloseCheck['key'], string> = {
  depreciation: 'تم تسجيل الإهلاك لجميع أشهر السنة',
  vat: 'تمت تسوية جميع الفترات الضريبية في السنة',
  zakat: 'تم تسجيل الزكاة وضريبة الدخل',
}

/**
 * القفل السنوي: each year's income statement, the checks before closing,
 * closing in order (revenue and expenses into retained earnings, the year
 * locked) and reopening the latest closed year (admin).
 */
export function YearClosePage() {
  const { data, isLoading } = useYearCloseYears()
  const years = data?.years ?? []
  const [selected, setSelected] = useState<number | null>(null)
  const current = selected ?? years.find((row) => row.is_next && row.finished)?.year ?? years.find((row) => row.finished)?.year ?? years[0]?.year ?? null
  const row = years.find((item) => item.year === current) ?? null

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-slate-800">{t('القفل السنوي')}</h1>
        <p className="text-sm text-slate-500">
          {t('في نهاية السنة تُقفل الإيرادات والمصروفات في «الأرباح المرحلة» بقيد بتاريخ 31 ديسمبر، وتُقفل السنة فلا يمكن إنشاء أو تعديل أو إلغاء أي قيد بتاريخ داخلها. تنتقل أرصدة الأصول والخصوم إلى السنة الجديدة. تُقفل السنوات بالترتيب.')}
        </p>
      </div>

      {isLoading ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="tablist">
            {years.map((item) => (
              <button
                key={item.year}
                type="button"
                role="tab"
                aria-selected={item.year === current}
                onClick={() => setSelected(item.year)}
                className={cn(
                  'flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm',
                  item.year === current ? 'border-navy-600 bg-navy-50 text-navy-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                )}
              >
                <span dir="ltr" className="font-mono">{item.year}</span>
                {item.closing ? <Lock className="h-3.5 w-3.5 text-emerald-600" aria-label={t('مغلقة')} /> : null}
              </button>
            ))}
          </div>
          {row ? <YearPanel key={row.year} row={row} /> : null}
        </>
      )}
    </TransportListPageLayout>
  )
}

function YearPanel({ row }: { row: YearCloseRow }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: preview, isLoading } = useYearClosePreview(row.year)
  const close = useCloseYear()
  const [confirming, setConfirming] = useState(false)
  const [reopening, setReopening] = useState(false)

  if (isLoading || !preview) {
    return <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
  }
  const profit = Number(preview.net_profit) >= 0

  return (
    <div className="space-y-4" data-testid={`year-${row.year}`}>
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-800">{t('قائمة الدخل')} — <span dir="ltr" className="font-mono">{row.year}</span></h2>
          {row.closing ? (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
              {t('مغلقة')} · <span dir="ltr" className="font-mono">{row.closing.number}</span>
              {row.closing.created_by ? ` · ${row.closing.created_by}` : ''}
            </span>
          ) : null}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <StatementSide title={t('الإيرادات')} lines={preview.revenue} total={preview.total_revenue} />
          <StatementSide title={t('المصروفات')} lines={preview.expenses} total={preview.total_expenses} />
        </div>
        <div className={cn('mt-4 flex items-center justify-between rounded-lg p-3', profit ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700')}>
          <span className="font-semibold">{profit ? t('صافي الربح') : t('صافي الخسارة')}</span>
          <Money value={String(Math.abs(Number(preview.net_profit)).toFixed(2))} bold />
        </div>
      </div>

      {row.closing ? (
        row.can_reopen && hasPermission(YEAR_CLOSE_REOPEN) ? (
          <div className="flex justify-end">
            <Button variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => setReopening(true)}>
              <Undo2 className="ms-1 h-4 w-4" />
              {t('إعادة فتح السنة')}
            </Button>
          </div>
        ) : null
      ) : !row.finished ? (
        <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-700">{t('لم تنتهِ السنة بعد؛ يتم الإقفال بعد 31 ديسمبر.')}</p>
      ) : (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold text-slate-800">{t('قبل الإقفال')}</h3>
          <ul className="space-y-2">
            {preview.checks.map((check) => (
              <li key={check.key} className="flex items-start gap-2 text-sm" data-testid={`check-${check.key}`}>
                {check.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />}
                <span>
                  {t(CHECK_LABELS[check.key])}
                  {!check.done ? <span className="block text-xs text-red-600">{check.message}</span> : null}
                </span>
              </li>
            ))}
          </ul>
          {!row.is_next ? <p className="text-sm text-amber-700">{t('تُقفل السنوات بالترتيب؛ أقفل السنة السابقة أولاً.')}</p> : null}
          {hasPermission(YEAR_CLOSE_CLOSE) ? (
            <div className="flex justify-end">
              <Button onClick={() => setConfirming(true)} disabled={!preview.can_close || close.isPending}>
                <Lock className="ms-1 h-4 w-4" />
                {t('إقفال السنة')}
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('إقفال سنة')} <span dir="ltr" className="font-mono">{row.year}</span></DialogTitle>
            <DialogDescription>
              {t('ستُقفل الإيرادات والمصروفات في «الأرباح المرحلة» بقيد بتاريخ 31 ديسمبر، ولن يمكن بعدها إنشاء أو تعديل أو إلغاء أي قيد بتاريخ داخل السنة. إعادة الفتح للمسؤول فقط.')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-between text-sm">
            <span>{profit ? t('صافي الربح') : t('صافي الخسارة')}</span>
            <Money value={String(Math.abs(Number(preview.net_profit)).toFixed(2))} bold />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>{t('رجوع')}</Button>
            <Button disabled={close.isPending} onClick={() => close.mutate(row.year, { onSuccess: () => setConfirming(false) })}>
              {t('تأكيد الإقفال')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {reopening && row.closing ? <ReopenDialog closing={row.closing} onClose={() => setReopening(false)} /> : null}
    </div>
  )
}

function StatementSide({ title, lines, total }: { title: string; lines: IncomeStatementLine[]; total: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-100">
      <table className={REPORT_TABLE}>
        <thead className={REPORT_HEAD}>
          <tr>
            <th className="p-2 text-start">{title}</th>
            <th className="p-2 text-end">{t('الرصيد')}</th>
          </tr>
        </thead>
        <tbody>
          {lines.length === 0 ? (
            <tr><td colSpan={2} className="p-3 text-center text-slate-400">{t('لا توجد حركة')}</td></tr>
          ) : (
            lines.map((line) => (
              <tr key={line.account_id} className={REPORT_ROW}>
                <td className="p-2">
                  <span dir="ltr" className="me-2 font-mono text-slate-400">{line.code}</span>
                  {line.name_ar}
                </td>
                <td className="p-2 text-end"><Money value={line.balance} /></td>
              </tr>
            ))
          )}
          <tr className="border-t border-slate-200 bg-slate-50">
            <td className="p-2 font-semibold">{t('الإجمالي')}</td>
            <td className="p-2 text-end"><Money value={total} bold /></td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}

function ReopenDialog({ closing, onClose }: { closing: YearClosing; onClose: () => void }) {
  const reopen = useReopenYear()
  const [reason, setReason] = useState('')

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إعادة فتح سنة')} <span dir="ltr" className="font-mono">{closing.year}</span></DialogTitle>
          <DialogDescription>{t('يُلغى قيد الإقفال وتعود السنة مفتوحة. لآخر سنة مُقفلة فقط.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="year-reopen-reason">{t('السبب')}</Label>
          <textarea id="year-reopen-reason" className="input min-h-[64px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            className="bg-red-600 hover:bg-red-700"
            disabled={!reason.trim() || reopen.isPending}
            onClick={() => reopen.mutate({ id: closing.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t('إعادة فتح السنة')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
