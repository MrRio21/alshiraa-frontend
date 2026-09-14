import { Link, useParams } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage } from '@/lib/axios'
import { useShipment } from '../../hooks/useShipments'
import { useFollowUpDeliveryOrder } from '../../hooks/useFollowUp'
import { useShipmentInvoices } from '../../hooks/useShipmentInvoices'
import { useContainerReturnEir } from '../../hooks/useContainerReturnEir'
import { useRepresentativeDoInvoice } from '../../hooks/useRepresentativeDoInvoice'
import { ShipmentActivityTimeline } from '../activity/ShipmentActivityTimeline'
import { RepresentativeDeliveryOrderForm } from './RepresentativeDeliveryOrderForm'
import { RepresentativeShippingBlCard } from './RepresentativeShippingBlCard'
import { RepresentativeDoInvoiceCard } from './RepresentativeDoInvoiceCard'
import { RepresentativeEirCard } from './RepresentativeEirCard'
import { RepresentativeWorkflowProgress } from './RepresentativeStepHeader'
import { ClientAttachmentsSection } from '@/features/clients/components/ClientAttachmentsSection'
import { ShipmentInvoicesSection } from '../invoices/ShipmentInvoicesSection'
import { CARGO_FORM_LABELS, HOUSE_BL_LABEL, SHIPMENT_MODE_LABELS, STAGE_COLORS, STAGE_LABELS, showsHouseBl } from '../../utils/shipmentLabels'
import { entityName, isHttpStatus } from '../../utils/shipmentDetailPresentation'
import { isFollowUpDoLinked } from '../../utils/followUpWorkspace'
import type { Shipment } from '../../types/shipment.type'
import {
  canAttachRepresentativeDoInvoice,
  canWriteRepresentativeDeliveryOrder,
  REPRESENTATIVE_DO_UPDATE_PERMISSIONS,
  REPRESENTATIVE_QUEUE_PAGE_LABEL,
  representativeWorkflowSteps,
  shipmentArrivalPortName,
  shipmentContainerCount,
} from '../../utils/representativeQueue'
import {
  canViewShipmentInvoices,
  hasDeliveryOrderInvoice,
} from '../../utils/shipmentInvoiceAccess'
import { t } from '@/i18n/t'

