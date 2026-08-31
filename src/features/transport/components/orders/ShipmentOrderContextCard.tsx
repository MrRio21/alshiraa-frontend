import type { ReactNode } from 'react'
import type {
  CargoForm,
  Shipment,
  ShipmentContainer,
  ShipmentMode,
} from '@/features/shipments/types/shipment.type'
import {
  CARGO_FORM_LABELS,
  SHIPMENT_MODE_LABELS,
} from '@/features/shipments/utils/shipmentLabels'
import { workQueuePartyName } from '../../utils/transportWorkQueue.helpers'
import type {
  TransportWorkQueueContainer,
  TransportWorkQueueItem,
} from '../../types/transportWorkQueue.type'

interface ShipmentOrderContextCardProps {
  item: TransportWorkQueueItem
  shipment?: Shipment | null
}

function modeLabel(mode?: string | null): string | null {
  if (!mode) return null
  return SHIPMENT_MODE_LABELS[mode as ShipmentMode] ?? mode
}

function cargoFormLabel(form?: string | null): string | null {
  if (!form) return null
  return CARGO_FORM_LABELS[form as CargoForm] ?? form
}

function Ltr({ children }: { children: string }) {
  return (
    <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
      {children}
    </span>
  )
}

function containerMeta(
  container: Pick<TransportWorkQueueContainer, 'container_size' | 'container_type'>
): string | null {
  const size = container.container_size != null ? String(container.container_size).trim() : ''
  const type = container.container_type?.trim() ?? ''
  const meta = [size, type].filter(Boolean).join('')
  return meta || null
}

function toIdentityContainers(
  cargoContainers: TransportWorkQueueContainer[] | null | undefined,
  shipmentContainers: ShipmentContainer[] | undefined
): Array<{ key: string; number: string; meta: string | null }> {
  const source =
    cargoContainers && cargoContainers.length > 0
      ? cargoContainers
      : (shipmentContainers ?? []).map((container) => ({
          id: container.id,
          container_number: container.container_number,
          container_size: container.container_size,
          container_type: container.container_type,
        }))

  return source.flatMap((container, index) => {
    const number = container.container_number?.trim()
    if (!number) return []
    return [
      {
        key: String(container.id ?? `${number}-${index}`),
        number,
        meta: containerMeta(container),
      },
    ]
  })
}

export function ShipmentOrderContextCard({ item, shipment }: ShipmentOrderContextCardProps) {
  const client = workQueuePartyName(item.client)
  const subClient = item.sub_client ? workQueuePartyName(item.sub_client) : null
  const mode = modeLabel(item.shipment_mode ?? shipment?.shipment_mode)
  const cargoForm = cargoFormLabel(item.cargo_form ?? shipment?.cargo_form)
  const partyLine = [client !== '—' ? client : null, subClient && subClient !== '—' ? subClient : null]
    .filter(Boolean)
    .join(' · ')
  const typeLine = [mode, cargoForm].filter(Boolean).join(' • ')
  const blNumber = item.bl_number?.trim() || shipment?.bl_number?.trim() || ''
  const bayanNumber = item.bayan_number?.trim() || shipment?.bayan_number?.trim() || ''
  const isContainerCargo =
    item.cargo.is_container_cargo ||
    ((item.shipment_mode ?? shipment?.shipment_mode) === 'sea' &&
      (item.cargo_form ?? shipment?.cargo_form) === 'container')
  const containers = isContainerCargo
    ? toIdentityContainers(item.cargo.containers, shipment?.containers)
    : []
  const containerCount = isContainerCargo
    ? item.cargo.containers_count || shipment?.containers_count || containers.length
    : 0

  return (
    <section className="min-w-0 border-b border-slate-200/80 pb-3" aria-label="بيانات الشحنة">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <p className="font-mono text-xl font-bold leading-tight tracking-wide text-slate-900">
          <Ltr>{item.transaction_number || shipment?.transaction_number || `#${item.shipment_id}`}</Ltr>
        </p>
        <p className="text-sm font-semibold text-slate-800">
          {[partyLine || null, typeLine || null].filter(Boolean).join(' · ')}
        </p>
      </div>

      <div className="mt-1.5 flex flex-wrap items-baseline gap-x-5 gap-y-1">
        {blNumber ? (
          <IdentityValue label="رقم البوليصة">
            <Ltr>{blNumber}</Ltr>
          </IdentityValue>
        ) : null}
        {bayanNumber ? (
          <IdentityValue label="رقم البيان">
            <Ltr>{bayanNumber}</Ltr>
          </IdentityValue>
        ) : null}
        {isContainerCargo ? (
          <IdentityValue label="عدد الحاويات">{containerCount.toLocaleString('ar-SA')}</IdentityValue>
        ) : null}
      </div>

      {isContainerCargo && containers.length > 0 ? (
        <div className="mt-1.5">
          <p className="text-sm font-semibold text-slate-800">
            الحاويات — {containerCount.toLocaleString('ar-SA')}
          </p>
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {containers.map((container) => (
              <li
                key={container.key}
                className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-sm font-semibold leading-6 text-slate-900"
              >
                <Ltr>{container.number}</Ltr>
                {container.meta ? (
                  <span className="mr-1 font-sans text-xs font-medium text-slate-600">
                    · {container.meta}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}

function IdentityValue({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <p className="text-sm font-semibold text-slate-900">
      <span className="ml-1 font-medium text-slate-600">{label}:</span>
      {children}
    </p>
  )
}
