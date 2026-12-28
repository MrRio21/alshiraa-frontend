import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, Loader2, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatAmount } from '../shared/formatAmount'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { REPORT_HEAD, REPORT_ROW, REPORT_TABLE, REPORT_WRAP } from '../shared/reportStyles'
import { useAuthStore } from '@/store/authStore'
import { FIXED_ASSETS_CANCEL_DEPRECIATION, FIXED_ASSETS_DEPRECIATE } from '../../constants/permissions'
import { useCancelDepreciationRun, useDepreciationPreview, useDepreciationRuns, useRunDepreciation } from '../../hooks/useFixedAssets'
import type { DepreciationRun } from '../../types/fixedAsset.type'

function Money({ value, bold }: { value: string; bold?: boolean }) {
  return (
    <span dir="ltr" className={cn('font-mono tabular-nums', bold && 'font-semibold')}>
      {formatAmount(value)}
    </span>
  )
}

/** الإهلاك: the next month to run (preview, then run once its last day has come), and every run with cancelling the latest. */
export function DepreciationPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: preview, isLoading: previewLoading } = useDepreciationPreview()
  const { data: runs, isLoading } = useDepreciationRuns()
  const run = useRunDepreciation()
  const [cancelling, setCancelling] = useState<DepreciationRun | null>(null)
  const latestPosted = (runs ?? []).find((item) => item.status === 'posted')

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to="/accounting/fixed-assets" className="text-sm text-slate-500 hover:text-navy-700">{t('الأصول الثابتة')}</Link>
        <h1 className="text-xl font-bold text-slate-800">{t('الإهلاك الشهري')}</h1>
        <p className="text-sm text-slate-500">
          {t('قسط ثابت: يُهلَك كل أصل شهرياً بمقدار (التكلفة − القيمة المتبقية) ÷ العمر الإنتاجي. تُشغَّل الشهور بالترتيب ومرة واحدة، في آخر يوم من الشهر أو بعده. القيد: مدين مصروف الإهلاك (على المركبة) / دائن مجمع الإهلاك.')}
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5" data-testid="depreciation-preview">
        {previewLoading || !preview ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
        ) : preview.month === null ? (
          <p className="text-center text-slate-400">{t('لا توجد أصول ثابتة للإهلاك')}</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold text-slate-800">
                {t('الشهر التالي')}: <span dir="ltr" className="font-mono">{formatDate(preview.month)}</span>
                <span className="ms-3 text-sm font-normal text-slate-500">{t('الإجمالي')}: <Money value={preview.total} bold /></span>
              </h2>
              {hasPermission(FIXED_ASSETS_DEPRECIATE) ? (
                <Button onClick={() => run.mutate()} disabled={!preview.can_run || run.isPending}>
                  <CalendarCheck className="ms-1 h-4 w-4" />
                  {t('تشغيل إهلاك الشهر')}
                </Button>
              ) : null}
            </div>
            {!preview.can_run ? (
              <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-700">
                {t('لم ينتهِ الشهر بعد؛ يمكنك تشغيله ابتداءً من يوم')} <span dir="ltr" className="font-mono">{formatDate(preview.month_end)}</span>
              </p>
            ) : null}
            <div className="overflow-x-auto rounded-lg border border-slate-100">
              <table className={REPORT_TABLE}>
                <thead className={REPORT_HEAD}>
                  <tr>
                    <th className="p-2 text-start">{t('الأصل')}</th>
                    <th className="p-2 text-start">{t('التكلفة')}</th>
                    <th className="p-2 text-start">{t('الإهلاك قبل الشهر')}</th>
                    <th className="p-2 text-start">{t('إهلاك الشهر')}</th>
                    <th className="p-2 text-start">{t('القيمة الدفترية بعده')}</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.lines.length === 0 ? (
                    <tr><td colSpan={5} className="p-3 text-center text-slate-400">{t('لا توجد أصول عليها إهلاك هذا الشهر')}</td></tr>
                  ) : (
                    preview.lines.map((line) => (
                      <tr key={line.fixed_asset_id} className={REPORT_ROW}>
                        <td className="p-2">{line.name} <span dir="ltr" className="font-mono text-slate-500">· {line.number}</span></td>
                        <td className="p-2"><Money value={line.cost} /></td>
                        <td className="p-2"><Money value={line.accumulated_before} /></td>
                        <td className="p-2"><Money value={line.amount} bold /></td>
                        <td className="p-2"><Money value={line.book_value_after} /></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className={REPORT_WRAP}>
        {isLoading ? (
          <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin text-slate-400" />
        ) : (
          <table className={REPORT_TABLE}>
            <thead className={REPORT_HEAD}>
              <tr>
                <th className="p-2 text-start">{t('الشهر')}</th>
                <th className="p-2 text-start">{t('الرقم')}</th>
                <th className="p-2 text-start">{t('عدد الأصول')}</th>
                <th className="p-2 text-start">{t('الإجمالي')}</th>
                <th className="p-2 text-start">{t('بواسطة')}</th>
                <th className="p-2 text-start">{t('الحالة')}</th>
                <th className="p-2 text-start" />
              </tr>
            </thead>
            <tbody>
              {(runs ?? []).length === 0 ? (
                <tr><td colSpan={7} className="p-4 text-center text-slate-400">{t('لا يوجد إهلاك بعد')}</td></tr>
              ) : (
                (runs ?? []).map((item) => (
                  <tr key={item.id} className={REPORT_ROW}>
                    <td className="p-2 font-mono" dir="ltr">{formatDate(item.month)}</td>
                    <td className="p-2 font-mono" dir="ltr">{item.number}</td>
                    <td className="p-2">{item.lines.length}</td>
                    <td className="p-2"><Money value={item.total} bold /></td>
                    <td className="p-2">{item.created_by ?? '—'}</td>
                    <td className="p-2">
                      {item.status === 'posted' ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">{t('مسجل')}</span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500" title={item.cancel_reason ?? ''}>{t('ملغي')}</span>
                      )}
                    </td>
                    <td className="p-2 text-end">
                      {latestPosted?.id === item.id && hasPermission(FIXED_ASSETS_CANCEL_DEPRECIATION) ? (
                        <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => setCancelling(item)}>
                          <Undo2 className="ms-1 h-4 w-4" />
                          {t('إلغاء الإهلاك')}
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {cancelling ? <CancelRunDialog run={cancelling} onClose={() => setCancelling(null)} /> : null}
    </TransportListPageLayout>
  )
}

function CancelRunDialog({ run, onClose }: { run: DepreciationRun; onClose: () => void }) {
  const cancel = useCancelDepreciationRun()
  const [reason, setReason] = useState('')

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء إهلاك شهر')} <span dir="ltr" className="font-mono">{formatDate(run.month)}</span></DialogTitle>
          <DialogDescription>{t('يُلغى القيد ويمكن تشغيل الشهر مرة أخرى. يُلغى آخر إهلاك فقط.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="dep-cancel-reason">{t('السبب')}</Label>
          <textarea id="dep-cancel-reason" className="input min-h-[64px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            className="bg-red-600 hover:bg-red-700"
            disabled={!reason.trim() || cancel.isPending}
            onClick={() => cancel.mutate({ id: run.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t('إلغاء الإهلاك')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
