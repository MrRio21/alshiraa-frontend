import { useEffect, useMemo, useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { TableSkeleton } from '@/components/shared/TableSkeleton'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ExtraServiceTypeSelect } from '@/features/extra-service-types/components/ExtraServiceTypeSelect'
import { useExtraServiceTypes } from '@/features/extra-service-types/hooks/useExtraServiceTypes'
import { EXTRA_SERVICE_PERMISSIONS, todayIsoDate } from '../constants/finance.constants'
import { extraServiceDisplayName } from '../utils/extraServiceDisplay'
import { resolveShipmentIdByTransactionNumber } from '../utils/resolveShipmentByTransaction'
import { useCashBankAccounts } from '../hooks/useAccountsChart'
import {
  useCreateShipmentExtraService,
  useDeleteShipmentExtraService,
  useExpenseShipmentExtraService,
  useShipmentExtraServices,
  useUpdateShipmentExtraService,
} from '../hooks/useShipmentExtraServices'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { toast } from 'sonner'
import { localizedName } from '@/i18n/locale'
import type { FinanceAccount } from '../types/financeAccount.type'
import type { ShipmentExtraService } from '../types/shipmentExtraService.type'
import { t } from '@/i18n/t'

interface Props {
  services: ShipmentExtraService[]
  loading?: boolean
  showShipment?: boolean
  lockedShipmentId?: number | null
}

