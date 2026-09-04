import { useEffect, useState } from 'react'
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
  INSPECTION_STATUS_LABELS,
  INSPECTION_STATUSES,
} from '../../utils/clearanceWorkflowLabels'
import { BAYAN_STATUS_LABELS } from '../../utils/shipmentLabels'
import type {
  CustomsPaymentStatus,
  InspectionStatus,
  ShipmentClearance,
} from '../../types/clearanceWorkflow.type'
import type { BayanStatus, Shipment } from '../../types/shipment.type'
import { BayanDisplayCard } from '../detail/BayanDisplayCard'
import { DetailField, DetailFieldGrid, DetailPanel } from '../detail/DetailLayout'
import { ShipmentStatusBadge } from '../ShipmentStatusBadge'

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
  const clearanceStatus = clearanceStatuses.find((s) => s.id === shipment.clearance_status_id)
  const vesselStatus = vesselStatuses.find((s) => s.id === shipment.vessel_status_id)

  useEffect(() => {
    if (clearance) {
      setForm({
        bayan_number: clearance.bayan_number ?? '',
        bayan_status: clearance.bayan_status ?? 'preliminary',
        bayan_date: clearance.bayan_date ?? '',
        fasah_status: clearance.fasah_status ?? '',
        customs_payment_status: clearance.customs_payment_status ?? 'pending',
        inspection_status: clearance.inspection_status ?? 'not_required',
        inspection_notes: clearance.inspection_notes ?? '',
        customs_released_at: clearance.customs_released_at?.slice(0, 16) ?? '',
        last_checked_at: clearance.last_checked_at?.slice(0, 16) ?? '',
      })
    }
  }, [clearance])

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
        <Loader2 className="w-8 h-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <DetailPanel
        title="التحديث اليومي"
        description="وحدة تشغيلية منفصلة — ليست نموذجاً داخل تفاصيل الشحنة"
        action={
          <Can permission="daily-updates.index">
            <Link to="/daily-updates" className="btn-secondary btn-sm">
              <ClipboardList className="h-4 w-4" />
              فتح التحديث اليومي
            </Link>
          </Can>
        }
      >
        <p className="text-xs text-slate-500">استخدم وحدة التحديث اليومي لمتابعة الحالة التشغيلية المنفصلة.</p>
      </DetailPanel>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BayanDisplayCard shipment={shipment} />
        <DetailPanel title="حالات التخليص والناقلة">
          <DetailFieldGrid cols={1}>
            <DetailField
              label="حالة التخليص"
              value={
                clearanceStatus ? (
                  <ShipmentStatusBadge
                    label={clearanceStatus.name_ar ?? ''}
                    color={clearanceStatus.color}
                  />
                ) : (
                  '—'
                )
              }
            />
            <DetailField
              label="حالة الناقلة"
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
            جاهزية التخليص ليست تخليصاً مكتملاً. Cleared غير مطلوب لجاهزية النقل.
          </p>
        </DetailPanel>
      </div>

      {readOnly ? (
        <DetailPanel title="سجل التخليص" className="max-w-3xl">
          {clearance ? (
            <DetailFieldGrid cols={2}>
              <DetailField label="رقم البيان" value={clearance.bayan_number || '—'} mono />
              <DetailField label="حالة فسح" value={clearance.fasah_status || '—'} />
              <DetailField
                label="دفع الجمارك"
                value={
                  clearance.customs_payment_status
                    ? CUSTOMS_PAYMENT_LABELS[clearance.customs_payment_status]
                    : '—'
                }
              />
              <DetailField
                label="حالة الفحص"
                value={
                  clearance.inspection_status
                    ? INSPECTION_STATUS_LABELS[clearance.inspection_status]
                    : '—'
                }
              />
            </DetailFieldGrid>
          ) : (
            <p className="text-sm text-slate-500">لم يُنشأ سجل التخليص بعد</p>
          )}
          <p className="mt-3 text-xs text-slate-400">
            قسم العمليات لا يعدّل رقم البيان. تحرير الإدخال في مرحلة لاحقة.
          </p>
        </DetailPanel>
      ) : (
        <div className="card p-6 space-y-4 max-w-3xl">
          <div>
            <h2 className="font-semibold text-slate-800">التخليص / البيان</h2>
            <p className="text-sm text-slate-500">
              {clearance ? 'سجل تخليص واحد لكل شحنة' : 'لم يُنشأ سجل التخليص بعد'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>رقم البيان</Label>
              <input
                className="input w-full mt-1"
                value={form.bayan_number ?? ''}
                onChange={(e) => setField('bayan_number', e.target.value)}
              />
            </div>
            <div>
              <Label>حالة البيان</Label>
              <select
                className="input w-full mt-1"
                value={form.bayan_status ?? 'preliminary'}
                onChange={(e) => setField('bayan_status', e.target.value as BayanStatus)}
              >
                {BAYAN_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {BAYAN_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>تاريخ البيان</Label>
              <input
                type="date"
                className="input w-full mt-1"
                value={form.bayan_date ?? ''}
                onChange={(e) => setField('bayan_date', e.target.value)}
              />
            </div>
            <div>
              <Label>حالة فسح (Fasah)</Label>
              <input
                className="input w-full mt-1"
                value={form.fasah_status ?? ''}
                onChange={(e) => setField('fasah_status', e.target.value)}
              />
            </div>
            <div>
              <Label>حالة دفع الجمارك</Label>
              <select
                className="input w-full mt-1"
                value={form.customs_payment_status ?? 'pending'}
                onChange={(e) =>
                  setField('customs_payment_status', e.target.value as CustomsPaymentStatus)
                }
              >
                {CUSTOMS_PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {CUSTOMS_PAYMENT_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>حالة الفحص</Label>
              <select
                className="input w-full mt-1"
                value={form.inspection_status ?? 'not_required'}
                onChange={(e) =>
                  setField('inspection_status', e.target.value as InspectionStatus)
                }
              >
                {INSPECTION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {INSPECTION_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <Label>ملاحظات الفحص</Label>
              <textarea
                className="input w-full mt-1 min-h-[80px]"
                value={form.inspection_notes ?? ''}
                onChange={(e) => setField('inspection_notes', e.target.value)}
              />
            </div>
            <div>
              <Label>تاريخ الإفراج الجمركي</Label>
              <input
                type="datetime-local"
                className="input w-full mt-1"
                value={form.customs_released_at ?? ''}
                onChange={(e) => setField('customs_released_at', e.target.value)}
              />
            </div>
            <div>
              <Label>آخر مراجعة</Label>
              <input
                type="datetime-local"
                className="input w-full mt-1"
                value={form.last_checked_at ?? ''}
                onChange={(e) => setField('last_checked_at', e.target.value)}
              />
            </div>
          </div>

          <Can permission={clearance ? 'shipment-clearances.update' : 'shipment-clearances.store'}>
            <Button
              type="button"
              className="btn-primary"
              disabled={creating || updating}
              onClick={handleSave}
            >
              {creating || updating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {clearance ? 'حفظ التعديلات' : 'إنشاء سجل التخليص'}
            </Button>
          </Can>
        </div>
      )}
    </div>
  )
}
