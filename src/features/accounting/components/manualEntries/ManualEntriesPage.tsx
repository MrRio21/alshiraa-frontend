import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Eye, Loader2, NotebookPen, Paperclip, Plus, Printer, Trash2, XCircle } from 'lucide-react'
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
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { manualEntriesService } from '../../api/manualEntriesService'
import { MANUAL_ENTRIES_CANCEL, MANUAL_ENTRIES_STORE } from '../../constants/permissions'
import { useAddManualEntry, useCancelManualEntry, useManualEntries, useManualEntry, useManualEntryAccounts } from '../../hooks/useManualEntries'
import type { ManualEntry, ManualEntryAccountOption, ManualEntryListParams } from '../../types/manualEntry.type'
import { fromCents, toCents, today } from '../expenses/expenseFormUtils'
import { printManualEntry } from '../vouchers/printPdf'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { formatAmount } from '../shared/formatAmount'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'
const COLS = 6

const money = (value: string | number) => <span dir="ltr" className="font-mono tabular-nums">{formatAmount(value)}</span>

/**
 * القيود اليدوية: adjustments with no other document. Accounts other
 * documents keep (parties, deposits, advances, VAT, …) are not offered. An
 * entry is never edited; it is cancelled with a reason.
 */
export function ManualEntriesPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canAdd = hasPermission(MANUAL_ENTRIES_STORE)
  const canCancel = hasPermission(MANUAL_ENTRIES_CANCEL)
  const [filters, setFilters] = useState<ManualEntryListParams>({ page: 1 })
  const { data, isLoading } = useManualEntries(filters)
  const { data: accounts = [] } = useManualEntryAccounts(canAdd)
  const [adding, setAdding] = useState(false)
  const [viewing, setViewing] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState<ManualEntry | null>(null)
  const entries = data?.data ?? []
  const set = (patch: Partial<ManualEntryListParams>) => setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }))

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <NotebookPen className="h-5 w-5 text-slate-500" />
            {t('القيود اليدوية')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('للتسويات التي ليس لها مستند. حسابات العملاء والموردين والأمانات والسلف والضريبة وغيرها غير متاحة هنا، وتُعدَّل من مستنداتها. لا يُعدَّل القيد، ويُلغى مع ذكر السبب.')}
          </p>
        </div>
        {canAdd ? (
          <Button onClick={() => setAdding(true)}>
            <Plus className="ms-1 h-4 w-4" />
            {t('قيد يدوي جديد')}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-2.5 lg:items-center" data-testid="manual-entry-filters">
        <TransportFilterField label={t('من')} inlineLabel>
          <FieldInput id="me-filter-from" size="sm" type="date" aria-label={t('من تاريخ')} className="lg:w-[150px]" value={filters.from ?? ''} onChange={(event) => set({ from: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('إلى')} inlineLabel>
          <FieldInput id="me-filter-to" size="sm" type="date" aria-label={t('إلى تاريخ')} className="lg:w-[150px]" value={filters.to ?? ''} onChange={(event) => set({ to: event.target.value || undefined })} />
        </TransportFilterField>
        <TransportFilterField label={t('الحساب')} inlineLabel>
          <SelectField
            id="me-filter-account"
            size="sm"
            aria-label={t('الحساب')}
            className="w-52"
            placeholder={t('كل الحسابات')}
            options={accounts.map((account) => ({ value: account.id, label: account.name, hint: account.code }))}
            value={filters.account_id ?? null}
            onChange={(next) => set({ account_id: next ?? undefined })}
          />
        </TransportFilterField>
        <TransportFilterField label={t('الحالة')} inlineLabel>
          <SelectField
            id="me-filter-status"
            size="sm"
            aria-label={t('الحالة')}
            className="w-32"
            placeholder={t('الكل')}
            options={[
              { value: 'active', label: t('سارية') },
              { value: 'cancelled', label: t('ملغاة') },
            ]}
            value={filters.status ?? ''}
            onChange={(next) => set({ status: (next ?? undefined) as ManualEntryListParams['status'] })}
          />
        </TransportFilterField>
      </div>

      <RegisterTable
        tableClassName={hideCols({ 3: 'lg' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'description', label: t('البيان') },
          { key: 'reference', label: t('رقم مرجعي') },
          { key: 'total', label: t('الإجمالي') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && entries.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={(page) => set({ page })} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={COLS} />
        ) : entries.length === 0 ? (
          <EmptyState title={t('لا توجد قيود يدوية')} icon={NotebookPen} colSpan={COLS} />
        ) : (
          entries.map((entry) => {
            const cancelled = entry.status === 'cancelled'
            return (
              <RegisterRow key={entry.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <span className={cn('font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>{entry.number}</span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">{formatDate(entry.entry_date)}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className="block max-w-[22rem] truncate" title={entry.description}>{entry.description}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className="font-mono text-xs text-slate-600" dir="ltr">{entry.reference ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <AmountText value={entry.total} muted={cancelled} />
                </RegisterCell>
                <RegisterCell>
                  <span title={cancelled ? entry.cancel_reason ?? undefined : undefined}>
                    <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغى') : t('ساري')} />
                  </span>
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    <button type="button" className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')} aria-label={`${t('عرض')} ${entry.number}`} onClick={() => setViewing(entry.id)}>
                      <Eye className="h-4 w-4" />
                    </button>
                    <button type="button" className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')} aria-label={`${t('طباعة')} ${entry.number}`} onClick={() => void printManualEntry(entry.id)}>
                      <Printer className="h-4 w-4" />
                    </button>
                    {entry.has_attachment ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')}
                        aria-label={`${t('المرفق')} ${entry.number}`}
                        onClick={() => void downloadAuthorizedFile(manualEntriesService.attachmentPath(entry.id)).then(openBlobInNewTab)}
                      >
                        <Paperclip className="h-4 w-4" />
                      </button>
                    ) : null}
                    {canCancel && entry.status === 'active' ? (
                      <button type="button" className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')} aria-label={`${t('إلغاء')} ${entry.number}`} onClick={() => setCancelling(entry)}>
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

      {adding ? <EntryDialog accounts={accounts} onClose={() => setAdding(false)} /> : null}
      {viewing !== null ? <ViewDialog id={viewing} onClose={() => setViewing(null)} /> : null}
      {cancelling ? <CancelDialog entry={cancelling} onClose={() => setCancelling(null)} /> : null}
    </TransportListPageLayout>
  )
}

interface LineDraft {
  key: number
  accountId: number | null
  debit: string
  credit: string
  description: string
  vehicleId: number | null
}

const emptyLine = (key: number): LineDraft => ({ key, accountId: null, debit: '', credit: '', description: '', vehicleId: null })

function EntryDialog({ accounts, onClose }: { accounts: ManualEntryAccountOption[]; onClose: () => void }) {
  const add = useAddManualEntry()
  const [date, setDate] = useState(today())
  const [description, setDescription] = useState('')
  const [reference, setReference] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [lines, setLines] = useState<LineDraft[]>([emptyLine(1), emptyLine(2)])
  const [nextKey, setNextKey] = useState(3)
  const update = (key: number, patch: Partial<LineDraft>) => setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))

  const debitCents = lines.reduce((sum, line) => sum + toCents(line.debit || 0), 0)
  const creditCents = lines.reduce((sum, line) => sum + toCents(line.credit || 0), 0)
  const filled = lines.filter((line) => line.accountId !== null && (toCents(line.debit || 0) > 0) !== (toCents(line.credit || 0) > 0))
  const bothSides = lines.some((line) => toCents(line.debit || 0) > 0 && toCents(line.credit || 0) > 0)
  const balanced = debitCents > 0 && debitCents === creditCents
  const ready = description.trim() !== '' && filled.length >= 2 && filled.length === lines.length && !bothSides && balanced

  const submit = () => {
    if (!ready) return
    add.mutate(
      {
        entry_date: date,
        description: description.trim(),
        reference: reference.trim() || undefined,
        lines: lines.map((line) => ({
          account_id: line.accountId as number,
          debit: toCents(line.debit || 0) > 0 ? line.debit : undefined,
          credit: toCents(line.credit || 0) > 0 ? line.credit : undefined,
          description: line.description.trim() || undefined,
          vehicle_id: line.vehicleId,
        })),
        attachment,
      },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>{t('قيد يدوي جديد')}</DialogTitle>
          <DialogDescription>{t('كل سطر إما مدين أو دائن، ويجب أن يساوي إجمالي المدين إجمالي الدائن.')}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="space-y-1">
            <Label htmlFor="me-date">{t('التاريخ')}</Label>
            <FieldInput id="me-date" type="date" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="me-description">{t('البيان')}</Label>
            <FieldInput id="me-description" value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="me-reference">{t('رقم مرجعي (اختياري)')}</Label>
            <FieldInput id="me-reference" dir="ltr" value={reference} onChange={(event) => setReference(event.target.value)} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <Label htmlFor="me-attachment">{t('مرفق (اختياري)')}</Label>
            <FieldInput id="me-attachment" type="file" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-sm" data-testid="me-lines">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-2 text-start">{t('الحساب')}</th>
                <th className="w-32 p-2 text-start">{t('مدين')}</th>
                <th className="w-32 p-2 text-start">{t('دائن')}</th>
                <th className="p-2 text-start">{t('بيان السطر')}</th>
                <th className="w-52 p-2 text-start">{t('المركبة')}</th>
                <th className="w-10 p-2" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, index) => (
                <tr key={line.key} className="border-t border-slate-100 align-middle">
                  <td className="p-2">
                    <SelectField
                      aria-label={`${t('الحساب')} ${index + 1}`}
                      className="min-w-[12rem]"
                      allowEmpty
                      placeholder={t('— اختر —')}
                      options={accounts.map((account) => ({ value: account.id, label: account.name, hint: account.code }))}
                      value={line.accountId}
                      onChange={(next) => update(line.key, { accountId: next })}
                    />
                  </td>
                  <td className="p-2"><NumberInput aria-label={`${t('مدين')} ${index + 1}`} value={line.debit} onValueChange={(value) => update(line.key, { debit: value })} /></td>
                  <td className="p-2"><NumberInput aria-label={`${t('دائن')} ${index + 1}`} value={line.credit} onValueChange={(value) => update(line.key, { credit: value })} /></td>
                  <td className="p-2">
                    <FieldInput aria-label={`${t('بيان السطر')} ${index + 1}`} value={line.description} onChange={(event) => update(line.key, { description: event.target.value })} />
                  </td>
                  <td className="p-2">
                    <TransportVehicleSelect value={line.vehicleId} onChange={(id) => update(line.key, { vehicleId: id })} activeOnly={false} placeholder={t('— بدون —')} />
                  </td>
                  <td className="p-2">
                    {lines.length > 2 ? (
                      <Button type="button" variant="ghost" size="sm" aria-label={`${t('حذف السطر')} ${index + 1}`} onClick={() => setLines((current) => current.filter((row) => row.key !== line.key))}>
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 font-semibold">
              <tr>
                <td className="p-2">{t('الإجمالي')}</td>
                <td className="p-2" data-testid="me-debit-total">{money(fromCents(debitCents))}</td>
                <td className="p-2" data-testid="me-credit-total">{money(fromCents(creditCents))}</td>
                <td className={cn('p-2 text-xs', balanced ? 'text-emerald-700' : 'text-red-600')} colSpan={3}>
                  {balanced ? t('متوازن') : `${t('الفرق')}: ${formatAmount(fromCents(Math.abs(debitCents - creditCents)))}`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div>
          <Button type="button" variant="outline" size="sm" onClick={() => { setLines((current) => [...current, emptyLine(nextKey)]); setNextKey((key) => key + 1) }}>
            <Plus className="ms-1 h-4 w-4" />
            {t('إضافة سطر')}
          </Button>
        </div>
        {bothSides ? <p className="text-sm text-red-600">{t('كل سطر إما مدين أو دائن، وليس الاثنين.')}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button type="button" onClick={submit} disabled={!ready || add.isPending}>
            {add.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null}
            {t('تسجيل القيد')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ViewDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: entry, isLoading } = useManualEntry(id)
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t('قيد يدوي')} <span dir="ltr" className="font-mono">{entry?.number}</span></DialogTitle>
          <DialogDescription>{entry ? `${formatDate(entry.entry_date)} — ${entry.description}` : ''}</DialogDescription>
        </DialogHeader>
        {isLoading || !entry ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
        ) : (
          <table className="w-full text-sm" data-testid="me-view-lines">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-2 text-start">{t('الحساب')}</th>
                <th className="p-2 text-start">{t('البيان')}</th>
                <th className="p-2 text-start">{t('المركبة')}</th>
                <th className="p-2 text-start">{t('مدين')}</th>
                <th className="p-2 text-start">{t('دائن')}</th>
              </tr>
            </thead>
            <tbody>
              {(entry.lines ?? []).map((line, index) => (
                <tr key={index} className="border-t border-slate-100">
                  <td className="p-2">{line.account ? `${localizedName(line.account)} · ${line.account.code}` : '—'}</td>
                  <td className="p-2">{line.description ?? '—'}</td>
                  <td className="p-2">{line.vehicle?.plate_number ?? '—'}</td>
                  <td className="p-2">{Number(line.debit) ? money(line.debit) : ''}</td>
                  <td className="p-2">{Number(line.credit) ? money(line.credit) : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CancelDialog({ entry, onClose }: { entry: ManualEntry; onClose: () => void }) {
  const cancel = useCancelManualEntry()
  const [reason, setReason] = useState('')
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء القيد اليدوي')} <span dir="ltr" className="font-mono">{entry.number}</span></DialogTitle>
          <DialogDescription>{t('سيُلغى القيد وتعود أرصدة حساباته كما كانت.')}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1">
          <Label htmlFor="me-cancel-reason">{t('سبب الإلغاء')}</Label>
          <textarea id="me-cancel-reason" className="input min-h-20 w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button
            type="button"
            variant="destructive"
            disabled={!reason.trim() || cancel.isPending}
            onClick={() => cancel.mutate({ id: entry.id, reason: reason.trim() }, { onSuccess: onClose })}
          >
            {t('تأكيد الإلغاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