export function ShipmentExtraServicesTable({
  services,
  loading = false,
  showShipment = false,
  lockedShipmentId = null,
}: Props) {
  const [formTarget, setFormTarget] = useState<ShipmentExtraService | 'new' | null>(null)
  const [expenseTarget, setExpenseTarget] = useState<ShipmentExtraService | null>(null)
  const { mutate: remove, isPending: deleting, variables: deleteId } = useDeleteShipmentExtraService()

  const cols = showShipment ? 8 : 7

  return (
    <>
      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="table-header">
                {showShipment ? <th className="table-cell">{t('الشحنة')}</th> : null}
                <th className="table-cell">{t('الخدمة')}</th>
                <th className="table-cell">{t('السعر')}</th>
                <th className="table-cell">{t('الفاتورة')}</th>
                <th className="table-cell">{t('المصروف')}</th>
                <th className="table-cell">{t('بواسطة')}</th>
                <th className="table-cell">{t('إجراءات')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeleton rows={6} cols={cols} />
              ) : services.length === 0 ? (
                <EmptyState title={t('لا توجد خدمات إضافية')} colSpan={cols} />
              ) : (
                services.map((service) => (
                  <tr key={service.id} className="table-row">
                    {showShipment ? (
                      <td className="table-cell font-mono" dir="ltr">
                        {service.shipment?.transaction_number ?? service.shipment_id}
                      </td>
                    ) : null}
                    <td className="table-cell">
                      <div className="font-medium text-slate-800">{extraServiceDisplayName(service)}</div>
                      {service.extra_service_type?.code ? (
                        <div className="font-mono text-xs text-slate-400" dir="ltr">
                          {service.extra_service_type.code}
                        </div>
                      ) : null}
                      {service.notes ? (
                        <div className="text-xs text-slate-500">{service.notes}</div>
                      ) : null}
                    </td>
                    <td className="table-cell">
                      {formatInvoiceMoney(service.price, service.currency_code)}
                    </td>
                    <td className="table-cell">
                      {service.is_invoiced ? (
                        <StatusBadge variant="success" label={t('مفوترة')} />
                      ) : (
                        <span className="text-xs text-slate-400">{t('غير مفوترة')}</span>
                      )}
                    </td>
                    <td className="table-cell">
                      {service.is_expensed ? (
                        <div className="space-y-1">
                          <StatusBadge
                            variant="info"
                            label={
                              (service.expense_count ?? service.expenses?.length ?? 0) > 1
                                ? `${service.expense_count ?? service.expenses?.length} ${t('مصروفات')}`
                                : t('مُصروفة')
                            }
                          />
                          <div className="text-xs text-slate-500">
                            {formatInvoiceMoney(
                              service.expense_total ?? service.expense_amount,
                              service.currency_code
                            )}
                            {service.expense_date ? ` · ${formatInvoiceDate(service.expense_date)}` : ''}
                          </div>
                          {(service.expenses?.length ?? 0) > 1 ? (
                            <ul className="space-y-0.5 text-[11px] text-slate-500">
                              {service.expenses!.map((line) => (
                                <li key={line.id} dir="ltr">
                                  {formatInvoiceMoney(line.amount, service.currency_code)}
                                  {line.expense_date ? ` · ${formatInvoiceDate(line.expense_date)}` : ''}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">{t('بدون مصروف')}</span>
                      )}
                    </td>
                    <td className="table-cell text-sm">
                      {service.created_by?.name ?? '—'}
                    </td>
                    <td className="table-cell">
                      <div className="flex flex-wrap gap-1.5">
                        <Can permission={EXTRA_SERVICE_PERMISSIONS.update}>
                          {!service.is_invoiced ? (
                            <Button
                              type="button"
                              variant="outline"
                              className="btn-sm"
                              onClick={() => setFormTarget(service)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              {t('تعديل')}
                            </Button>
                          ) : null}
                        </Can>
                        <Can permission={EXTRA_SERVICE_PERMISSIONS.expense}>
                          <Button
                            type="button"
                            className="btn-primary btn-sm"
                            onClick={() => setExpenseTarget(service)}
                          >
                            {service.is_expensed ? t('مصروف إضافي') : t('تسجيل مصروف')}
                          </Button>
                        </Can>
                        <Can permission={EXTRA_SERVICE_PERMISSIONS.destroy}>
                          {!service.is_invoiced && !service.is_expensed ? (
                            <Button
                              type="button"
                              variant="ghost"
                              className="btn-sm text-red-600 hover:bg-red-50"
                              disabled={deleting && deleteId === service.id}
                              onClick={() => {
                                if (window.confirm(t('حذف هذه الخدمة الإضافية؟'))) {
                                  remove(service.id)
                                }
                              }}
                            >
                              {deleting && deleteId === service.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </Button>
                          ) : null}
                        </Can>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ExtraServiceFormDialog
        open={formTarget != null}
        service={formTarget === 'new' ? null : formTarget}
        lockedShipmentId={lockedShipmentId}
        onOpenChange={(open) => {
          if (!open) setFormTarget(null)
        }}
      />
      <ExpenseExtraServiceDialog
        service={expenseTarget}
        open={expenseTarget != null}
        onOpenChange={(open) => {
          if (!open) setExpenseTarget(null)
        }}
      />
    </>
  )
}

export function ExtraServiceFormDialog({
  open,
  service,
  lockedShipmentId,
  shipmentId: shipmentIdProp,
  onOpenChange,
}: {
  open: boolean
  service?: ShipmentExtraService | null
  lockedShipmentId?: number | null
  shipmentId?: number | null
  onOpenChange: (open: boolean) => void
}) {
  const defaultShipmentId = lockedShipmentId ?? shipmentIdProp ?? service?.shipment_id ?? null
  const [transactionNumber, setTransactionNumber] = useState(
    service?.shipment?.transaction_number ?? ''
  )
  const [typeId, setTypeId] = useState<number | null>(service?.extra_service_type_id ?? null)
  const [price, setPrice] = useState('')
  const [notes, setNotes] = useState('')
  const [resolving, setResolving] = useState(false)
  const { data: typesData } = useExtraServiceTypes({ per_page: 100, status: 'active' }, open)
  const types = getPaginatedItems(typesData)
  const { mutate: create, isPending: creating } = useCreateShipmentExtraService()
  const { mutate: update, isPending: updating } = useUpdateShipmentExtraService()
  const isPending = creating || updating || resolving
  const editing = service != null
  const selectedType =
    types.find((item) => item.id === typeId) ?? service?.extra_service_type ?? null
  const snapshotName = selectedType
    ? selectedType.name_ar?.trim() || localizedName(selectedType)
    : service?.name ?? ''

  useEffect(() => {
    if (!open) return
    setTransactionNumber(service?.shipment?.transaction_number ?? '')
    setTypeId(service?.extra_service_type_id ?? null)
    setPrice(service?.price != null ? String(service.price) : '')
    setNotes(service?.notes ?? '')
  }, [open, service])

  const canSubmit =
    !isPending &&
    typeId != null &&
    typeId > 0 &&
    snapshotName !== '' &&
    Number(price) > 0 &&
    (editing || defaultShipmentId != null || transactionNumber.trim() !== '')

  const confirm = async () => {
    const numeric = Number(price)
    if (!canSubmit || !Number.isFinite(numeric) || typeId == null) return
    if (editing && service) {
      update(
        {
          id: service.id,
          extra_service_type_id: typeId,
          name: snapshotName,
          price: numeric,
          notes: notes.trim() || null,
        },
        { onSuccess: () => onOpenChange(false) }
      )
      return
    }
    let shipmentId = defaultShipmentId
    const txn = transactionNumber.trim()
    if (shipmentId == null) {
      setResolving(true)
      try {
        shipmentId = await resolveShipmentIdByTransactionNumber(txn)
      } finally {
        setResolving(false)
      }
      if (shipmentId == null) {
        toast.error(t('لم يُعثر على شحنة بهذا رقم المعاملة'))
        return
      }
    }
    create(
      {
        shipment_id: shipmentId,
        extra_service_type_id: typeId,
        transaction_number: txn || undefined,
        name: snapshotName,
        price: numeric,
        notes: notes.trim() || null,
      },
      { onSuccess: () => onOpenChange(false) }
    )
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? t('تعديل الخدمة الإضافية') : t('إضافة خدمة إضافية')}</DialogTitle>
          <DialogDescription>
            {t('اختر الخدمة من البيانات الأساسية وأدخل رقم المعاملة والسعر. تُفوتر للعميل ويمكن تسجيل مصروف الشركة.')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {!editing && defaultShipmentId == null ? (
            <div>
              <Label htmlFor="extra-service-txn">{t('رقم المعاملة')}</Label>
              <input
                id="extra-service-txn"
                className="input mt-1 w-full"
                dir="ltr"
                value={transactionNumber}
                onChange={(e) => setTransactionNumber(e.target.value)}
                data-testid="extra-service-txn"
              />
            </div>
          ) : null}
          <div>
            <Label>{t('اسم الخدمة')}</Label>
            <div className="mt-1">
              {open ? (
                <ExtraServiceTypeSelect value={typeId} onChange={setTypeId} allowEmpty enabled={open} />
              ) : null}
            </div>
          </div>
          <div>
            <Label htmlFor="extra-service-price">{t('السعر')}</Label>
            <input
              id="extra-service-price"
              className="input mt-1 w-full"
              dir="ltr"
              inputMode="decimal"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              data-testid="extra-service-price"
            />
          </div>
          <div>
            <Label htmlFor="extra-service-notes">{t('ملاحظات')}</Label>
            <textarea
              id="extra-service-notes"
              className="input mt-1 min-h-[64px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={() => void confirm()}
            data-testid="save-extra-service"
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('حفظ')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function postingChildren(header: FinanceAccount | null): FinanceAccount[] {
  return (header?.children ?? []).filter((child) => !child.is_header && child.is_active !== false)
}

function ExpenseExtraServiceDialog({
  service,
  open,
  onOpenChange,
}: {
  service: ShipmentExtraService | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { data: headers = [], isLoading: accountsLoading } = useCashBankAccounts(open)
  const [amount, setAmount] = useState('')
  const [headerId, setHeaderId] = useState<number | ''>('')
  const [accountId, setAccountId] = useState<number | ''>('')
  const [expenseDate, setExpenseDate] = useState(todayIsoDate)
  const [notes, setNotes] = useState('')
  const { mutate, isPending } = useExpenseShipmentExtraService()

  useEffect(() => {
    if (!open || !service) return
    setAmount('')
    setHeaderId('')
    setAccountId('')
    setExpenseDate(todayIsoDate())
    setNotes('')
  }, [open, service])

  const selectedHeader = useMemo(
    () => headers.find((header) => header.id === headerId) ?? null,
    [headers, headerId]
  )
  const children = useMemo(() => postingChildren(selectedHeader), [selectedHeader])

  useEffect(() => {
    if (accountId === '') return
    if (!children.some((child) => child.id === accountId)) setAccountId('')
  }, [accountId, children])

  const parsed = Number(amount)
  const canSubmit =
    !isPending &&
    service != null &&
    Number.isFinite(parsed) &&
    parsed > 0 &&
    typeof accountId === 'number' &&
    accountId > 0

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {service?.is_expensed ? t('مصروف إضافي للخدمة') : t('تسجيل مصروف الخدمة')}
          </DialogTitle>
          <DialogDescription>
            {t('مدين 5500 مصروف خدمات إضافية. يمكن تسجيل أكثر من مصروف لنفس الخدمة.')}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-700">
            {service?.name} · {t('سعر العميل:')}{' '}
            {formatInvoiceMoney(service?.price, service?.currency_code)}
            {service?.is_expensed ? (
              <>
                <br />
                {t('إجمالي المصروفات:')}{' '}
                {formatInvoiceMoney(
                  service.expense_total ?? service.expense_amount,
                  service.currency_code
                )}
              </>
            ) : null}
          </p>
          <div>
            <Label htmlFor="extra-expense-amount">{t('المبلغ')}</Label>
            <input
              id="extra-expense-amount"
              className="input mt-1 w-full"
              dir="ltr"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              data-testid="extra-expense-amount"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="extra-pay-header">{t('الصندوق أو البنك')}</Label>
              <select
                id="extra-pay-header"
                className="input mt-1 w-full"
                value={headerId === '' ? '' : String(headerId)}
                disabled={accountsLoading}
                onChange={(e) => {
                  setHeaderId(e.target.value ? Number(e.target.value) : '')
                  setAccountId('')
                }}
              >
                <option value="">{t('اختر الصندوق أو البنك')}</option>
                {headers.map((header) => (
                  <option key={header.id} value={header.id}>
                    {header.code} — {header.name_ar || header.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="extra-pay-account">{t('الحساب الفرعي (ترحيل)')}</Label>
              <select
                id="extra-pay-account"
                className="input mt-1 w-full"
                value={accountId === '' ? '' : String(accountId)}
                disabled={!selectedHeader}
                onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">{t('اختر حساب الترحيل')}</option>
                {children.map((child) => (
                  <option key={child.id} value={child.id}>
                    {child.code} — {child.name_ar || child.code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <Label htmlFor="extra-expense-date">{t('التاريخ')}</Label>
            <input
              id="extra-expense-date"
              type="date"
              className="input mt-1 w-full"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="extra-expense-notes">{t('ملاحظات')}</Label>
            <textarea
              id="extra-expense-notes"
              className="input mt-1 min-h-[64px] w-full"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            data-testid="confirm-extra-expense"
            onClick={() => {
              if (!service || typeof accountId !== 'number') return
              mutate(
                {
                  id: service.id,
                  amount: parsed,
                  account_id: accountId,
                  expense_date: expenseDate || undefined,
                  notes: notes.trim() || null,
                },
                { onSuccess: () => onOpenChange(false) }
              )
            }}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : t('ترحيل')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function AddExtraServiceButton({
  shipmentId,
  className,
}: {
  shipmentId?: number | null
  className?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <Can permission={EXTRA_SERVICE_PERMISSIONS.store}>
      <Button type="button" className={className ?? 'btn-primary'} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        {t('إضافة خدمة')}
      </Button>
      <ExtraServiceFormDialog
        open={open}
        lockedShipmentId={shipmentId ?? null}
        onOpenChange={setOpen}
      />
    </Can>
  )
}

export function ShipmentExtraServicesSection({ shipmentId }: { shipmentId: number }) {
  const { data, isLoading } = useShipmentExtraServices(
    { shipment_id: shipmentId, per_page: 50, page: 1 },
    true
  )
  const services = getPaginatedItems(data)

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-800">{t('خدمات إضافية')}</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('تُدرج في فاتورة الشحنة المجمّعة ويمكن تسجيل مصروف الشركة عليها.')}
          </p>
        </div>
        <AddExtraServiceButton shipmentId={shipmentId} className="btn-primary btn-sm" />
      </div>
      <ShipmentExtraServicesTable
        services={services}
        loading={isLoading}
        lockedShipmentId={shipmentId}
      />
    </div>
  )
}
