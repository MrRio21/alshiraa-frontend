import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Eye, Loader2, PieChart, Plus, Printer, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { localizedName } from '@/i18n/locale'
import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportFilterField } from '@/features/transport/components/shared/TransportListFilters'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { PROFIT_DISTRIBUTIONS_CANCEL, PROFIT_DISTRIBUTIONS_STORE } from '../../constants/permissions'
import { useAddProfitDistribution, useCancelProfitDistribution, usePartnersSummary, useProfitDistributions } from '../../hooks/useProfitDistributions'
import type { PartnerBalance, ProfitDistribution, ProfitDistributionListParams } from '../../types/profitDistribution.type'
import { fromCents, toCents, today } from '../expenses/expenseFormUtils'
import { printProfitDistribution } from '../vouchers/printPdf'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { formatAmount } from '../shared/formatAmount'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'
const COLS = 6

const money = (value: string | number) => <span dir="ltr" className="font-mono tabular-nums">{formatAmount(value)}</span>

/**
 * توزيع الأرباح: moves the closed years' profit (retained earnings) to the
 * partners' current accounts; the partners then withdraw it with a payment
 * voucher («سحب شريك»). A distribution is never edited, only cancelled.
 */
export function ProfitDistributionsPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canAdd = hasPermission(PROFIT_DISTRIBUTIONS_STORE)
  const canCancel = hasPermission(PROFIT_DISTRIBUTIONS_CANCEL)
  const [filters, setFilters] = useState<ProfitDistributionListParams>({ page: 1 })
  const { data, isLoading } = useProfitDistributions(filters)
  const { data: summary } = usePartnersSummary()
  const [adding, setAdding] = useState(false)
  const [viewing, setViewing] = useState<ProfitDistribution | null>(null)
  const [cancelling, setCancelling] = useState<ProfitDistribution | null>(null)
  const distributions = data?.data ?? []
  const set = (patch: Partial<ProfitDistributionListParams>) => setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }))

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <PieChart className="h-5 w-5 text-slate-500" />
            {t('توزيع الأرباح')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('يتم التوزيع من الأرباح المرحلة، أي بعد إقفال السنة. يُضاف نصيب كل شريك إلى جاري الشريك، ويسحبه بسند صرف «سحب شريك».')}
          </p>
        </div>
        {canAdd ? (
          <Button onClick={() => setAdding(true)} disabled={!summary || summary.partners.length === 0}>
            <Plus className="ms-1 h-4 w-4" />
            {t('توزيع جديد')}
          </Button>
        ) : null}
      </div>

      <PartnersSummary retained={summary?.retained_earnings ?? null} partners={summary?.partners ?? []} />

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-2.5 lg:items-center" data-testid="profit-distribution-filters">
        <TransportFilterField label={t('من')} inlineLabel>
          <FieldInput id="pd-filter-from" size="sm" type="date" aria-label={t('من تاريخ')} className="lg:w-[150px]" value={filters.from ?? ''} onChange={(event) => set({ from: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('إلى')} inlineLabel>
          <FieldInput id="pd-filter-to" size="sm" type="date" aria-label={t('إلى تاريخ')} className="lg:w-[150px]" value={filters.to ?? ''} onChange={(event) => set({ to: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('الحالة')} inlineLabel>
          <SelectField
            id="pd-filter-status"
            size="sm"
            aria-label={t('الحالة')}
            className="w-32"
            placeholder={t('الكل')}
            options={[
              { value: 'active', label: t('سارية') },
              { value: 'cancelled', label: t('ملغاة') },
            ]}
            value={filters.status ?? ''}
            onChange={(next) => set({ status: (next ?? undefined) as ProfitDistributionListParams['status'] })}
          />
        </TransportFilterField>
      </div>

      <RegisterTable
        tableClassName={hideCols({ 2: 'lg' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'description', label: t('البيان') },
          { key: 'partners', label: t('الشركاء') },
          { key: 'total', label: t('الإجمالي') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && distributions.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={(page) => set({ page })} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={COLS} />
        ) : distributions.length === 0 ? (
          <EmptyState title={t('لا توجد توزيعات أرباح')} icon={PieChart} colSpan={COLS} />
        ) : (
          distributions.map((distribution) => {
            const cancelled = distribution.status === 'cancelled'
            const partnerNames = (distribution.lines ?? []).map((line) => (line.partner_account ? localizedName(line.partner_account) : null)).filter(Boolean).join('، ') || '—'
            return (
              <RegisterRow key={distribution.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <span className={cn('font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>{distribution.number}</span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">{formatDate(distribution.distribution_date)}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className="block max-w-[18rem] truncate" title={distribution.description ?? undefined}>{distribution.description ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className="block max-w-[16rem] truncate" title={partnerNames}>{partnerNames}</span>
                </RegisterCell>
                <RegisterCell>
                  <AmountText value={distribution.total} muted={cancelled} />
                </RegisterCell>
                <RegisterCell>
                  <span title={cancelled ? distribution.cancel_reason ?? undefined : undefined}>
                    <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغى') : t('ساري')} />
                  </span>
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    <button type="button" className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')} aria-label={`${t('عرض')} ${distribution.number}`} onClick={() => setViewing(distribution)}>
                      <Eye className="h-4 w-4" />
                    </button>
                    <button type="button" className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')} aria-label={`${t('طباعة')} ${distribution.number}`} onClick={() => void printProfitDistribution(distribution.id)}>
                      <Printer className="h-4 w-4" />
                    </button>
                    {canCancel && distribution.status === 'active' ? (
                      <button type="button" className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')} aria-label={`${t('إلغاء')} ${distribution.number}`} onClick={() => setCancelling(distribution)}>
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>

      {adding && summary ? <DistributionDialog retained={summary.retained_earnings} partners={summary.partners} onClose={() => setAdding(false)} /> : null}
      {viewing ? <ViewDialog distribution={viewing} onClose={() => setViewing(null)} /> : null}
      {cancelling ? <CancelDialog distribution={cancelling} onClose={() => setCancelling(null)} /> : null}
    </TransportListPageLayout>
  )
}

function PartnersSummary({ retained, partners }: { retained: string | null; partners: PartnerBalance[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3" data-testid="partners-summary">
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 sm:p-4">
        <p className="text-xs font-medium text-emerald-800 sm:text-sm">{t('الأرباح المرحلة المتاحة للتوزيع')}</p>
        <p className="mt-1 text-lg font-bold text-emerald-900 sm:text-xl">{retained === null ? <Loader2 className="h-5 w-5 animate-spin" /> : money(retained)}</p>
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 md:col-span-2">
        <p className="mb-2 text-sm text-slate-600">{t('رصيد الشركاء اليوم')}</p>
        {partners.length === 0 ? (
          <p className="text-sm text-slate-400">{t('لا توجد حسابات شركاء. أنشئ حساباً لكل شريك تحت «جاري الشركاء» في دليل الحسابات.')}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {partners.map((partner) => (
              <li key={partner.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span>{partner.name} <span className="text-xs text-slate-400">· {partner.code}</span></span>
                <span className={cn('font-semibold', Number(partner.balance) < 0 ? 'text-red-600' : 'text-slate-800')}>{money(partner.balance)}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-slate-400">{t('الرصيد السالب يعني أن الشريك سحب أكثر من نصيبه.')}</p>
      </div>
    </div>
  )
}

interface Share {
  partnerId: number
  selected: boolean
  percentage: string
  amount: string
}

function DistributionDialog({ retained, partners, onClose }: { retained: string; partners: PartnerBalance[]; onClose: () => void }) {
  const add = useAddProfitDistribution()
  const [date, setDate] = useState(today())
  const [description, setDescription] = useState('')
  const [total, setTotal] = useState('')
  const [shares, setShares] = useState<Share[]>(() => partners.map((partner) => ({ partnerId: partner.id, selected: true, percentage: '', amount: '' })))
  const update = (partnerId: number, patch: Partial<Share>) => setShares((current) => current.map((share) => (share.partnerId === partnerId ? { ...share, ...patch } : share)))

  const chosen = shares.filter((share) => share.selected)
  const totalCents = chosen.reduce((sum, share) => sum + toCents(share.amount || 0), 0)
  const percentTotal = chosen.reduce((sum, share) => sum + Number(share.percentage || 0), 0)
  const availableCents = toCents(retained)
  const above = totalCents > availableCents
  const ready = chosen.length > 0 && chosen.every((share) => toCents(share.amount || 0) > 0) && !above

  /** «توزيع بالنسب»: each chosen partner's percentage of the total; the last share takes the rounding. */
  const applyPercentages = () => {
    const totalValue = toCents(total || 0)
    let left = totalValue
    const withPercent = chosen.filter((share) => Number(share.percentage) > 0)
    const amounts = new Map<number, string>()
    withPercent.forEach((share, index) => {
      const cents = index === withPercent.length - 1 && Math.abs(percentTotal - 100) < 0.0005 ? left : Math.round((totalValue * Number(share.percentage)) / 100)
      left -= cents
      amounts.set(share.partnerId, fromCents(cents))
    })
    setShares((current) => current.map((share) => (amounts.has(share.partnerId) ? { ...share, amount: amounts.get(share.partnerId) as string } : share)))
  }

  const submit = () => {
    if (!ready) return
    add.mutate(
      {
        distribution_date: date,
        description: description.trim() || undefined,
        lines: chosen.map((share) => ({ partner_account_id: share.partnerId, amount: share.amount, percentage: share.percentage || null })),
      },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t('توزيع أرباح جديد')}</DialogTitle>
          <DialogDescription>
            {t('المتاح من الأرباح المرحلة')}: {money(retained)}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="pd-date">{t('التاريخ')}</Label>
            <FieldInput id="pd-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="pd-description">{t('البيان (اختياري)')}</Label>
            <FieldInput id="pd-description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3 rounded-lg bg-slate-50 p-3">
          <div className="space-y-1">
            <Label htmlFor="pd-total">{t('توزيع بالنسب: المبلغ الكلي')}</Label>
            <NumberInput id="pd-total" value={total} onValueChange={setTotal} />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={applyPercentages} disabled={!(Number(total) > 0) || percentTotal <= 0}>
            {t('احسب المبالغ من النسب')}
          </Button>
          <p className={cn('text-xs', Math.abs(percentTotal - 100) < 0.0005 || percentTotal === 0 ? 'text-slate-500' : 'text-amber-700')}>
            {t('مجموع النسب')}: <span dir="ltr">{Number(percentTotal.toFixed(3))}%</span>
          </p>
        </div>

        <table className="w-full text-sm" data-testid="pd-shares">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="w-10 p-2" />
              <th className="p-2 text-start">{t('الشريك')}</th>
              <th className="w-28 p-2 text-start">{t('النسبة %')}</th>
              <th className="w-40 p-2 text-start">{t('النصيب')}</th>
            </tr>
          </thead>
          <tbody>
            {partners.map((partner) => {
              const share = shares.find((row) => row.partnerId === partner.id) as Share
              return (
                <tr key={partner.id} className="border-t border-slate-100">
                  <td className="p-2">
                    <input type="checkbox" aria-label={`${t('اختيار')} ${partner.name}`} checked={share.selected} onChange={(event) => update(partner.id, { selected: event.target.checked })} />
                  </td>
                  <td className="p-2">{partner.name} <span className="text-xs text-slate-400">· {partner.code}</span></td>
                  <td className="p-2">
                    <NumberInput aria-label={`${t('النسبة')} ${partner.name}`} value={share.percentage} disabled={!share.selected} onValueChange={(value) => update(partner.id, { percentage: value })} />
                  </td>
                  <td className="p-2">
                    <NumberInput aria-label={`${t('النصيب')} ${partner.name}`} value={share.amount} disabled={!share.selected} onValueChange={(value) => update(partner.id, { amount: value })} />
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot className="bg-slate-50 font-semibold">
            <tr>
              <td className="p-2" colSpan={3}>{t('إجمالي التوزيع')}</td>
              <td className={cn('p-2', above ? 'text-red-600' : '')} data-testid="pd-total-shares">{money(fromCents(totalCents))}</td>
            </tr>
          </tfoot>
        </table>
        {above ? <p className="text-sm text-red-600">{t('الإجمالي أكبر من الأرباح المرحلة المتاحة.')}</p> : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button type="button" onClick={submit} disabled={!ready || add.isPending}>
            {add.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null}
            {t('تسجيل التوزيع')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ViewDialog({ distribution, onClose }: { distribution: ProfitDistribution; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('توزيع أرباح')} <span dir="ltr" className="font-mono">{distribution.number}</span></DialogTitle>
          <DialogDescription>{`${formatDate(distribution.distribution_date)}${distribution.description ? ` — ${distribution.description}` : ''}`}</DialogDescription>
        </DialogHeader>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="p-2 text-start">{t('الشريك')}</th>
              <th className="p-2 text-start">{t('النسبة')}</th>
              <th className="p-2 text-start">{t('النصيب')}</th>
            </tr>
          </thead>
          <tbody>
            {(distribution.lines ?? []).map((line, index) => (
              <tr key={index} className="border-t border-slate-100">
                <td className="p-2">{line.partner_account ? `${localizedName(line.partner_account)} · ${line.partner_account.code}` : '—'}</td>
                <td className="p-2" dir="ltr">{line.percentage === null ? '—' : `${Number(line.percentage)}%`}</td>
                <td className="p-2">{money(line.amount)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-slate-50 font-semibold">
            <tr><td className="p-2" colSpan={2}>{t('الإجمالي')}</td><td className="p-2">{money(distribution.total)}</td></tr>
          </tfoot>
        </table>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ distribution, onClose }: { distribution: ProfitDistribution; onClose: () => void }) {
  const cancel = useCancelProfitDistribution()
  const [reason, setReason] = useState('')
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء توزيع الأرباح')} <span dir="ltr" className="font-mono">{distribution.number}</span></DialogTitle>
          <DialogDescription>{t('ستعود أنصبة الشركاء إلى الأرباح المرحلة.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="pd-cancel-reason">{t('سبب الإلغاء')}</Label>
          <textarea id="pd-cancel-reason" className="input min-h-20 w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!reason.trim() || cancel.isPending}
            onClick={() => cancel.mutate({ id: distribution.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t('تأكيد الإلغاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
