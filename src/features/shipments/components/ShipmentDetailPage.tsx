import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useShipment } from '../hooks/useShipments'
import { ShipmentContainersTab } from './ShipmentContainersTab'
import { ShipmentClearanceTab } from './workflow/ShipmentClearanceTab'
import { ShipmentRequirementsTab } from './workflow/ShipmentRequirementsTab'
import { ShipmentDocumentsTab } from './workflow/ShipmentDocumentsTab'
import { ShipmentDeliveryTab } from './workflow/ShipmentDeliveryTab'
import { ShipmentChargesTab } from './workflow/ShipmentChargesTab'
import { TransportReadinessCard } from './workflow/TransportReadinessCard'
import { ShipmentClosureChecksSection } from './workflow/ShipmentClosureChecksSection'
import { ShipmentDetailHeader } from './detail/ShipmentDetailHeader'
import { ShipmentHistoryTab } from './detail/ShipmentHistoryTab'
import { ShipmentMasterDataTab } from './detail/ShipmentMasterDataTab'
import { ShipmentOverviewTab } from './detail/ShipmentOverviewTab'
import { EntryStageWorkspace } from './detail/EntryStageWorkspace'
import { useAuthStore } from '@/store/authStore'
import { canViewTransportReadiness } from '../utils/shipmentDepartmentSession'
import {
  isCoreFieldsLocked,
  isCurrentShipmentAssignee,
  isOperationStage,
  isSeaContainer,
  usesContainers,
} from '../utils/shipmentWorkflow'
import { isHttpStatus, userFacingError, entityName } from '../utils/shipmentDetailPresentation'
import { formatShipmentNumber } from '../utils/shipmentLabels'
import type { ShipmentStage } from '../types/shipment.type'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'master', label: 'بيانات الشحنة' },
  { id: 'entry', label: 'قسم الإدخال' },
  { id: 'containers-docs', label: 'الحاويات والمستندات' },
  { id: 'clearance', label: 'التخليص والبيان' },
  { id: 'delivery', label: 'التسليم' },
  { id: 'charges', label: 'الرسوم والمدفوعات' },
  { id: 'transport', label: 'جاهزية النقل' },
  { id: 'history', label: 'السجل' },
] as const

type TabId = (typeof TABS)[number]['id']

export function ShipmentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const user = useAuthStore((state) => state.user)
  const shipmentId = id ? parseInt(id, 10) : 0
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [didInitEntryTab, setDidInitEntryTab] = useState(false)
  const { data: shipment, isLoading, error } = useShipment(shipmentId)

  const isEntry = shipment?.current_stage === 'entry'
  const isOperation = shipment?.current_stage === 'operation'
  const showTransportTab =
    canViewTransportReadiness(user, hasPermission) && !isEntry && !isOperation
  const canViewFinancials = hasAnyPermission([
    'shipment-charges.index',
    'shipment-charges.show',
    'shipment-charges.store',
    'shipment-charges.update',
    'shipment-charges.destroy',
    'payment-requests.index',
    'payment-requests.show',
    'payment-requests.store',
    'payment-requests.update',
  ])

  const tabs = useMemo(
    () => {
      const visible = isEntry
        ? TABS.filter((tab) => ['overview', 'master', 'entry', 'history'].includes(tab.id))
        : TABS.filter((tab) => tab.id !== 'entry' && (tab.id !== 'charges' || canViewFinancials))
      return showTransportTab ? visible : visible.filter((tab) => tab.id !== 'transport')
    },
    [canViewFinancials, isEntry, showTransportTab]
  )

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === activeTab)) setActiveTab('overview')
  }, [activeTab, tabs])

  useEffect(() => {
    if (isEntry && !didInitEntryTab) {
      setActiveTab('entry')
      setDidInitEntryTab(true)
    }
    if (!isEntry && didInitEntryTab) setDidInitEntryTab(false)
  }, [didInitEntryTab, isEntry])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-2">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
        <p className="text-sm text-slate-500">جاري تحميل الشحنة...</p>
      </div>
    )
  }

  if (error && isHttpStatus(error, 403)) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-600 font-medium">ليست لديك صلاحية لعرض هذه الشحنة</p>
        <p className="text-sm text-slate-500 mt-2">
          {userFacingError(error, 'صلاحية shipments.show مطلوبة.')}
        </p>
      </div>
    )
  }

  if (error && isHttpStatus(error, 404)) {
    return <div className="p-8 text-center text-slate-500">الشحنة غير موجودة</div>
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <p>تعذر تحميل الشحنة</p>
        <p className="text-sm text-slate-500 mt-2">
          {userFacingError(error, 'حدث خطأ أثناء تحميل بيانات الشحنة.')}
        </p>
      </div>
    )
  }

  if (!shipment) {
    return <div className="p-8 text-center text-slate-500">الشحنة غير موجودة</div>
  }

  const locked = isCoreFieldsLocked(shipment)
  const seaContainer = isSeaContainer(shipment)
  const containerApplicable = usesContainers(shipment.cargo_form)
  const operation = isOperationStage(shipment)
  const isAssignee = isCurrentShipmentAssignee(shipment, user)

  return (
    <div className="space-y-6 animate-slide-up">
      <ShipmentDetailHeader
        shipment={shipment}
        onEdit={() => navigate(`/shipments/${shipment.id}/edit`)}
      />

      <div className="flex flex-wrap gap-1 border-b border-slate-200 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors ${
              activeTab === tab.id
                ? 'border-navy-700 text-navy-700'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <ShipmentOverviewTab shipment={shipment} enabled={activeTab === 'overview'} />
      )}

      {activeTab === 'master' && <ShipmentMasterDataTab shipment={shipment} />}

      {activeTab === 'entry' && isEntry && <EntryStageWorkspace shipment={shipment} />}

      {activeTab === 'containers-docs' && (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">الحاويات</h2>
            <ShipmentContainersTab
              shipmentId={shipment.id}
              operationLocked={locked}
              applicable={containerApplicable}
              isCurrentAssignee={isAssignee}
            />
          </section>
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-700">المستندات</h2>
            <ShipmentDocumentsTab
              shipmentId={shipment.id}
              readOnly={operation && !isAssignee}
            />
          </section>
        </div>
      )}

      {activeTab === 'clearance' && (
        <ShipmentClearanceTab
          shipmentId={shipment.id}
          shipment={shipment}
          readOnly={operation}
        />
      )}

      {activeTab === 'delivery' && (
        <ShipmentDeliveryTab shipmentId={shipment.id} seaContainer={seaContainer} />
      )}

      {activeTab === 'charges' && (
        <ShipmentChargesTab
          shipmentId={shipment.id}
          shipmentLabel={formatShipmentNumber(shipment)}
          clientLabel={entityName(shipment.client, shipment.client_id)}
        />
      )}

      {activeTab === 'transport' && (
        <div className="space-y-4 max-w-3xl">
          <TransportReadinessCard
            shipmentId={shipment.id}
            currentStage={shipment.current_stage as ShipmentStage}
            enabled={activeTab === 'transport'}
          />
          <ShipmentRequirementsTab shipmentId={shipment.id} />
          <ShipmentClosureChecksSection
            shipmentId={shipment.id}
            currentStage={shipment.current_stage as ShipmentStage}
            enabled={activeTab === 'transport'}
          />
        </div>
      )}

      {activeTab === 'history' && (
        <ShipmentHistoryTab shipment={shipment} enabled={activeTab === 'history'} />
      )}
    </div>
  )
}
