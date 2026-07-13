import { Filter, RotateCcw } from 'lucide-react'
import { useClients } from '@/features/clients/hooks/useClients'
import { useClientBranches } from '@/features/client-branches/hooks/useClientBranches'
import { useClearanceStatuses } from '@/features/master-data/hooks/useClearanceStatuses'
import { useVesselStatuses } from '@/features/master-data/hooks/useVesselStatuses'
import { usePorts } from '@/features/master-data/hooks/usePorts'
import { useUsers } from '@/features/users/hooks/useUsers'
import { getPaginatedItems } from '@/lib/normalizePagination'
import type { DailyUpdateFilterState } from '../types/dailyUpdate.type'

interface DailyUpdateFiltersPanelProps {
  open: boolean
  draft: DailyUpdateFilterState
  applied: DailyUpdateFilterState
  onDraftChange: (next: DailyUpdateFilterState) => void
  onApply: () => void
  onClear: () => void
}

export function DailyUpdateFiltersPanel({
  open,
  draft,
  applied,
  onDraftChange,
  onApply,
  onClear,
}: DailyUpdateFiltersPanelProps) {
  const lookupParams = { per_page: 100 }
  const { data: clientsData } = useClients(lookupParams)
  const { data: subClientsData } = useClientBranches({
    per_page: 100,
    ...(draft.client_id ? { client_id: Number(draft.client_id) } : {}),
  } as Parameters<typeof useClientBranches>[0])
  const { data: clearanceData } = useClearanceStatuses(lookupParams)
  const { data: vesselData } = useVesselStatuses(lookupParams)
  const { data: portsData } = usePorts(lookupParams)
  const { data: usersData } = useUsers(lookupParams)

  const clients = getPaginatedItems(clientsData)
  const subClients = getPaginatedItems(subClientsData)
  const clearanceStatuses = getPaginatedItems(clearanceData)
  const vesselStatuses = getPaginatedItems(vesselData)
  const ports = getPaginatedItems(portsData)
  const users = getPaginatedItems(usersData)

  if (!open) return null

  const setField = (key: keyof DailyUpdateFilterState, value: string) => {
    const next = { ...draft, [key]: value }
    if (key === 'client_id') {
      next.sub_client_id = ''
    }
    onDraftChange(next)
  }

  const hasDraftChanges = JSON.stringify(draft) !== JSON.stringify(applied)

  return (
    <div className="card border border-slate-200 p-4">
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Filter className="h-4 w-4 text-[#1B4F9C]" />
        الفلاتر المتقدمة
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-slate-500">العميل</label>
          <select
            className="input w-full"
            value={draft.client_id}
            onChange={(e) => setField('client_id', e.target.value)}
          >
            <option value="">الكل</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_ar}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">العميل الفرعي</label>
          <select
            className="input w-full"
            value={draft.sub_client_id}
            disabled={!draft.client_id}
            onChange={(e) => setField('sub_client_id', e.target.value)}
          >
            <option value="">الكل</option>
            {subClients.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name_ar ?? sc.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">حالة التخليص</label>
          <select
            className="input w-full"
            value={draft.clearance_status_id}
            onChange={(e) => setField('clearance_status_id', e.target.value)}
          >
            <option value="">الكل</option>
            {clearanceStatuses.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_ar}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">حالة الباخرة</label>
          <select
            className="input w-full"
            value={draft.vessel_status_id}
            onChange={(e) => setField('vessel_status_id', e.target.value)}
          >
            <option value="">الكل</option>
            {vesselStatuses.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name_ar}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">ميناء الدخول</label>
          <select
            className="input w-full"
            value={draft.port_of_entry_id}
            onChange={(e) => setField('port_of_entry_id', e.target.value)}
          >
            <option value="">الكل</option>
            {ports.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name_ar}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">حالة الرسوم الجمركية</label>
          <select
            className="input w-full"
            value={draft.customs_payment_status}
            onChange={(e) => setField('customs_payment_status', e.target.value)}
          >
            <option value="">الكل</option>
            <option value="0">غير مسدد</option>
            <option value="1">مسدد جزئيًا</option>
            <option value="2">مسدد</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">حالة إذن التسليم</label>
          <select
            className="input w-full"
            value={draft.delivery_order_status}
            onChange={(e) => setField('delivery_order_status', e.target.value)}
          >
            <option value="">الكل</option>
            <option value="0">غير مربوط</option>
            <option value="1">مربوط</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">وجود رسوم أرضيات</label>
          <select
            className="input w-full"
            value={draft.has_ground_rent}
            onChange={(e) => setField('has_ground_rent', e.target.value)}
          >
            <option value="">الكل</option>
            <option value="true">يوجد</option>
            <option value="false">لا يوجد</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">تاريخ التحديث من</label>
          <input
            type="date"
            className="input w-full"
            value={draft.update_date_from}
            onChange={(e) => setField('update_date_from', e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">تاريخ التحديث إلى</label>
          <input
            type="date"
            className="input w-full"
            value={draft.update_date_to}
            onChange={(e) => setField('update_date_to', e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-slate-500">منشئ التحديث</label>
          <select
            className="input w-full"
            value={draft.created_by}
            onChange={(e) => setField('created_by', e.target.value)}
          >
            <option value="">الكل</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary btn-sm" onClick={onApply}>
          تطبيق الفلاتر
        </button>
        <button type="button" className="btn-secondary btn-sm" onClick={onClear}>
          <RotateCcw className="h-4 w-4" />
          مسح الفلاتر
        </button>
        {hasDraftChanges && (
          <span className="text-xs text-amber-600">توجد تغييرات غير مطبّقة</span>
        )}
      </div>
    </div>
  )
}
