import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ChevronDown, Container, FileStack, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { ShipmentActivityTimeline } from '@/features/shipments/components/activity/ShipmentActivityTimeline'
import { CONTAINER_EXTENSION_PERMISSIONS } from '../constants/permissions'
import { useContainerExtensionShipment, useMarkExtensionRequested } from '../hooks/useContainerExtensions'
import type {
  ContainerExtensionContainer,
  ContainerExtensionRequest,
} from '../types/containerExtension.type'
import { containerExtensionService } from '../api/containerExtensionService'
import { formatCalendarDate, formatDateTime, resolveReturnDueDate } from '../utils/dates'
import {
  compactShipmentSummary,
  confirmationContainersLabel,
  confirmationFileActionLabel,
  containerStateLines,
  formatAmount,
  invoiceDisplayName,
  invoicePaymentLabel,
  isContainerEligibleForExtension,
  partyName,
  pendingRequestItems,
  requestContainersLabel,
  requestHasPendingItems,
  requestStatusLabel,
  stageLabel,
} from '../utils/presentation'
import { ConfirmExtensionDialog } from './ConfirmExtensionDialog'
import { CreateExtensionDialog } from './CreateExtensionDialog'
import { EmptyReturnDialog } from './EmptyReturnDialog'
import { SecureFileButton } from './SecureFileButton'
import { StageBadge } from './StageBadge'
import { StatusChip } from './StatusChip'
import { UploadInvoiceDialog } from './UploadInvoiceDialog'

