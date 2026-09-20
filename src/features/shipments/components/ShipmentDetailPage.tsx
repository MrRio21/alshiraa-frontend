import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useShipment } from '../hooks/useShipments'
import { ShipmentContainersTab } from './ShipmentContainersTab'
import { ShipmentClearanceTab } from './workflow/ShipmentClearanceTab'
import { ShipmentDocumentsTab } from './workflow/ShipmentDocumentsTab'
import { ShipmentDeliveryTab } from './workflow/ShipmentDeliveryTab'
import { ShipmentChargesTab } from './workflow/ShipmentChargesTab'
import { ShipmentTransportTab } from './workflow/ShipmentTransportTab'
import { ShipmentDetailHeader } from './detail/ShipmentDetailHeader'
import { ClientAttachmentsSection } from '@/features/clients/components/ClientAttachmentsSection'
import { ShipmentHistoryTab } from './detail/ShipmentHistoryTab'
import { ShipmentMasterDataTab } from './detail/ShipmentMasterDataTab'
import { ShipmentOverviewTab } from './detail/ShipmentOverviewTab'
import { EntryStageWorkspace } from './detail/EntryStageWorkspace'
import { DetailPanel } from './detail/DetailLayout'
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
import { t } from '@/i18n/t'

/**
 * Ordered for admin review flow:
 * نظرة → بيانات → تخليص(+تسليم) → إدخال → حاويات → رسوم → نقل → سجل
 */
const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'master', label: 'بيانات الشحنة' },
  { id: 'clearance', label: 'التخليص والبيان' },
  { id: 'entry', label: 'الإدخال' },
  { id: 'containers-docs', label: 'حاويات ومستندات' },
  { id: 'charges', label: 'الرسوم' },
  { id: 'transport', label: 'النقل' },
  { id: 'history', label: 'السجل' },
] as const

type TabId = (typeof TABS)[number]['id']

const ENTRY_TAB_IDS: TabId[] = ['overview', 'master', 'clearance', 'entry', 'history']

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
    'shipment-extra-services.index',
    'shipment-extra-services.store',
  ])

  const tabs = useMemo(() => {
    let visible = isEntry
      ? TABS.filter((tab) => ENTRY_TAB_IDS.includes(tab.id))
      : TABS.filter((tab) => tab.id !== 'entry')

    if (!canViewFinancials) {
      visible = visible.filter((tab) => tab.id !== 'charges')
    }
    if (!showTransportTab) {
      visible = visible.filter((tab) => tab.id !== 'transport')
    }
    return visible
  }, [canViewFinancials, isEntry, showTransportTab])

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
      <div className="flex h-64 flex-col items-center justify-center gap-2">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
        <p className="text-sm text-slate-500">{t('جاري تحميل الشحنة...')}</p>
      </div>
    )
  }

  if (error && isHttpStatus(error, 403)) {
    return (
      <div className="p-8 text-center">
        <p className="font-medium text-red-600">{t('ليست لديك صلاحية لعرض هذه الشحنة')}</p>
        <p className="mt-2 text-sm text-slate-500">
          {userFacingError(error, t('صلاحية shipments.show مطلوبة.'))}
        </p>
      </div>
    )
  }

  if (error && isHttpStatus(error, 404)) {
    return <div className="p-8 text-center text-slate-500">{t('الشحنة غير موجودة')}</div>
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <p>{t('تعذر تحميل الشحنة')}</p>
        <p className="mt-2 text-sm text-slate-500">
          {userFacingError(error, t('حدث خطأ أثناء تحميل بيانات الشحنة.'))}
        </p>
      </div>
    )
  }

  if (!shipment) {
    return <div className="p-8 text-center text-slate-500">{t('الشحنة غير موجودة')}</div>
  }

  const locked = isCoreFieldsLocked(shipment)
  const seaContainer = isSeaContainer(shipment)
  const containerApplicable = usesContainers(shipment.cargo_form)
  const operation = isOperationStage(shipment)
  const isAssignee = isCurrentShipmentAssignee(shipment, user)

  return (
    <div className="min-w-0 animate-slide-up space-y-5">
      <ShipmentDetailHeader
        shipment={shipment}
        onEdit={() => navigate(`/shipments/${shipment.id}/edit`)}
      />

      <ClientAttachmentsSection
        clientId={shipment.client_id}
        shipmentId={shipment.id}
        compact
        initialAttachments={shipment.client?.attachments}
      />

      <div className="sticky top-14 z-10 -mx-1 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-[var(--shadow-xs)] backdrop-blur-sm">
        <div className="flex min-w-max gap-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`rounded-xl px-3.5 py-2 text-sm font-medium whitespace-nowrap transition-all duration-150 ${
                activeTab === tab.id
                  ? 'bg-[#1a3460] text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              {t(tab.label)}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-[12rem]">
        {activeTab === 'overview' && (
          <ShipmentOverviewTab shipment={shipment} enabled={activeTab === 'overview'} />
        )}

        {activeTab === 'master' && <ShipmentMasterDataTab shipment={shipment} />}

        {activeTab === 'clearance' && (
          <div className="space-y-4">
            <ShipmentClearanceTab
              shipmentId={shipment.id}
              shipment={shipment}
              readOnly={operation}
            />
            <ShipmentDeliveryTab shipmentId={shipment.id} seaContainer={seaContainer} />
          </div>
        )}

        {activeTab === 'entry' && isEntry && <EntryStageWorkspace shipment={shipment} />}

        {activeTab === 'containers-docs' && (
          <div className="space-y-4">
            <DetailPanel title={t('الحاويات')}>
              <ShipmentContainersTab
                shipmentId={shipment.id}
                operationLocked={locked}
                applicable={containerApplicable}
                isCurrentAssignee={isAssignee}
              />
            </DetailPanel>
            <DetailPanel title={t('المستندات')}>
              <ShipmentDocumentsTab
                shipmentId={shipment.id}
                readOnly={operation && !isAssignee}
              />
            </DetailPanel>
          </div>
        )}

        {activeTab === 'charges' && (
          <ShipmentChargesTab
            shipmentId={shipment.id}
            shipmentLabel={formatShipmentNumber(shipment)}
            clientLabel={entityName(shipment.client, shipment.client_id)}
          />
        )}

        {activeTab === 'transport' && (
          <ShipmentTransportTab
            shipment={shipment}
            enabled={activeTab === 'transport'}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'history' && (
          <ShipmentHistoryTab shipment={shipment} enabled={activeTab === 'history'} />
        )}
      </div>
    </div>
  )
}
