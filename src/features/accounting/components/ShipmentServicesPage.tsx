import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Package, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Can } from '@/components/shared/Can'
import { EmptyState } from '@/components/shared/EmptyState'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  EmptyValue,
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { ShipmentProfitCard } from './reports/ShipmentProfitabilityResults'
import {
  useAccountingShipment,
  useDeleteShipmentService,
  useShipmentServiceItems,
} from '../hooks/useShipmentServices'
import {
  PRICES_VIEW,
  SERVICE_EXPENSES_INDEX,
  SHIPMENT_SERVICES_DESTROY,
  SHIPMENT_SERVICES_STORE,
  SHIPMENT_SERVICES_UPDATE,
  SHIPMENT_PROFITABILITY,
} from '../constants/permissions'
import type { ShipmentServiceItem } from '../types/shipmentService.type'
import { ShipmentLifecycleBadge } from './ShipmentLifecycleBadge'
import { ServiceExpensesDialog } from './expenses/ServiceExpensesDialog'
import { tripLabel } from './tripLabel'
import { ShipmentServiceFormDialog } from './ShipmentServiceFormDialog'
import { t } from '@/i18n/t'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

/** Services billed on one shipment: contract price copied in, raise only, optional trip. */
export function ShipmentServicesPage() {
  const shipmentId = Number(useParams().shipmentId ?? 0)
  const canSeePrices = useAuthStore((state) => state.hasPermission(PRICES_VIEW))
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ShipmentServiceItem | null>(null)
  const [expensesOf, setExpensesOf] = useState<number | null>(null)

  const { data: detail, isLoading: detailLoading } = useAccountingShipment(shipmentId)
  const { data: items = [], isLoading } = useShipmentServiceItems(shipmentId)
  const remove = useDeleteShipmentService(shipmentId)

  const shipment = detail?.shipment
  const isCancelled = shipment?.lifecycle_status === 'cancelled'
  const canWrite = !isCancelled && detail?.contract != null

  const openCreate = () => {
    setEditing(null)
    setOpen(true)
  }

  const openEdit = (item: ShipmentServiceItem) => {
    setEditing(item)
    setOpen(true)
  }

  const grandTotal = items.reduce((sum, item) => sum + Number(item.total ?? 0), 0)
  const columns = [
    { key: 'service', label: t('الخدمة') },
    { key: 'trip', label: t('الرحلة / المركبة') },
    { key: 'quantity', label: t('الكمية') },
    ...(canSeePrices
      ? [
          { key: 'contract', label: t('سعر العقد') },
          { key: 'price', label: t('السعر') },
          { key: 'total', label: t('الإجمالي') },
        ]
      : []),
    { key: 'notes', label: t('ملاحظات') },
    { key: 'actions', label: t('الإجراءات') },
  ]

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link to="/accounting/shipments" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
            <ArrowRight className="h-4 w-4" />
            {t('خدمات الشحنات')}
          </Link>
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold text-slate-800">
            {t('خدمات الشحنة')}
            <span className="font-mono">{shipment?.transaction_number ?? (detailLoading ? '…' : '')}</span>
            <ShipmentLifecycleBadge status={shipment?.lifecycle_status ?? null} />
          </h1>
          <p className="text-sm text-slate-500">
            {shipment?.client ? localizedName(shipment.client) : null}
            {detail?.contract ? ` — ${t('العقد')} ${detail.contract.contract_number}` : null}
          </p>
        </div>
        {canWrite ? (
          <Can permission={SHIPMENT_SERVICES_STORE}>
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('إضافة خدمة')}
            </button>
          </Can>
        ) : null}
      </div>

      {canSeePrices && hasPermission(SHIPMENT_PROFITABILITY) && shipmentId > 0 ? <ShipmentProfitCard shipmentId={shipmentId} /> : null}

      {isCancelled ? (
        <Notice>{t('الشحنة ملغاة، لا يمكن العمل عليها.')}</Notice>
      ) : detail && detail.contract === null ? (
        <Notice>{detail.contract_error ?? t('لا يوجد عقد ساري للعميل')}</Notice>
      ) : null}

      <RegisterTable
        columns={columns}
        footer={
          canSeePrices && items.length > 0 ? (
            <div className="flex justify-end gap-2 px-4 py-3 text-sm">
              <span className="text-slate-500">{t('إجمالي الخدمات')}</span>
              <span dir="ltr" className="font-mono font-bold text-slate-800">
                {formatMoney(grandTotal.toFixed(2))}
              </span>
            </div>
          ) : null
        }
      >
        {isLoading ? (
          <RegisterSkeleton cols={columns.length} />
        ) : items.length === 0 ? (
          <EmptyState
            title={t('لا توجد خدمات على الشحنة')}
            description={t('أضف الخدمات المنفذة على الشحنة بسعر العقد')}
            icon={Package}
            colSpan={columns.length}
            action={canWrite && hasPermission(SHIPMENT_SERVICES_STORE) ? { label: t('إضافة خدمة'), onClick: openCreate } : undefined}
          />
        ) : (
          items.map((item) => {
            const name = item.service ? localizedName(item.service) : `#${item.service_id}`
            const raised = item.price !== null && item.contract_price !== null && Number(item.price) > Number(item.contract_price)

            return (
              <RegisterRow key={item.id}>
                <RegisterCell>
                  <span className="font-medium text-slate-800">{name}</span>
                </RegisterCell>
                <RegisterCell>
                  {item.trip ? <span className="text-sm text-slate-700">{tripLabel(item.trip)}</span> : <span className="text-xs text-slate-400">{t('على الشحنة')}</span>}
                </RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="font-mono">{Number(item.quantity)}</span>
                  {item.unit_label ? <span className="ms-1 text-sm text-slate-500">{item.unit_label}</span> : null}
                </RegisterCell>
                {canSeePrices ? (
                  <>
                    <RegisterCell>
                      <span dir="ltr" className="font-mono text-slate-500">{formatMoney(item.contract_price ?? '0')}</span>
                    </RegisterCell>
                    <RegisterCell>
                      <span dir="ltr" className={cn('font-mono', raised ? 'font-semibold text-amber-700' : 'text-slate-800')}>
                        {formatMoney(item.price ?? '0')}
                      </span>
                    </RegisterCell>
                    <RegisterCell>
                      <span dir="ltr" className="font-mono font-semibold text-slate-800">{formatMoney(item.total ?? '0')}</span>
                    </RegisterCell>
                  </>
                ) : null}
                <RegisterCell>{item.notes ? <span className="text-sm text-slate-600">{item.notes}</span> : <EmptyValue />}</RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center justify-center gap-0.5">
                    {hasPermission(SERVICE_EXPENSES_INDEX) ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-teal-50 hover:text-teal-700')}
                        title={t('المصروفات')}
                        aria-label={`${t('المصروفات')} ${name}`}
                        onClick={() => setExpensesOf(item.id)}
                      >
                        <Wallet className="h-4 w-4" />
                      </button>
                    ) : null}
                  {canWrite ? (
                    <>
                      <Can permission={SHIPMENT_SERVICES_UPDATE}>
                        <button
                          type="button"
                          className={cn(ACTION_BTN, 'hover:bg-navy-50 hover:text-navy-700')}
                          title={t('تعديل')}
                          aria-label={`${t('تعديل')} ${name}`}
                          onClick={() => openEdit(item)}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      </Can>
                      <Can permission={SHIPMENT_SERVICES_DESTROY}>
                        <button
                          type="button"
                          className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                          title={t('حذف')}
                          aria-label={`${t('حذف')} ${name}`}
                          onClick={() => {
                            if (confirm(`${t('حذف الخدمة')} "${name}"؟`)) remove.mutate(item.id)
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </Can>
                    </>
                  ) : null}
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>

      <ServiceExpensesDialog
        item={expensesOf === null ? null : (items.find((row) => row.id === expensesOf) ?? null)}
        onClose={() => setExpensesOf(null)}
      />

      {open ? (
        <ShipmentServiceFormDialog key={editing?.id ?? 'new'} shipmentId={shipmentId} editing={editing} onClose={() => setOpen(false)} />
      ) : null}
    </TransportListPageLayout>
  )
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
      <AlertTriangle className="h-4 w-4 shrink-0" />
      {children}
    </div>
  )
}
