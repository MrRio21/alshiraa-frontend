import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardList, Loader2, Save } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useVesselStatuses } from '@/features/master-data/hooks/useVesselStatuses'
import {
  useCreateShipmentClearance,
  useShipmentClearance,
  useUpdateShipmentClearance,
} from '../../hooks/useClearanceWorkflow'
import {
  CUSTOMS_PAYMENT_LABELS,
  CUSTOMS_PAYMENT_STATUSES,
  formatClearanceStatusDisplayLabel,
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUSES,
} from '../../utils/clearanceWorkflowLabels'
import { BAYAN_STATUS_LABELS, formatShipmentNumber } from '../../utils/shipmentLabels'
import type {
  CustomsPaymentStatus,
  InspectionStatus,
  ShipmentClearance,
} from '../../types/clearanceWorkflow.type'
import type { BayanStatus, Shipment } from '../../types/shipment.type'
import { BayanDisplayCard } from '../detail/BayanDisplayCard'
import { DetailField, DetailFieldGrid, DetailPanel } from '../detail/DetailLayout'
import { ShipmentStatusBadge } from '../ShipmentStatusBadge'
import { t } from '@/i18n/t'

interface ShipmentClearanceTabProps {
  shipmentId: number
  shipment: Shipment
  readOnly?: boolean
}

const BAYAN_STATUSES: BayanStatus[] = ['preliminary', 'final']

function emptyForm(): Partial<ShipmentClearance> {
  return {
    bayan_number: '',
    bayan_status: 'preliminary',
    bayan_date: '',
    fasah_status: '',
    customs_payment_status: 'pending',
    inspection_status: 'not_required',
    inspection_notes: '',
    customs_released_at: '',
    last_checked_at: '',
  }
}

