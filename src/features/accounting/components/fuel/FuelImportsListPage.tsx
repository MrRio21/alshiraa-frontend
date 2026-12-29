import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Fuel, Loader2, Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getValidationErrors } from '@/lib/axios'
import { formatBusinessDate } from '@/lib/businessTime'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportFilterField } from '@/features/transport/components/shared/TransportListFilters'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { FUEL_IMPORTS_STORE } from '../../constants/permissions'
import { useFuelImports, useUploadFuelImport } from '../../hooks/useFuelImports'
import { useExpenseParties } from '../../hooks/useServiceExpenses'
import type { FuelImportListParams, FuelImportStatus } from '../../types/fuelImport.type'
import { AccountSelect } from '../expenses/AccountSelect'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { FUEL_STATUS_OPTIONS, fuelStatusLabel, fuelStatusTone } from './fuelImportLabels'

const COLS = 7

/**
 * كشوف الوقود: each fuel card statement (PetroApp's English Excel export).
 * Uploading reads it on the queue; the statement opens for review, then is
 * confirmed into one purchase invoice and the drivers' deductions.
 */
export function FuelImportsListPage() {
  const canUpload = useAuthStore((state) => state.hasPermission(FUEL_IMPORTS_STORE))
  const [filters, setFilters] = useState<FuelImportListParams>({ page: 1 })
  const { data, isLoading } = useFuelImports(filters)
  const [uploading, setUploading] = useState(false)
  const imports = data?.data ?? []

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-800">
            <Fuel className="h-5 w-5 text-slate-500" />
            {t('كشوف الوقود')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('يُرجى رفع كشف بترو آب (النسخة الإنجليزية). تُربط كل تعبئة بالمركبة وبالسائق المسؤول عنها وقتها، ويُخصم الوقود من مستحقات السائق الذي يتقاضى رد السائق.')}
          </p>
        </div>
        {canUpload ? (
          <Button onClick={() => setUploading(true)}>
            <Upload className="ms-1 h-4 w-4" />
            {t('رفع كشف')}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-white p-2.5 lg:items-center">
        <TransportFilterField label={t('الحالة')} inlineLabel>
          <SelectField
            id="fuel-filter-status"
            size="sm"
            aria-label={t('الحالة')}
            className="w-36"
            placeholder={t('الكل')}
            options={FUEL_STATUS_OPTIONS.map((option) => ({ value: option.value, label: t(option.label) }))}
            value={filters.status ?? ''}
            onChange={(next) => setFilters({ page: 1, status: (next ?? undefined) as FuelImportStatus | undefined })}
          />
        </TransportFilterField>
      </div>

      <RegisterTable
        tableClassName={hideCols({ 2: 'lg', 3: 'xl', 5: 'lg' })}
        columns={[
          { key: 'number', label: t('الكشف') },
          { key: 'supplier', label: t('المورد') },
          { key: 'period', label: t('الفترة') },
          { key: 'fills', label: t('التعبئات') },
          { key: 'liters', label: t('اللترات') },
          { key: 'total', label: t('الإجمالي') },
          { key: 'status', label: t('الحالة') },
        ]}
        footer={!isLoading && imports.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={(page) => setFilters((current) => ({ ...current, page }))} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={COLS} />
        ) : imports.length === 0 ? (
          <EmptyState title={t('لا توجد كشوف وقود')} icon={Fuel} colSpan={COLS} />
        ) : (
          imports.map((item) => {
            const cancelled = item.status === 'cancelled' || item.status === 'failed'
            return (
              <RegisterRow key={item.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <Link to={`/accounting/fuel-imports/${item.id}`} className="font-mono font-semibold text-navy-700 hover:underline">
                    {item.number}
                  </Link>
                  <span className="mt-0.5 block max-w-[14rem] truncate text-[11px] text-slate-500" title={item.file_name}>
                    {item.file_name}
                  </span>
                </RegisterCell>
                <RegisterCell>{item.supplier?.name ?? '—'}</RegisterCell>
                <RegisterCell>
                  {item.period_from ? (
                    <span className="whitespace-nowrap text-xs tabular-nums">
                      {formatBusinessDate(item.period_from)} – {formatBusinessDate(item.period_to)}
                    </span>
                  ) : (
                    '—'
                  )}
                </RegisterCell>
                <RegisterCell>
                  <span className="tabular-nums">{item.lines_count || '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="font-mono tabular-nums">
                    {Number(item.total_liters) ? Number(item.total_liters).toLocaleString('en-US', { maximumFractionDigits: 1 }) : '—'}
                  </span>
                </RegisterCell>
                <RegisterCell>{item.total !== null && Number(item.total) ? <AmountText value={item.total} muted={cancelled} /> : '—'}</RegisterCell>
                <RegisterCell actions>
                  <DocStatusBadge tone={fuelStatusTone(item.status)} label={fuelStatusLabel(item.status)} />
                  {item.status === 'processing' ? <Loader2 className="ms-1 inline h-3.5 w-3.5 animate-spin text-slate-400" aria-hidden /> : null}
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>

      {uploading ? <UploadDialog onClose={() => setUploading(false)} /> : null}
    </TransportListPageLayout>
  )
}

function UploadDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const upload = useUploadFuelImport()
  const { data: suppliers = [], isLoading: suppliersLoading } = useExpenseParties('supplier')
  const [file, setFile] = useState<File | null>(null)
  const [supplierId, setSupplierId] = useState<number | null>(null)
  const [accountId, setAccountId] = useState<number | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = () => {
    const next: Record<string, string> = {}
    if (!file) next.file = t('اختر ملف الكشف')
    if (!supplierId) next.supplier_id = t('هذا الحقل مطلوب')
    if (!accountId) next.expense_account_id = t('هذا الحقل مطلوب')
    setErrors(next)
    if (!file || !supplierId || !accountId) return

    upload.mutate(
      { file, supplier_id: supplierId, expense_account_id: accountId },
      {
        onSuccess: (created) => navigate(`/accounting/fuel-imports/${created.id}`),
        onError: (error) => {
          const v = getValidationErrors(error)
          if (v) setErrors(Object.fromEntries(Object.entries(v).map(([key, messages]) => [key, messages[0] ?? ''])))
        },
      }
    )
  }

  const error = (key: string) => (errors[key] ? <p className="text-xs text-red-600">{errors[key]}</p> : null)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('رفع كشف وقود')}</DialogTitle>
          <DialogDescription>{t('ارفع ملف Excel بالنسخة الإنجليزية من بترو آب؛ الكشف بالعربي يُرفض كله.')}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="fuel-file">{t('ملف الكشف')}</Label>
            <input
              id="fuel-file"
              type="file"
              accept=".xlsx,.xls"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-600 file:me-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
            />
            {error('file')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fuel-supplier">{t('شركة الوقود (المورد)')}</Label>
            <SelectField
              id="fuel-supplier"
              options={suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name }))}
              value={supplierId}
              loading={suppliersLoading}
              onChange={setSupplierId}
              placeholder={t('— اختر المورد —')}
            />
            {error('supplier_id')}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fuel-account">{t('حساب مصروف الوقود')}</Label>
            <AccountSelect id="fuel-account" kinds={['expense']} value={accountId} onChange={setAccountId} placeholder={t('— حساب الصرف —')} />
            {error('expense_account_id')}
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('إلغاء')}
          </Button>
          <Button type="button" disabled={upload.isPending} onClick={submit}>
            {upload.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
            {t('رفع')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
