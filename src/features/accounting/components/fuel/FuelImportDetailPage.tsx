import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowRight, CheckCircle2, Download, Fuel, Loader2, Pencil, RefreshCw, Search, Trash2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { formatBusinessDate, formatBusinessDateTime } from '@/lib/businessTime'
import { authorizedDownloadError, downloadAuthorizedFile, saveBlobAsFile } from '@/lib/authorizedDownload'
import { Button } from '@/components/ui/button'
import { FieldInput } from '@/components/ui/field-input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { TransportDriverSelect } from '@/features/transport/components/shared/TransportDriverSelect'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { fuelImportsService } from '../../api/fuelImportsService'
import { FUEL_IMPORTS_CANCEL, FUEL_IMPORTS_CONFIRM, FUEL_IMPORTS_STORE } from '../../constants/permissions'
import {
  useCancelFuelImport,
  useConfirmFuelImport,
  useDeleteFuelImport,
  useFuelImport,
  useFuelImportLines,
  useRematchFuelImport,
  useUpdateFuelLine,
} from '../../hooks/useFuelImports'
import type { FuelImport, FuelImportLine, FuelLineFilter } from '../../types/fuelImport.type'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { fuelStatusLabel, fuelStatusTone } from './fuelImportLabels'

const LIST = '/accounting/fuel-imports'
const COLS = 7
const PER_PAGE = 50

type Action = 'confirm' | 'cancel' | 'delete'

const FILTERS: { value: FuelLineFilter | undefined; label: string; count: (s: NonNullable<FuelImport['summary']>) => number | null }[] = [
  { value: undefined, label: 'الكل', count: (s) => s.lines },
  { value: 'no_vehicle', label: 'مركبة غير معروفة', count: (s) => s.no_vehicle },
  { value: 'no_driver', label: 'بدون سائق', count: (s) => s.no_driver },
  { value: 'deduct', label: 'تُخصم من السائق', count: (s) => s.deduct },
  { value: 'company', label: 'على الشركة', count: (s) => s.lines - s.deduct },
]

const liters = (value: string | number) => (
  <span dir="ltr" className="font-mono tabular-nums">
    {Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })}
  </span>
)

