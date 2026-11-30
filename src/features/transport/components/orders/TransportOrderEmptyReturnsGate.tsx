import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, ShieldCheck, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Can } from '@/components/shared/Can'
import { getValidationErrors } from '@/lib/axios'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { TRANSPORT_EMPTY_RETURN_PERMISSIONS } from '../../hooks/useTransportEmptyReturns'
import {
  useOverrideTransportEmptyReturns,
  useRevokeTransportEmptyReturnOverride,
} from '../../hooks/useTransportEmptyReturnOverride'
import { formatTransportDateTime } from '../../utils/transportOrder.helpers'
import type {
  TransportBillingEmptyReturnItem,
  TransportBillingEmptyReturns,
} from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

/** The containers behind one empties requirement, under its label. */
export function EmptyReturnRequirementContainers({
  code,
  empties,
}: {
  code: string
  empties?: TransportBillingEmptyReturns | null
}) {
  const items: TransportBillingEmptyReturnItem[] =
    code === 'empty_return_proof_missing' ? empties?.proof_missing ?? [] : empties?.pending ?? []

  if (items.length === 0) return null

  return (
    <div className="mt-1 flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item.shipment_container_id}
          className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-600 ring-1 ring-inset ring-slate-200"
        >
          <span dir="ltr" className="font-mono font-semibold text-slate-800">
            {item.container_number ?? `#${item.shipment_container_id}`}
          </span>
          {item.state_label ? <span>· {item.state_label}</span> : null}
        </span>
      ))}
    </div>
  )
}

export function EmptyReturnRequirementLink() {
  return (
    <Can permission={TRANSPORT_EMPTY_RETURN_PERMISSIONS.index}>
      <Link to="/transport/empty-returns" className="text-xs font-medium text-navy-700 hover:underline">
        {t('صفحة الفوارغ')}
      </Link>
    </Can>
  )
}

/**
 * The manager's way past the empties: invoice now, the empties stay open on
 * the empties page. Shows who did it and why once it is given.
 */
export function TransportOrderEmptyReturnsOverride({
  orderId,
  empties,
}: {
  orderId: number
  empties?: TransportBillingEmptyReturns | null
}) {
  const [open, setOpen] = useState(false)
  const revoke = useRevokeTransportEmptyReturnOverride()

  if (!empties) return null

  const override = empties.override
  const outstanding = empties.pending.length + empties.proof_missing.length

  if (override) {
    return (
      <div className="flex flex-wrap items-start justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div className="flex min-w-0 items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-slate-800">
              {t('تم تجاوز شرط الفوارغ للفوترة')}
            </p>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              {[override.by?.name, override.at ? formatTransportDateTime(override.at) : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {override.reason ? (
              <p className="mt-1 whitespace-pre-line text-[12px] text-slate-700">{override.reason}</p>
            ) : null}
            {outstanding > 0 ? (
              <p className="mt-1 text-[11.5px] text-amber-800">
                {t('الفوارغ ما زالت معلّقة في صفحة الفوارغ حتى ترجع فعلاً')}
              </p>
            ) : null}
          </div>
        </div>
        <Can permission={TRANSPORT_ORDER_PERMISSIONS.emptyReturnOverride}>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-navy-700 disabled:opacity-50"
            disabled={revoke.isPending}
            onClick={() => revoke.mutate(orderId)}
          >
            {revoke.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Undo2 className="h-3.5 w-3.5" />}
            {t('إلغاء التجاوز')}
          </button>
        </Can>
      </div>
    )
  }

  if (outstanding === 0) return null

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.emptyReturnOverride}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2.5">
        <p className="text-[11.5px] text-slate-500">
          {t('الفوترة قبل اكتمال الفوارغ تحتاج تجاوزاً من المدير مع ذكر السبب')}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
          <ShieldCheck className="h-3.5 w-3.5" />
          {t('تجاوز شرط الفوارغ')}
        </Button>
      </div>
      {open ? (
        <EmptyReturnsOverrideDialog orderId={orderId} outstanding={outstanding} open={open} onOpenChange={setOpen} />
      ) : null}
    </Can>
  )
}

function EmptyReturnsOverrideDialog({
  orderId,
  outstanding,
  open,
  onOpenChange,
}: {
  orderId: number
  outstanding: number
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { mutate, isPending } = useOverrideTransportEmptyReturns()

  function submit() {
    const trimmed = reason.trim()
    if (trimmed.length < 3) {
      setError(t('اكتب سبب التجاوز'))
      return
    }
    setError(null)
    mutate(
      { id: orderId, reason: trimmed },
      {
        onSuccess: () => onOpenChange(false),
        onError: (failure) => {
          const fields = getValidationErrors(failure)
          if (fields?.reason?.[0]) setError(fields.reason[0])
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>{t('تجاوز شرط الفوارغ')}</DialogTitle>
          <DialogDescription>
            {t('يسمح بفوترة الأمر الآن رغم وجود فوارغ معلّقة')} ({outstanding}).{' '}
            {t('الفوارغ لا تُعلَّم كمرتجعة وتبقى في صفحة الفوارغ.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1.5">
          <Label htmlFor={`empty-override-reason-${orderId}`}>{t('سبب التجاوز')}</Label>
          <textarea
            id={`empty-override-reason-${orderId}`}
            className="input min-h-[88px]"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={t('مثال: العميل طلب الفاتورة والإيميل سيصل لاحقاً')}
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <p className="text-[11.5px] text-slate-500">{t('يُسجَّل السبب واسمك في سجل التدقيق.')}</p>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={submit} disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('تأكيد التجاوز')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
