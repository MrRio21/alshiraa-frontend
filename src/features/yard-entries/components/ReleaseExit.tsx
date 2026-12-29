import { useState } from 'react'
import { AlertTriangle, Clock, Loader2, LogOut, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { YARD_INVOICES_STORE } from '@/features/accounting/constants/permissions'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/store/authStore'
import { t } from '@/i18n/t'
import { useReleaseYardExit } from '../hooks/useYardExits'
import type { YardExit } from '../types/yardExit.type'
import { EXIT_STATE_LABELS, exitInvoicePath } from '../utils/exitState'

interface ReleaseExitProps {
  entryId: number
  yardId?: number
  exit: Pick<YardExit, 'state' | 'is_invoiced'>
  /** Added to the button's name where many are listed. */
  number?: string
}

/** Confirms that the container left, or lets one leave before its client pays (a permission of its own, with a reason). */
export function ReleaseExitButton({ entryId, yardId, exit, number }: ReleaseExitProps) {
  const canRelease = useAuthStore((state) => state.hasPermission('yard-exits.release'))
  const canReleaseUnpaid = useAuthStore((state) => state.hasPermission('yard-exits.release-unpaid'))
  const { mutate: release, isPending } = useReleaseYardExit(entryId, yardId)
  const [asking, setAsking] = useState(false)
  const named = (label: string) => (number ? `${label} ${number}` : label)

  if (exit.state === 'ready' && canRelease) {
    return (
      <Button
        type="button"
        size="sm"
        disabled={isPending}
        aria-label={named(t('تأكيد الخروج'))}
        onClick={() => {
          if (confirm(t('هل خرجت الحاوية من الساحة؟ سيُخلى مكانها.'))) release({})
        }}
      >
        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
        {t('تأكيد الخروج')}
      </Button>
    )
  }

  // No container leaves without an invoice, even unpaid.
  if (exit.state === 'awaiting_payment' && exit.is_invoiced && canReleaseUnpaid) {
    return (
      <>
        <Button type="button" size="sm" variant="outline" aria-label={named(t('إخراج بدون سداد'))} onClick={() => setAsking(true)}>
          <ShieldAlert className="h-4 w-4" />
          {t('إخراج بدون سداد')}
        </Button>
        {asking && (
          <UnpaidDialog
            isPending={isPending}
            onClose={() => setAsking(false)}
            onSubmit={(reason) => release({ reason }, { onSuccess: () => setAsking(false) })}
          />
        )}
      </>
    )
  }

  return null
}

function UnpaidDialog({ isPending, onClose, onSubmit }: { isPending: boolean; onClose: () => void; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState('')
  const isValid = reason.trim().length >= 3

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إخراج بدون سداد')}</DialogTitle>
          <DialogDescription>
            {t('ستخرج الحاوية قبل أن يسدد العميل النقدي فاتورته، ويبقى المبلغ مستحقًا عليه. يُسجل اسمك والسبب.')}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (isValid && !isPending) onSubmit(reason.trim())
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="unpaid-reason">{t('السبب')}</Label>
            <Input id="unpaid-reason" value={reason} maxLength={500} required onChange={(event) => setReason(event.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t('إلغاء')}
            </Button>
            <Button type="submit" disabled={!isValid || isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('إخراج الحاوية')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** What a container whose exit is recorded still waits for, and the next step. Nothing once it left. */
export function WaitingExitNotice({ entryId, yardId, exit, hideInvoiceLink = false }: { entryId: number; yardId?: number; exit: YardExit; hideInvoiceLink?: boolean }) {
  const canRecord = useAuthStore((state) => state.hasPermission('yard-exits.store'))
  const canInvoice = useAuthStore((state) => state.hasPermission(YARD_INVOICES_STORE)) && canRecord
  if (!exit.state || exit.state === 'released') return null
  const isReady = exit.state === 'ready'
  const overstay = exit.overstay_days ?? 0

  return (
    <section
      role="status"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
        isReady ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
      }`}
    >
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <Clock className={`mt-0.5 h-5 w-5 shrink-0 ${isReady ? 'text-emerald-700' : 'text-amber-700'}`} />
        <div className="min-w-0 text-sm">
          <p className="font-bold text-slate-800">{t(EXIT_STATE_LABELS[exit.state])}</p>
          <p className="mt-0.5 text-slate-600">
            {isReady
              ? t('لا شيء مطلوب قبل الخروج. يُرجى تأكيد الخروج عندما تغادر الحاوية ليُخلى مكانها.')
              : exit.state === 'awaiting_invoice'
                ? t('الحاوية تبقى في مكانها حتى إصدار الفاتورة. كل يوم تأخير يُضاف للحساب.')
              : exit.is_invoiced
                ? t('الفاتورة لم تُحصَّل بعد: الحاوية تبقى في مكانها حتى سدادها كاملة.')
                : t('العميل نقدي: الحاوية تبقى في مكانها حتى إصدار الفاتورة وسدادها. كل يوم تأخير يُضاف للحساب.')}
          </p>
          {overstay > 0 && (
            <p className="mt-1 flex items-center gap-1.5 font-medium text-amber-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {t('دُفع حسابها وما زالت في الساحة منذ {{days}} يوم (بدون رسوم إضافية).', { days: overstay })}
            </p>
          )}
        </div>
      </div>
      {canInvoice && !hideInvoiceLink && !isReady && !exit.is_invoiced && (
        <Button asChild size="sm">
          <Link to={exitInvoicePath(entryId)}>{t('إصدار الفاتورة')}</Link>
        </Button>
      )}
      <ReleaseExitButton entryId={entryId} yardId={yardId} exit={exit} />
    </section>
  )
}