/** One fuel statement: review its fills, fix the vehicle / driver of a fill, then confirm or cancel. */
export function FuelImportDetailPage() {
  const params = useParams()
  const id = Number(params.importId)
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const { data: statement, isLoading } = useFuelImport(id)
  const [filter, setFilter] = useState<FuelLineFilter | undefined>(undefined)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<FuelImportLine | null>(null)
  const [action, setAction] = useState<Action | null>(null)
  const [downloading, setDownloading] = useState(false)
  const rematch = useRematchFuelImport()
  const confirm = useConfirmFuelImport()
  const cancel = useCancelFuelImport()
  const remove = useDeleteFuelImport()

  const hasLines = statement !== undefined && statement.status !== 'processing' && statement.status !== 'failed'
  const { data: linesPage, isLoading: linesLoading } = useFuelImportLines(
    id,
    { page, per_page: PER_PAGE, filter, search: search.trim() || undefined },
    hasLines
  )

  if (isLoading || !statement) {
    return (
      <TransportListPageLayout>
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      </TransportListPageLayout>
    )
  }

  const draft = statement.status === 'draft'
  const confirmed = statement.status === 'confirmed'
  const deletable = draft || statement.status === 'failed'
  const summary = statement.summary
  const lines = linesPage?.data ?? []
  const busy = rematch.isPending || confirm.isPending || cancel.isPending || remove.isPending

  const download = async () => {
    setDownloading(true)
    try {
      saveBlobAsFile(await downloadAuthorizedFile(fuelImportsService.filePath(id)), statement.file_name)
    } catch (error) {
      toast.error(authorizedDownloadError(error, t('تعذر تحميل الملف')))
    } finally {
      setDownloading(false)
    }
  }

  const runAction = () => {
    if (action === 'confirm') confirm.mutate(id, { onSettled: () => setAction(null) })
    if (action === 'cancel') cancel.mutate(id, { onSettled: () => setAction(null) })
    if (action === 'delete') remove.mutate(id, { onSuccess: () => navigate(LIST), onSettled: () => setAction(null) })
  }

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Link to={LIST} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {t('كشوف الوقود')}
        </Link>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={download} disabled={downloading}>
            {downloading ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <Download className="ms-1 h-4 w-4" />}
            {t('الملف الأصلي')}
          </Button>
          {draft && hasPermission(FUEL_IMPORTS_STORE) ? (
            <Button variant="outline" size="sm" onClick={() => rematch.mutate(id)} disabled={busy} title={t('إعادة البحث عن المركبة والسائق للتعبئات التي لم تُعدَّل يدويًا')}>
              {rematch.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <RefreshCw className="ms-1 h-4 w-4" />}
              {t('إعادة المطابقة')}
            </Button>
          ) : null}
          {deletable && hasPermission(FUEL_IMPORTS_STORE) ? (
            <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setAction('delete')} disabled={busy}>
              <Trash2 className="ms-1 h-4 w-4" />
              {t('حذف')}
            </Button>
          ) : null}
          {confirmed && hasPermission(FUEL_IMPORTS_CANCEL) ? (
            <Button variant="outline" size="sm" className="text-red-600 hover:bg-red-50" onClick={() => setAction('cancel')} disabled={busy}>
              <XCircle className="ms-1 h-4 w-4" />
              {t('إلغاء الكشف')}
            </Button>
          ) : null}
          {draft && hasPermission(FUEL_IMPORTS_CONFIRM) ? (
            <Button size="sm" onClick={() => setAction('confirm')} disabled={busy || (summary?.no_vehicle ?? 0) > 0} title={(summary?.no_vehicle ?? 0) > 0 ? t('حدد المركبة لكل التعبئات قبل الاعتماد') : undefined}>
              <CheckCircle2 className="ms-1 h-4 w-4" />
              {t('اعتماد الكشف')}
            </Button>
          ) : null}
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-l from-slate-50 to-white p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <Fuel className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 space-y-1">
              <h1 className="flex flex-wrap items-center gap-2">
                <span className={cn('font-mono text-xl font-bold', statement.status === 'cancelled' ? 'text-slate-400 line-through' : 'text-slate-900')}>{statement.number}</span>
                <DocStatusBadge tone={fuelStatusTone(statement.status)} label={fuelStatusLabel(statement.status)} />
              </h1>
              <p className="truncate text-sm text-slate-600" title={statement.file_name}>
                {statement.supplier?.name ?? '—'}
                <span className="mx-1.5 text-slate-300">·</span>
                <span className="text-xs text-slate-500">{statement.file_name}</span>
              </p>
            </div>
          </div>
          {statement.total !== null && Number(statement.total) ? (
            <div className="text-end">
              <p className="text-xs text-slate-500">{t('إجمالي الكشف شامل الضريبة')}</p>
              <AmountText value={statement.total} size="lg" muted={statement.status === 'cancelled'} />
            </div>
          ) : null}
        </div>

        {statement.status === 'processing' ? (
          <p className="flex items-center gap-2 p-4 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('جارٍ قراءة الكشف، وستُحدَّث الصفحة تلقائيًا...')}
          </p>
        ) : null}

        {statement.status === 'failed' ? (
          <div className="m-4 flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="whitespace-pre-line">{statement.error ?? t('تعذرت قراءة الكشف')}</p>
          </div>
        ) : null}

        {hasLines ? (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 p-4 sm:grid-cols-3 lg:grid-cols-6">
            <Info label={t('الفترة')}>
              <span className="tabular-nums">
                {statement.period_from ? `${formatBusinessDate(statement.period_from)} – ${formatBusinessDate(statement.period_to)}` : '—'}
              </span>
            </Info>
            <Info label={t('التعبئات')}>
              <span className="tabular-nums">{statement.lines_count}</span>
            </Info>
            <Info label={t('اللترات')}>{liters(statement.total_liters)}</Info>
            <Info label={t('حساب المصروف')}>
              {statement.expense_account ? `${statement.expense_account.code} ${statement.expense_account.name}` : '—'}
            </Info>
            <Info label={t('تُخصم من السائقين')}>
              {summary?.deduction_total !== null && summary?.deduction_total !== undefined ? <AmountText value={summary.deduction_total} size="sm" /> : '—'}
              {summary ? <span className="ms-1 text-xs text-slate-500">({summary.deduct})</span> : null}
            </Info>
            <Info label={t('على الشركة')}>
              {summary?.company_total !== null && summary?.company_total !== undefined ? <AmountText value={summary.company_total} size="sm" /> : '—'}
            </Info>
            {statement.purchase_invoice ? (
              <Info label={t('فاتورة المشتريات')}>
                <Link to={`/accounting/purchase-invoices/${statement.purchase_invoice.id}`} className="font-mono text-navy-700 hover:underline">
                  {statement.purchase_invoice.number}
                </Link>
              </Info>
            ) : null}
            {statement.deduction_entry ? (
              <Info label={t('قيد الخصم')}>
                <span className="font-mono">{statement.deduction_entry.number}</span>
              </Info>
            ) : null}
            {statement.confirmed_at ? (
              <Info label={t('اعتمده')}>
                {statement.confirmed_by ?? '—'} <span className="text-xs tabular-nums text-slate-500">{formatBusinessDateTime(statement.confirmed_at)}</span>
              </Info>
            ) : null}
            {statement.cancelled_at ? (
              <Info label={t('ألغاه')}>
                {statement.cancelled_by ?? '—'} <span className="text-xs tabular-nums text-slate-500">{formatBusinessDateTime(statement.cancelled_at)}</span>
              </Info>
            ) : null}
          </dl>
        ) : null}
      </section>

      {hasLines ? (
        <>
          {draft && summary && summary.no_vehicle > 0 ? (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {t('توجد {{count}} تعبئة بلوحات غير مسجلة لدينا؛ يُرجى تحديد المركبة لكل منها قبل الاعتماد.', { count: summary.no_vehicle })}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('تصفية التعبئات')}>
              {FILTERS.map((option) => {
                const active = filter === option.value
                return (
                  <button
                    key={option.value ?? 'all'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFilter(option.value)
                      setPage(1)
                    }}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      active ? 'border-navy-700 bg-navy-700 text-white' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    {t(option.label)}
                    {summary ? <span className={cn('ms-1 tabular-nums', active ? 'text-white/80' : 'text-slate-400')}>{option.count(summary)}</span> : null}
                  </button>
                )
              })}
            </div>
            <div className="relative ms-auto w-full sm:w-64">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <FieldInput
                size="sm"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
                placeholder={t('رقم الفاتورة أو اللوحة...')}
                aria-label={t('بحث في التعبئات')}
                className="ps-8"
              />
            </div>
          </div>

          <RegisterTable
            tableClassName={hideCols({ 1: 'lg', 5: 'xl' })}
            columns={[
              { key: 'invoice', label: t('فاتورة بترو آب') },
              { key: 'vehicle', label: t('المركبة') },
              { key: 'driver', label: t('السائق') },
              { key: 'time', label: t('وقت التعبئة') },
              { key: 'liters', label: t('اللترات') },
              { key: 'total', label: t('المبلغ') },
              { key: 'actions', label: '' },
            ]}
            footer={!linesLoading && lines.length > 0 ? <TransportTablePaginationFooter meta={linesPage?.meta} onPageChange={setPage} /> : null}
          >
            {linesLoading && !linesPage ? (
              <RegisterSkeleton cols={COLS} />
            ) : lines.length === 0 ? (
              <EmptyState title={t('لا توجد تعبئات')} icon={Fuel} colSpan={COLS} />
            ) : (
              lines.map((line) => (
                <LineRow key={line.id} line={line} editable={draft && hasPermission(FUEL_IMPORTS_STORE)} onEdit={() => setEditing(line)} />
              ))
            )}
          </RegisterTable>
        </>
      ) : null}

      {editing ? <LineDialog statementId={id} line={editing} onClose={() => setEditing(null)} /> : null}

      {action ? (
        <ActionDialog action={action} statement={statement} pending={busy} onCancel={() => setAction(null)} onConfirm={runAction} />
      ) : null}
    </TransportListPageLayout>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{children}</dd>
    </div>
  )
}