export default function ContainerExtensionShipmentPage() {
  const { shipmentId: shipmentIdParam } = useParams()
  const [searchParams] = useSearchParams()
  const shipmentId = shipmentIdParam ? Number.parseInt(shipmentIdParam, 10) : 0
  const highlightRequest = Number(searchParams.get('request') ?? '') || null
  const highlightContainer = Number(searchParams.get('container') ?? '') || null
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canStore = hasPermission(CONTAINER_EXTENSION_PERMISSIONS.store)
  const canUpdate = hasPermission(CONTAINER_EXTENSION_PERMISSIONS.update)
  const canConfirm = hasPermission(CONTAINER_EXTENSION_PERMISSIONS.confirm)
  const canInvoice = hasPermission(CONTAINER_EXTENSION_PERMISSIONS.invoicesStore)
  const canEmptyReturn = hasPermission(CONTAINER_EXTENSION_PERMISSIONS.emptyReturn)

  const query = useContainerExtensionShipment(shipmentId)
  const details = query.data
  const shipment = details?.shipment
  const containers = useMemo(() => details?.containers ?? [], [details])
  const requests = useMemo(() => details?.extension_requests ?? [], [details])

  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [createOpen, setCreateOpen] = useState(false)
  const [confirming, setConfirming] = useState<ContainerExtensionRequest | null>(null)
  const [invoicing, setInvoicing] = useState<number | null>(null)
  const [returning, setReturning] = useState<ContainerExtensionContainer | null>(null)
  const [activityOpen, setActivityOpen] = useState(false)

  useEffect(() => {
    if (!highlightContainer && !highlightRequest) return
    const id = highlightContainer
      ? `container-${highlightContainer}`
      : `request-${highlightRequest}`
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }, [highlightContainer, highlightRequest, details])

  const eligibleIds = useMemo(
    () => containers.filter(isContainerEligibleForExtension).map((container) => container.id),
    [containers]
  )

  const toggleContainer = (id: number) => {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    )
  }

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t('جارٍ تحميل تفاصيل التمديد...')}
      </div>
    )
  }

  if (query.isError) {
    return (
      <div className="card space-y-2 p-6 text-center">
        <p className="font-medium text-red-600">{t('تعذر فتح تفاصيل تمديد الحاويات')}</p>
        <p className="text-sm text-slate-500">{getErrorMessage(query.error)}</p>
        <Link to="/container-extensions" className="text-sm font-medium text-navy-700 hover:underline">
          {t('العودة إلى تمديد الحاويات')}
        </Link>
      </div>
    )
  }

  if (!shipment?.id) {
    return <div className="card p-6 text-center text-slate-600">{t('الشحنة غير موجودة')}</div>
  }

  const summaryShipment = {
    id: shipment.id,
    container_count: containers.length,
    nearest_return_deadline: containers
      .filter((container) => !container.empty_returned && resolveReturnDueDate(container))
      .map((container) => resolveReturnDueDate(container) as string)
      .sort()[0] ?? null,
    due_within_3_days_count: 0,
    overdue_containers_count: 0,
    new_extension_requests_count: requests.filter((request) => request.status === 'new').length,
    requested_extension_requests_count: requests.filter((request) => request.status === 'requested').length,
    pending_extension_payment_count: 0,
    current_stage: shipment.current_stage,
    client: shipment.client,
    transport: shipment.transport,
  }
  const extensionSummary = compactShipmentSummary(summaryShipment) || t('لا إجراء عاجل')

  return (
    <div className="space-y-3 animate-slide-up">
      <header className="overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-[var(--shadow-card)]">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <Link
              to="/container-extensions"
              className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              {t('العودة إلى تمديد الحاويات')}
            </Link>
            <h1 className="mt-1 font-mono text-2xl font-bold leading-tight text-navy-900">
              {shipment.transaction_number || `#${shipment.id}`}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {t('رقم البوليصة')} {shipment.bl_number || '—'} · {partyName(shipment.client)}
            </p>
          </div>
          <StageBadge stage={shipment.current_stage} />
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-navy-50 bg-navy-50/70 px-4 py-2.5 sm:grid-cols-5">
          <Meta label={t('المرحلة الحالية')} value={stageLabel(shipment.current_stage)} />
          <Meta label={t('المندوب المسؤول')} value={partyName(shipment.assigned_representative)} />
          <Meta label={t('ملخص النقل')} value={shipment.transport?.label || t('غير متوفر')} />
          <Meta label={t('عدد الحاويات')} value={String(containers.length)} />
          <Meta label={t('حالة التمديد')} value={extensionSummary} />
        </div>
      </header>

      <div className="grid gap-3 xl:grid-cols-5">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)] xl:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <Container className="h-4 w-4 text-navy-700" />
              <h2 className="text-sm font-semibold text-slate-800">{t('الحاويات')}</h2>
              <span className="badge-navy">{containers.length}</span>
            </div>
            {canStore ? (
              <Button
                type="button"
                className="btn-primary btn-sm"
                disabled={eligibleIds.length === 0}
                onClick={() => setCreateOpen(true)}
              >
                {t('طلب تمديد')}
              </Button>
            ) : null}
          </div>
          {containers.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500">{t('لا توجد حاويات على هذه الشحنة.')}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {containers.map((container) => {
                const eligible = isContainerEligibleForExtension(container)
                const highlighted = highlightContainer === container.id
                const selected = selectedIds.includes(container.id)
                const lines = containerStateLines(container, { transport: shipment.transport })
                return (
                  <article
                    key={container.id}
                    id={`container-${container.id}`}
                    className={cn(
                      'px-4 py-2.5',
                      container.empty_returned && 'bg-emerald-50/50',
                      !container.empty_returned && lines.some((line) => line.tone === 'danger') && 'bg-red-50/40',
                      !container.empty_returned &&
                        !lines.some((line) => line.tone === 'danger') &&
                        lines.some((line) => line.tone === 'warning') &&
                        'bg-amber-50/40',
                      highlighted && 'ring-2 ring-inset ring-navy-500',
                      selected && 'bg-navy-50/70'
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2">
                          {canStore && eligible ? (
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-navy-700"
                              checked={selected}
                              onChange={() => toggleContainer(container.id)}
                            />
                          ) : null}
                          <h3 className="font-mono text-sm font-bold text-navy-900">
                            {container.container_number || `#${container.id}`}
                          </h3>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {lines.map((line) => (
                            <StatusChip key={line.label} label={line.label} tone={line.tone} />
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {container.return_confirmation?.file?.download_url ? (
                          <SecureFileButton
                            url={container.return_confirmation.file.download_url}
                            label={t('عرض إثبات الرجوع')}
                            fallbackError={t('تعذر عرض إثبات الرجوع')}
                          />
                        ) : null}
                        {canEmptyReturn && !container.empty_returned ? (
                          <Button type="button" variant="outline" size="sm" onClick={() => setReturning(container)}>
                            {t('تأكيد رجوع الحاوية')}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)] xl:col-span-2">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
            <FileStack className="h-4 w-4 text-navy-700" />
            <h2 className="text-sm font-semibold text-slate-800">{t('طلبات التمديد')}</h2>
            <span className="badge-navy">{requests.length}</span>
          </div>
          {requests.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500">{t('لا توجد طلبات تمديد لهذه الشحنة.')}</p>
          ) : (
            <div className="space-y-2 p-3">
              {requests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  highlighted={highlightRequest === request.id}
                  canUpdate={canUpdate}
                  canConfirm={canConfirm}
                  canInvoice={canInvoice}
                  shipmentId={shipment.id}
                  onConfirm={() => setConfirming(request)}
                  onInvoice={() => setInvoicing(request.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]">
        <button
          type="button"
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start"
          onClick={() => setActivityOpen((open) => !open)}
          aria-expanded={activityOpen}
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-800">{t('سجل الشحنة')}</h2>
            <p className="text-xs text-slate-400">
              {activityOpen
                ? t('الأحدث أولاً — يعرض من غيّر كل حقل والقيمة السابقة والجديدة')
                : t('اضغط لعرض سجل التغييرات')}
            </p>
          </div>
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', activityOpen && 'rotate-180')} />
        </button>
        {activityOpen ? (
          <div className="border-t border-slate-100 px-3 pb-3 pt-1">
            <ShipmentActivityTimeline shipmentId={shipment.id} compact variant="sidebar" />
          </div>
        ) : null}
      </section>

      {createOpen ? (
        <CreateExtensionDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          shipmentId={shipment.id}
          containers={containers}
          initialSelectedIds={selectedIds.length ? selectedIds : eligibleIds}
        />
      ) : null}
      {confirming ? (
        <ConfirmExtensionDialog
          open
          onOpenChange={(open) => {
            if (!open) setConfirming(null)
          }}
          shipmentId={shipment.id}
          request={confirming}
        />
      ) : null}
      {invoicing ? (
        <UploadInvoiceDialog
          open
          onOpenChange={(open) => {
            if (!open) setInvoicing(null)
          }}
          shipmentId={shipment.id}
          requestId={invoicing}
        />
      ) : null}
      {returning ? (
        <EmptyReturnDialog
          open
          onOpenChange={(open) => {
            if (!open) setReturning(null)
          }}
          shipmentId={shipment.id}
          containerId={returning.id}
          containerNumber={returning.container_number}
        />
      ) : null}
    </div>
  )
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-navy-600/80">{label}</p>
      <p className="mt-0.5 truncate text-sm font-medium text-slate-800" title={value}>
        {value}
      </p>
    </div>
  )
}

function RequestCard({
  request,
  highlighted,
  canUpdate,
  canConfirm,
  canInvoice,
  shipmentId,
  onConfirm,
  onInvoice,
}: {
  request: ContainerExtensionRequest
  highlighted: boolean
  canUpdate: boolean
  canConfirm: boolean
  canInvoice: boolean
  shipmentId: number
  onConfirm: () => void
  onInvoice: () => void
}) {
  const { mutate: markRequested, isPending } = useMarkExtensionRequested(shipmentId)
  const pending = requestHasPendingItems(request)
  const status = request.status

  return (
    <article
      id={`request-${request.id}`}
      className={cn(
        'rounded-xl border border-slate-200 bg-slate-50/70 p-3',
        highlighted && 'ring-2 ring-navy-500'
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-sm font-bold text-navy-900">#{request.id}</p>
            <StatusChip
              label={requestStatusLabel(request.status)}
              tone={
                status === 'new'
                  ? 'warning'
                  : status === 'requested'
                    ? 'warning'
                    : status === 'confirmed'
                      ? 'success'
                      : 'neutral'
              }
            />
            {status === 'requested' && pending ? (
              <StatusChip label={t('ما زالت هناك حاويات بانتظار التأكيد')} tone="warning" />
            ) : null}
          </div>
          <p className="text-xs text-slate-600">
            {t('التمديد المطلوب حتى')} {formatCalendarDate(request.requested_until)}
          </p>
          <p className="text-xs text-slate-600">
            {t('الحاويات:')} {requestContainersLabel(request)}
          </p>
          <p className="text-xs text-slate-500">
            {t('أنشئ بواسطة')} {partyName(request.created_by)} · {formatDateTime(request.created_at)}
          </p>
          {request.requested_by || request.requested_at ? (
            <p className="text-xs text-slate-500">
              {t('طُلب بواسطة')} {partyName(request.requested_by)} · {formatDateTime(request.requested_at)}
            </p>
          ) : null}
          {request.notes ? <p className="text-xs text-slate-700">{request.notes}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {canUpdate && status === 'new' ? (
            <Button
              type="button"
              size="sm"
              onClick={() => markRequested(request.id)}
              disabled={isPending}
            >
              {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {t('تم طلب التمديد')}
            </Button>
          ) : null}
          {canConfirm && status === 'requested' && pendingRequestItems(request).length > 0 ? (
            <Button type="button" size="sm" onClick={onConfirm}>
              {t('تأكيد التمديد')}
            </Button>
          ) : null}
          {canInvoice ? (
            <Button type="button" variant="outline" size="sm" onClick={onInvoice}>
              {t('إرفاق فاتورة تمديد')}
            </Button>
          ) : null}
        </div>
      </div>

      {(request.confirmations ?? []).length > 0 ? (
        <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
          <p className="text-xs font-semibold text-slate-700">{t('ردود الوكيل')}</p>
          {(request.confirmations ?? []).map((confirmation) => (
            <div key={confirmation.id} className="rounded-lg bg-white px-3 py-2 text-xs text-slate-600">
              <p>
                {t('تم التمديد حتى')} {formatCalendarDate(confirmation.confirmed_until)} ·{' '}
                {confirmationContainersLabel(request, confirmation)}
              </p>
              <p>
                {partyName(confirmation.confirmed_by)} · {formatDateTime(confirmation.created_at)}
              </p>
              {confirmation.file?.download_url ? (
                <div className="mt-2">
                  <SecureFileButton
                    url={confirmation.file.download_url}
                    label={confirmationFileActionLabel()}
                    fallbackError={t('تعذر عرض ملف التأكيد')}
                  />
                </div>
              ) : (
                <div className="mt-2">
                  <SecureFileButton
                    url={containerExtensionService.confirmationFileUrl(request.id, confirmation.id)}
                    label={confirmationFileActionLabel()}
                    fallbackError={t('تعذر عرض ملف التأكيد')}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}

      {(request.invoices ?? []).length > 0 ? (
        <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
          <p className="text-xs font-semibold text-slate-700">{t('فواتير التمديد')}</p>
          {(request.invoices ?? []).map((invoice) => (
            <div key={invoice.id} className="rounded-lg bg-white px-3 py-2 text-xs text-slate-600">
              <p className="font-medium text-slate-800">{invoiceDisplayName(invoice)}</p>
              {formatAmount(invoice.amount) ? <p>{t('المبلغ:')} {formatAmount(invoice.amount)}</p> : null}
              <p>{invoicePaymentLabel(invoice)}</p>
              <p>
                {partyName(invoice.uploaded_by)} · {formatDateTime(invoice.created_at ?? invoice.uploaded_at)}
              </p>
              {invoice.download_url ? (
                <div className="mt-2">
                  <SecureFileButton
                    url={invoice.download_url}
                    label={t('تنزيل الفاتورة')}
                    fallbackError={t('تعذر تنزيل فاتورة التمديد')}
                  />
                </div>
              ) : (
                <div className="mt-2">
                  <SecureFileButton
                    url={containerExtensionService.invoiceFileUrl(request.id, invoice.id)}
                    label={t('تنزيل الفاتورة')}
                    fallbackError={t('تعذر تنزيل فاتورة التمديد')}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </article>
  )
}