export function ShipmentClearanceTab({
  shipmentId,
  shipment,
  readOnly = false,
}: ShipmentClearanceTabProps) {
  const { data: clearance, isLoading } = useShipmentClearance(shipmentId)
  const { mutate: create, isPending: creating } = useCreateShipmentClearance(shipmentId)
  const { mutate: update, isPending: updating } = useUpdateShipmentClearance(shipmentId)
  const { data: clearanceStatusesData } = useClearanceStatuses({ per_page: 100 })
  const { data: vesselStatusesData } = useVesselStatuses({ per_page: 100 })
  const [form, setForm] = useState(emptyForm())

  const clearanceStatuses = getPaginatedItems(clearanceStatusesData)
  const vesselStatuses = getPaginatedItems(vesselStatusesData)
  const clearanceStatus = useMemo(
    () => clearanceStatuses.find((s) => s.id === shipment.clearance_status_id),
    [clearanceStatuses, shipment.clearance_status_id]
  )
  const vesselStatus = useMemo(
    () => vesselStatuses.find((s) => s.id === shipment.vessel_status_id),
    [vesselStatuses, shipment.vessel_status_id]
  )

  const clearanceStatusLabel = formatClearanceStatusDisplayLabel(
    clearanceStatus?.name_ar,
    clearanceStatus?.name_en
  )

  useEffect(() => {
    setForm(emptyForm())
  }, [shipmentId])

  useEffect(() => {
    if (clearance) {
      setForm({
        bayan_number: clearance.bayan_number ?? shipment.bayan_number ?? '',
        bayan_status: clearance.bayan_status ?? shipment.bayan_status ?? 'preliminary',
        bayan_date: clearance.bayan_date ?? shipment.bayan_date ?? '',
        fasah_status: clearance.fasah_status ?? '',
        customs_payment_status: clearance.customs_payment_status ?? 'pending',
        inspection_status: clearance.inspection_status ?? 'not_required',
        inspection_notes: clearance.inspection_notes ?? '',
        customs_released_at: clearance.customs_released_at?.slice(0, 16) ?? '',
        last_checked_at: clearance.last_checked_at?.slice(0, 16) ?? '',
      })
      return
    }
    // No clearance row yet — seed from shipment so the form matches the open transaction.
    setForm({
      ...emptyForm(),
      bayan_number: shipment.bayan_number ?? '',
      bayan_status: shipment.bayan_status ?? 'preliminary',
      bayan_date: shipment.bayan_date ?? '',
    })
  }, [clearance, shipment.bayan_date, shipment.bayan_number, shipment.bayan_status, shipmentId])

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const payload = {
    bayan_number: form.bayan_number || null,
    bayan_status: (form.bayan_status as BayanStatus) || null,
    bayan_date: form.bayan_date || null,
    fasah_status: form.fasah_status || null,
    customs_payment_status: (form.customs_payment_status as CustomsPaymentStatus) || null,
    inspection_status: (form.inspection_status as InspectionStatus) || null,
    inspection_notes: form.inspection_notes || null,
    customs_released_at: form.customs_released_at || null,
    last_checked_at: form.last_checked_at || null,
  }

  const handleSave = () => {
    if (clearance) update(payload)
    else create(payload)
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="space-y-4" key={`clearance-${shipmentId}`}>
      {/* Keep: البيان + حالة التخليص */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BayanDisplayCard shipment={shipment} clearance={clearance} />
        <DetailPanel title={t('حالات التخليص والناقلة')}>
          <DetailFieldGrid cols={1}>
            <DetailField
              label={t('حالة التخليص')}
              value={
                clearanceStatus ? (
                  <ShipmentStatusBadge
                    label={clearanceStatusLabel}
                    color={clearanceStatus.color}
                  />
                ) : (
                  '—'
                )
              }
            />
            <DetailField
              label={t('حالة الناقلة')}
              value={
                vesselStatus ? (
                  <ShipmentStatusBadge
                    label={vesselStatus.name_ar ?? ''}
                    color={vesselStatus.color}
                  />
                ) : (
                  '—'
                )
              }
            />
          </DetailFieldGrid>
          <p className="mt-3 text-xs text-slate-400">
            
            {t('«جاهزة للفسح» لا تعني اكتمال التخليص. Cleared غير مطلوب لجاهزية النقل.')}
          </p>
          <Can permission="daily-updates.index">
            <Link
              to="/daily-updates"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-navy-700 hover:underline"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              
              {t('التحديث اليومي')}
            </Link>
          </Can>
        </DetailPanel>
      </div>

      <Can permission="shipment-clearances.show">
      {readOnly ? (
        <DetailPanel
          title={t('سجل التخليص')}
          description={`${formatShipmentNumber(shipment)} — للقراءة فقط في مرحلة العمليات`}
        >
          {clearance ? (
            <DetailFieldGrid cols={2}>
              <DetailField label={t('رقم البيان')} value={clearance.bayan_number || '—'} mono />
              <DetailField label={t('حالة فسح')} value={clearance.fasah_status || '—'} />
              <DetailField
                label={t('دفع الجمارك')}
                value={
                  clearance.customs_payment_status
                    ? t(CUSTOMS_PAYMENT_LABELS[clearance.customs_payment_status])
                    : '—'
                }
              />
              <DetailField
                label={t('حالة الفحص')}
                value={
                  clearance.inspection_status
                    ? t(INSPECTION_STATUS_LABELS[clearance.inspection_status])
                    : '—'
                }
              />
            </DetailFieldGrid>
          ) : (
            <p className="text-sm text-slate-500">{t('لم يُنشأ سجل التخليص بعد')}</p>
          )}
          <p className="mt-3 text-xs text-slate-400">
            
            {t('قسم العمليات لا يعدّل رقم البيان. تحرير الإدخال في مرحلة لاحقة.')}
          </p>
        </DetailPanel>
      ) : (
        <DetailPanel
          title={t('سجل التخليص')}
          description={
            clearance
              ? `تعديل سجل الشحنة ${formatShipmentNumber(shipment)}`
              : `إنشاء سجل تخليص للشحنة ${formatShipmentNumber(shipment)}`
          }
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label>{t('رقم البيان')}</Label>
              <input
                className="input mt-1 w-full font-mono"
                dir="ltr"
                value={form.bayan_number ?? ''}
                onChange={(e) => setField('bayan_number', e.target.value)}
              />
            </div>
            <div>
              <Label>{t('حالة البيان')}</Label>
              <select
                className="input mt-1 w-full"
                value={form.bayan_status ?? 'preliminary'}
                onChange={(e) => setField('bayan_status', e.target.value as BayanStatus)}
              >
                {BAYAN_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(BAYAN_STATUS_LABELS[s])}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>{t('تاريخ البيان')}</Label>
              <input
                type="date"
                className="input mt-1 w-full"
                value={form.bayan_date ?? ''}
                onChange={(e) => setField('bayan_date', e.target.value)}
              />
            </div>
            <div>
              <Label>{t('حالة فسح (Fasah)')}</Label>
              <input
                className="input mt-1 w-full"
                value={form.fasah_status ?? ''}
                onChange={(e) => setField('fasah_status', e.target.value)}
              />
            </div>
            <div>
              <Label>{t('حالة دفع الجمارك')}</Label>
              <select
                className="input mt-1 w-full"
                value={form.customs_payment_status ?? 'pending'}
                onChange={(e) =>
                  setField('customs_payment_status', e.target.value as CustomsPaymentStatus)
                }
              >
                {CUSTOMS_PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(CUSTOMS_PAYMENT_LABELS[s])}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>{t('حالة الفحص')}</Label>
              <select
                className="input mt-1 w-full"
                value={form.inspection_status ?? 'not_required'}
                onChange={(e) =>
                  setField('inspection_status', e.target.value as InspectionStatus)
                }
              >
                {INSPECTION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(INSPECTION_STATUS_LABELS[s])}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <Label>{t('ملاحظات الفحص')}</Label>
              <textarea
                className="input mt-1 min-h-[72px] w-full"
                value={form.inspection_notes ?? ''}
                onChange={(e) => setField('inspection_notes', e.target.value)}
              />
            </div>
            <div className="min-w-0">
              <Label>{t('تاريخ الإفراج الجمركي')}</Label>
              <input
                type="datetime-local"
                className="input mt-1 w-full min-w-0 max-w-full"
                value={form.customs_released_at ?? ''}
                onChange={(e) => setField('customs_released_at', e.target.value)}
              />
            </div>
            <div className="min-w-0">
              <Label>{t('آخر مراجعة')}</Label>
              <input
                type="datetime-local"
                className="input mt-1 w-full min-w-0 max-w-full"
                value={form.last_checked_at ?? ''}
                onChange={(e) => setField('last_checked_at', e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-400">
              
              {t('الحفظ يحدّث سجل التخليص وبيانات الشحنة #')}{shipmentId}
            </p>
            <Can permission={clearance ? 'shipment-clearances.update' : 'shipment-clearances.store'}>
              <Button
                type="button"
                className="btn-primary w-full sm:w-auto"
                disabled={creating || updating}
                onClick={handleSave}
              >
                {creating || updating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {clearance ? t('حفظ التعديلات') : t('إنشاء سجل التخليص')}
              </Button>
            </Can>
          </div>
        </DetailPanel>
      )}
      </Can>
    </div>
  )
}