function LineRow({ line, editable, onEdit }: { line: FuelImportLine; editable: boolean; onEdit: () => void }) {
  return (
    <RegisterRow>
      <RegisterCell>
        <span dir="ltr" className="font-mono text-xs">{line.invoice_number}</span>
        {line.station ? <span className="mt-0.5 block max-w-[12rem] truncate text-[11px] text-slate-500" title={[line.station, line.station_branch].filter(Boolean).join(' – ')}>{line.station}</span> : null}
      </RegisterCell>
      <RegisterCell>
        {line.vehicle ? (
          <span dir="ltr" className="font-mono text-xs font-semibold text-slate-800">{line.vehicle.plate}</span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-amber-700">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span dir="ltr" className="font-mono">{line.plate}</span>
          </span>
        )}
        {line.fuel_type ? <span className="mt-0.5 block text-[11px] text-slate-500">{line.fuel_type}</span> : null}
      </RegisterCell>
      <RegisterCell>
        {line.driver ? <span className="text-sm">{line.driver.name}</span> : <span className="text-xs text-slate-400">{t('بدون سائق')}</span>}
        <span className="mt-0.5 flex flex-wrap gap-1">
          <DocStatusBadge tone={line.deduct ? 'done' : 'pending'} label={line.deduct ? t('تُخصم من السائق') : t('على الشركة')} />
          {line.manual ? <DocStatusBadge tone="active" label={t('يدوي')} /> : null}
        </span>
      </RegisterCell>
      <RegisterCell>
        <span className="whitespace-nowrap text-xs tabular-nums">{formatBusinessDateTime(line.fueled_at)}</span>
      </RegisterCell>
      <RegisterCell>{liters(line.liters)}</RegisterCell>
      <RegisterCell>{line.total !== null ? <AmountText value={line.total} size="sm" /> : '—'}</RegisterCell>
      <RegisterCell actions>
        {editable ? (
          <button type="button" onClick={onEdit} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-700" aria-label={t('تعديل التعبئة')} title={t('تعديل التعبئة')}>
            <Pencil className="h-4 w-4" />
          </button>
        ) : null}
      </RegisterCell>
    </RegisterRow>
  )
}

