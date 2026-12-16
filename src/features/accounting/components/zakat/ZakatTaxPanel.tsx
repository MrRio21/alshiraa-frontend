import { useState } from 'react'
import { Loader2, Save, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { ZAKAT_TAX_CANCEL, ZAKAT_TAX_POST } from '../../constants/permissions'
import { useCancelZakatTax, usePostZakatTax, useZakatYears } from '../../hooks/useZakatTax'
import type { ZakatTaxAssessment, ZakatYearRow } from '../../types/zakatTax.type'

function Money({ value, bold }: { value: string; bold?: boolean }) {
  return (
    <span dir="ltr" className={cn('font-mono', bold && 'font-semibold')}>
      {formatMoney(value)}
    </span>
  )
}

/**
 * الزكاة وضريبة الدخل: per calendar year, the accountant enters the zakat
 * and / or income tax amounts (computed by the chartered accountant) with
 * notes for the details. Posted on Dec 31 once the year is over.
 */
export function ZakatTaxPanel() {
  const { data, isLoading } = useZakatYears()

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-800">{t('الزكاة وضريبة الدخل')}</h2>
        <p className="text-sm text-slate-500">
          {t('اكتب مبلغ الزكاة أو ضريبة الدخل أو كليهما للسنة، واكتب تفاصيل الحساب في الملاحظات. يُسجل القيد بتاريخ 31 ديسمبر بعد انتهاء السنة، مرة واحدة في السنة: مدين مصروف الزكاة / الضريبة، دائن الزكاة / الضريبة المستحقة. ويكون السداد بسند صرف.')}
        </p>
      </div>

      {isLoading ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      ) : (
        (data?.years ?? []).map((row) => <YearCard key={row.year} row={row} />)
      )}
    </div>
  )
}

function YearCard({ row }: { row: ZakatYearRow }) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5" data-testid={`zakat-year-${row.year}`}>
      <h2 className="font-semibold text-slate-800">
        {t('سنة')} <span dir="ltr" className="font-mono">{row.year}</span>
      </h2>
      {row.assessment ? (
        <PostedYear assessment={row.assessment} />
      ) : row.finished ? (
        <PostForm year={row.year} />
      ) : (
        <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-700">
          {t('لم تنتهِ السنة بعد؛ تُسجل الزكاة والضريبة بعد 31 ديسمبر.')}
        </p>
      )}
    </div>
  )
}

function PostForm({ year }: { year: number }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const post = usePostZakatTax()
  const [zakat, setZakat] = useState('')
  const [tax, setTax] = useState('')
  const [notes, setNotes] = useState('')
  const [confirming, setConfirming] = useState(false)
  const total = (Number(zakat || 0) + Number(tax || 0)).toFixed(2)
  // a year with nothing due is recorded with zero amounts and a note saying why (the yearly close needs it)
  const canPost = Number(zakat || 0) > 0 || Number(tax || 0) > 0 || notes.trim() !== ''

  if (!hasPermission(ZAKAT_TAX_POST)) {
    return <p className="text-sm text-slate-400">{t('لم تُسجل بعد')}</p>
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor={`zakat-${year}`}>{t('مبلغ الزكاة')}</Label>
          <NumberInput id={`zakat-${year}`} value={zakat} onValueChange={setZakat} placeholder="0.00" />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`tax-${year}`}>{t('مبلغ ضريبة الدخل')}</Label>
          <NumberInput id={`tax-${year}`} value={tax} onValueChange={setTax} placeholder="0.00" />
        </div>
        <div className="space-y-1">
          <Label>{t('الإجمالي')}</Label>
          <div className="flex h-10 items-center rounded-md bg-slate-50 px-3">
            <Money value={total} bold />
          </div>
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`notes-${year}`}>{t('الملاحظات (تفاصيل الحساب)')}</Label>
        <textarea
          id={`notes-${year}`}
          className="input min-h-[96px] w-full"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder={t('مثلاً: الوعاء الزكوي، نسب الملاك، رقم الإقرار… وإذا لم يكن هناك زكاة أو ضريبة هذه السنة فاترك المبلغين صفراً واكتب السبب هنا.')}
        />
      </div>
      <div className="flex justify-end">
        <Button onClick={() => setConfirming(true)} disabled={!canPost || post.isPending}>
          <Save className="ms-1 h-4 w-4" />
          {t('تسجيل')}
        </Button>
      </div>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('تسجيل الزكاة وضريبة الدخل')} <span dir="ltr" className="font-mono">{year}</span></DialogTitle>
            <DialogDescription>{t('سيُسجل القيد بتاريخ 31 ديسمبر. تُسجل السنة مرة واحدة، وفي حال وجود خطأ يمكن للمسؤول فقط إلغاؤها.')}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span>{t('الزكاة')}</span><Money value={Number(zakat || 0).toFixed(2)} /></div>
            <div className="flex justify-between"><span>{t('ضريبة الدخل')}</span><Money value={Number(tax || 0).toFixed(2)} /></div>
            <div className="flex justify-between border-t border-slate-100 pt-1"><span>{t('الإجمالي')}</span><Money value={total} bold /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>{t('رجوع')}</Button>
            <Button
              disabled={post.isPending}
              onClick={() =>
                post.mutate(
                  { year, zakat_amount: Number(zakat || 0), tax_amount: Number(tax || 0), notes: notes.trim() || null },
                  { onSuccess: () => setConfirming(false) },
                )
              }
            >
              {t('تأكيد التسجيل')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PostedYear({ assessment }: { assessment: ZakatTaxAssessment }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [cancelling, setCancelling] = useState(false)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 text-sm md:grid-cols-4">
        <div><span className="text-slate-500">{t('الرقم')}: </span><span dir="ltr" className="font-mono">{assessment.number}</span></div>
        <div><span className="text-slate-500">{t('الزكاة')}: </span><Money value={assessment.zakat_amount} /></div>
        <div><span className="text-slate-500">{t('ضريبة الدخل')}: </span><Money value={assessment.tax_amount} /></div>
        <div><span className="text-slate-500">{t('الإجمالي')}: </span><Money value={assessment.total} bold /></div>
      </div>
      {assessment.notes ? (
        <div className="whitespace-pre-wrap rounded-md bg-slate-50 p-3 text-sm text-slate-700">{assessment.notes}</div>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">{t('مسجل')}</span>
          {assessment.created_by ? <span className="ms-2">{t('بواسطة')} {assessment.created_by}</span> : null}
        </span>
        {hasPermission(ZAKAT_TAX_CANCEL) ? (
          <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50" onClick={() => setCancelling(true)}>
            <Undo2 className="ms-1 h-4 w-4" />
            {t('إلغاء التسجيل')}
          </Button>
        ) : null}
      </div>
      {cancelling ? <CancelDialog assessment={assessment} onClose={() => setCancelling(false)} /> : null}
    </div>
  )
}

function CancelDialog({ assessment, onClose }: { assessment: ZakatTaxAssessment; onClose: () => void }) {
  const cancel = useCancelZakatTax()
  const [reason, setReason] = useState('')

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء تسجيل سنة')} <span dir="ltr" className="font-mono">{assessment.year}</span></DialogTitle>
          <DialogDescription>{t('يُلغى القيد ويمكن تسجيل السنة مرة أخرى.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="zakat-cancel-reason">{t('السبب')}</Label>
          <textarea id="zakat-cancel-reason" className="input min-h-[64px] w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            className="bg-red-600 hover:bg-red-700"
            disabled={!reason.trim() || cancel.isPending}
            onClick={() => cancel.mutate({ id: assessment.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t('إلغاء التسجيل')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
