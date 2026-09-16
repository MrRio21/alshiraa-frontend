import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import type { CargoForm, ShipmentMode } from '@/features/shipments/types/shipment.type'
import { CARGO_FORM_LABELS, SHIPMENT_MODE_LABELS } from '@/features/shipments/utils/shipmentLabels'
import { WORK_QUEUE_MODE_BADGE } from '../work-queue/workQueuePresentation'
import type { CreateOrderShipmentIdentity } from './createOrderShipmentIdentity'
import { t } from '@/i18n/t'

function Ltr({ children }: { children: string }) {
  return (
    <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
      {children}
    </span>
  )
}

const CARGO_FORM_BADGE: Partial<Record<CargoForm, string>> = {
  bulk: 'bg-amber-50 text-amber-800',
}

export function CreateOrderTypeBadges({
  mode,
  cargoForm,
}: {
  mode?: string | null
  cargoForm?: string | null
}) {
  const modeKey = mode as ShipmentMode | undefined
  const modeLabel = modeKey && SHIPMENT_MODE_LABELS[modeKey] ? t(SHIPMENT_MODE_LABELS[modeKey]) : null
  const modeClass = modeKey ? WORK_QUEUE_MODE_BADGE[modeKey] : undefined
  const formKey = cargoForm as CargoForm | undefined
  const showCargo = formKey === 'container' || formKey === 'bulk'
  const cargoLabel = showCargo && formKey ? t(CARGO_FORM_LABELS[formKey]) : null
  const cargoClass =
    formKey === 'container'
      ? (modeClass ?? 'bg-slate-100 text-slate-700')
      : formKey
        ? CARGO_FORM_BADGE[formKey]
        : undefined

  if (!modeLabel && !cargoLabel) return null

  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {modeLabel ? (
        <span
          className={cn(
            'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
            modeClass ?? 'bg-slate-100 text-slate-700'
          )}
        >
          {modeLabel}
        </span>
      ) : null}
      {cargoLabel ? (
        <span
          className={cn(
            'inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold',
            cargoClass ?? 'bg-slate-100 text-slate-700'
          )}
        >
          {cargoLabel}
        </span>
      ) : null}
    </span>
  )
}

export function CreateOrderPageHeader({
  identity,
}: {
  identity: CreateOrderShipmentIdentity
}) {
  const secondary: Array<{ key: string; node: ReactNode }> = []
  if (identity.blNumber) {
    secondary.push({
      key: 'bl',
      node: (
        <>
          <span className="text-slate-500">B/L </span>
          <Ltr>{identity.blNumber}</Ltr>
        </>
      ),
    })
  }
  if (identity.bayanNumber) {
    secondary.push({
      key: 'bayan',
      node: (
        <>
          {t('البيان')} <Ltr>{identity.bayanNumber}</Ltr>
        </>
      ),
    })
  }
  if (identity.isContainerCargo) {
    if (identity.singleContainerNumber) {
      secondary.push({
        key: 'container',
        node: (
          <>
            {t('رقم الحاوية:')} <Ltr>{identity.singleContainerNumber}</Ltr>
          </>
        ),
      })
    } else if (identity.containerCountLabel) {
      secondary.push({
        key: 'containers',
        node: identity.containerCountLabel,
      })
    }
  }

  return (
    <header
      className="min-w-0 rounded-xl border border-slate-200/70 bg-white px-4 py-3 shadow-[0_1px_2px_rgb(0_0_0/0.03)]"
      aria-label={t('بيانات الشحنة')}
    >
      <p className="text-[11px] font-medium tracking-wide text-slate-500">{t('إنشاء أمر نقل')}</p>
      <h1 className="mt-0.5 font-mono text-xl font-bold leading-tight tracking-wide text-slate-900">
        <Ltr>{identity.transactionNumber}</Ltr>
      </h1>
      {identity.shipmentMode || identity.cargoForm ? (
        <div className="mt-1.5">
          <CreateOrderTypeBadges mode={identity.shipmentMode} cargoForm={identity.cargoForm} />
        </div>
      ) : identity.typeLine ? (
        <p className="mt-1 text-sm font-semibold text-slate-800">{identity.typeLine}</p>
      ) : null}
      {identity.clientName ? (
        <p className="mt-1 text-sm font-semibold text-slate-800">{identity.clientName}</p>
      ) : null}
      {secondary.length > 0 ? (
        <p className="mt-1 flex flex-wrap items-baseline gap-x-0 text-xs text-slate-600">
          {secondary.map((item, index) => (
            <span key={item.key} className="inline-flex items-baseline">
              {index > 0 ? <span className="mx-1.5 text-slate-300">·</span> : null}
              {item.node}
            </span>
          ))}
        </p>
      ) : null}
    </header>
  )
}