/** Fix a fill's vehicle or driver. A new vehicle looks its driver up again unless one is picked. */
function LineDialog({ statementId, line, onClose }: { statementId: number; line: FuelImportLine; onClose: () => void }) {
  const update = useUpdateFuelLine(statementId)
  const [vehicleId, setVehicleId] = useState<number | null>(line.vehicle_id)
  const [driverId, setDriverId] = useState<number | null>(line.driver_id)
  const [driverTouched, setDriverTouched] = useState(false)

  const save = () => {
    const data: { vehicle_id?: number | null; driver_id?: number | null } = {}
    if (vehicleId !== line.vehicle_id) data.vehicle_id = vehicleId
    if (driverTouched) data.driver_id = driverId
    if (Object.keys(data).length === 0) return onClose()
    update.mutate({ lineId: line.id, data }, { onSuccess: onClose })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('تعديل التعبئة')}</DialogTitle>
          <DialogDescription>
            <span dir="ltr" className="font-mono">{line.invoice_number}</span> · <span dir="ltr" className="font-mono">{line.plate}</span> · {formatBusinessDateTime(line.fueled_at)}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="space-y-1.5">
            <Label>{t('المركبة')}</Label>
            <TransportVehicleSelect value={vehicleId} onChange={(next) => setVehicleId(next ?? null)} activeOnly={false} />
          </div>
          <div className="space-y-1.5">
            <Label>{t('السائق')}</Label>
            <TransportDriverSelect
              value={driverId}
              onChange={(next) => {
                setDriverId(next ?? null)
                setDriverTouched(true)
              }}
              activeOnly={false}
            />
            <p className="text-xs text-slate-500">
              {t('عند تغيير المركبة دون تحديد سائق، يُختار السائق المسؤول عنها وقت التعبئة. يُحسب الخصم تلقائيًا، ويُطبَّق فقط على السائق الذي يتقاضى رد السائق.')}
            </p>
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={save} disabled={update.isPending}>
            {update.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('حفظ')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ActionDialog({
  action,
  statement,
  pending,
  onCancel,
  onConfirm,
}: {
  action: Action
  statement: FuelImport
  pending: boolean
  onCancel: () => void
  onConfirm: () => void
}) {
  const text: Record<Action, { title: string; body: string; button: string }> = {
    confirm: {
      title: t('اعتماد الكشف'),
      body: t('ستُنشأ فاتورة مشتريات آجلة واحدة على المورد بجميع التعبئات، وقيد يخصم تعبئات سائقي رد السائق من مستحقاتهم. لا يمكن التعديل بعد الاعتماد، ويمكن الإلغاء.'),
      button: t('اعتماد'),
    },
    cancel: {
      title: t('إلغاء الكشف'),
      body: t('ستُلغى فاتورة المشتريات وقيد الخصم، وتُتاح أرقام الفواتير لرفع الكشف مرة أخرى.'),
      button: t('إلغاء الكشف'),
    },
    delete: {
      title: t('حذف الكشف'),
      body: t('الكشف وملفه هيتمسحوا نهائياً.'),
      button: t('حذف'),
    },
  }
  const current = text[action]

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {current.title} <span className="font-mono">{statement.number}</span>
          </DialogTitle>
          <DialogDescription>{current.body}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            {t('رجوع')}
          </Button>
          <Button type="button" variant={action === 'confirm' ? 'default' : 'destructive'} disabled={pending} onClick={onConfirm}>
            {pending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {current.button}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