export function RepresentativeShipmentPage() {
  const { id } = useParams()
  const user = useAuthStore((state) => state.user)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const hasAnyPermission = useAuthStore((state) => state.hasAnyPermission)
  const shipmentId = id ? Number.parseInt(id, 10) : 0
  const { data: shipment, isLoading, error } = useShipment(shipmentId, { refetchOnMount: 'always' })
  const canWriteDo = canWriteRepresentativeDeliveryOrder({
    hasDoPermission: hasAnyPermission([...REPRESENTATIVE_DO_UPDATE_PERMISSIONS]),
  })
  const canAttachInvoice = canAttachRepresentativeDoInvoice(hasPermission)
  const canAttachEir = canAttachInvoice
  const canSeeInvoices = canViewShipmentInvoices(user, hasPermission)

  if (isLoading) {
    return (
      <div className="space-y-4 animate-slide-up">
        <div className="card h-24 p-4">
          <div className="h-5 w-48 rounded bg-slate-100" />
          <div className="mt-3 h-4 w-72 rounded bg-slate-100" />
        </div>
        <div className="card h-40 p-4">
          <div className="h-5 w-40 rounded bg-slate-100" />
          <div className="mt-3 h-24 w-full rounded bg-slate-100" />
        </div>
      </div>
    )
  }

  if (error && isHttpStatus(error, 403)) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-slate-800">{t('ليست لديك صلاحية لعرض هذه الشحنة')}</p>
      </div>
    )
  }

  if (error && isHttpStatus(error, 404)) {
    return <div className="card p-6 text-center text-slate-600">{t('الشحنة غير موجودة')}</div>
  }

  if (error) {
    return (
      <div className="card p-6 text-center">
        <p className="font-medium text-red-600">{t('تعذر تحميل بيانات الشحنة')}</p>
        <p className="mt-2 text-sm text-slate-500">{getErrorMessage(error)}</p>
      </div>
    )
  }

  if (!shipment) {
    return <div className="card p-6 text-center text-slate-600">{t('الشحنة غير موجودة')}</div>
  }

  const containers = shipmentContainerCount(shipment)
  const stageLabel = t(STAGE_LABELS[shipment.current_stage]) ?? shipment.current_stage
  const stageColor = STAGE_COLORS[shipment.current_stage]

  return (
    <div className="min-w-0 space-y-2 animate-slide-up">
      <header className="card space-y-1.5 p-3">
        <Link to="/shipments/representative" className="text-xs font-medium text-navy-700 hover:underline">
          {t('العودة إلى')} {t(REPRESENTATIVE_QUEUE_PAGE_LABEL)}
        </Link>
        <div className="flex flex-wrap items-center gap-1.5">
          <h1 className="font-mono text-base font-bold text-slate-800">{shipment.transaction_number}</h1>
          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0 text-[11px] font-medium text-slate-700">
            {t(SHIPMENT_MODE_LABELS[shipment.shipment_mode]) ?? shipment.shipment_mode}
          </span>
          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0 text-[11px] font-medium text-slate-700">
            {t(CARGO_FORM_LABELS[shipment.cargo_form]) ?? shipment.cargo_form}
          </span>
          <span
            className={`inline-flex rounded-full px-2 py-0 text-[11px] font-medium ${
              stageColor ? `${stageColor.bg} ${stageColor.text}` : 'bg-slate-100 text-slate-700'
            }`}
          >
            {t('المرحلة:')} {stageLabel}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-t border-slate-100 pt-1.5 text-xs sm:grid-cols-3 lg:grid-cols-6">
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500">{t('رقم البوليصة')}</p>
            <p className="break-all font-mono font-semibold text-slate-800">
              {shipment.bl_number?.trim() || '—'}
            </p>
          </div>
          {showsHouseBl(shipment.cargo_form) ? (
            <div className="min-w-0">
              <p className="text-[10px] text-slate-500">{HOUSE_BL_LABEL}</p>
              <p className="break-all font-mono font-medium text-slate-800">
                {shipment.secondary_bl_number?.trim() || '—'}
              </p>
            </div>
          ) : null}
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500">{t('رقم البيان')}</p>
            <p className="break-all font-mono font-medium text-slate-800">
              {shipment.bayan_number?.trim() || '—'}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500">{t('ميناء الوصول')}</p>
            <p className="break-words font-medium text-slate-800">
              {shipmentArrivalPortName(shipment) || '—'}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500">{t('العميل')}</p>
            <p className="break-words font-medium text-slate-800">
              {entityName(shipment.client, shipment.client_id)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500">{t('عدد الحاويات')}</p>
            <p className="font-medium text-slate-800">{containers == null ? '—' : containers}</p>
          </div>
        </div>
      </header>

      <ClientAttachmentsSection
        clientId={shipment.client_id}
        shipmentId={shipment.id}
        compact
        initialAttachments={shipment.client?.attachments}
      />

      <RepresentativeShippingBlCard shipment={shipment} />

      <RepresentativeWorkspace
        shipment={shipment}
        canWriteDo={canWriteDo}
        canAttachInvoice={canAttachInvoice}
        canAttachEir={canAttachEir}
        canSeeInvoices={canSeeInvoices}
      />

      <ShipmentActivityTimeline shipmentId={shipment.id} emphasized />
    </div>
  )
}

function RepresentativeWorkspace({
  shipment,
  canWriteDo,
  canAttachInvoice,
  canAttachEir,
  canSeeInvoices,
}: {
  shipment: Shipment
  canWriteDo: boolean
  canAttachInvoice: boolean
  canAttachEir: boolean
  canSeeInvoices: boolean
}) {
  const { data: invoices = [] } = useShipmentInvoices(shipment.id, canSeeInvoices)
  const doInvoice = useRepresentativeDoInvoice(shipment)
  const eir = useContainerReturnEir(shipment.id)
  const { data: dedicatedDo } = useFollowUpDeliveryOrder(shipment.id)
  const linked = isFollowUpDoLinked(dedicatedDo?.status ?? shipment.delivery_order_status)
  const hasInvoice = doInvoice.hasInvoice || hasDeliveryOrderInvoice(invoices)
  const steps = representativeWorkflowSteps({
    hasInvoice,
    linked,
    hasEir: eir.hasImage,
  })

  return (
    <>
      <RepresentativeWorkflowProgress steps={steps} />
      <RepresentativeDoInvoiceCard
        shipment={shipment}
        canAttach={canAttachInvoice}
        stepState={steps[0].state}
      />
      {canSeeInvoices ? <ShipmentInvoicesSection shipmentId={shipment.id} compact /> : null}
      <RepresentativeDeliveryOrderForm
        shipment={shipment}
        canWrite={canWriteDo}
        stepState={steps[1].state}
        hasInvoice={hasInvoice}
      />
      <RepresentativeEirCard
        shipment={shipment}
        canAttach={canAttachEir}
        canWriteDate={canWriteDo}
        linked={linked}
        stepState={steps[2].state}
      />
    </>
  )
}
