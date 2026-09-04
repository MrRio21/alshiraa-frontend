import { BAYAN_STATUS_LABELS } from '../../utils/shipmentLabels'
import { isOperationStage } from '../../utils/shipmentWorkflow'
import type { BayanStatus, Shipment } from '../../types/shipment.type'
import { DetailField, DetailFieldGrid, DetailNotice, DetailPanel } from './DetailLayout'

export const BAYAN_NOT_RECORDED_LABEL = 'لم يُسجّل بعد'

interface BayanDisplayCardProps {
  shipment: Shipment
  hideStatus?: boolean
  /** Operation/correction: رقم البيان only, no status/dates/controls. */
  numberOnly?: boolean
}

export function formatBayanNumberDisplay(value: string | null | undefined): string {
  const trimmed = value?.trim()
  return trimmed ? trimmed : BAYAN_NOT_RECORDED_LABEL
}

export function BayanDisplayCard({
  shipment,
  hideStatus = false,
  numberOnly = false,
}: BayanDisplayCardProps) {
  const raw = shipment.bayan_number
  const hasBayan = Boolean(raw?.trim())
  const numberValue = formatBayanNumberDisplay(raw)

  if (numberOnly) {
    return (
      <DetailPanel title="البيان" description="رقم البيان المسجّل على الشحنة">
        <DetailFieldGrid cols={1}>
          <DetailField label="رقم البيان" value={numberValue} mono />
        </DetailFieldGrid>
        {isOperationStage(shipment) ? (
          <p className="mt-3 text-xs text-slate-500">
            تتم إضافة رقم البيان بواسطة قسم الإدخال بعد تحويل الشحنة.
          </p>
        ) : null}
      </DetailPanel>
    )
  }

  return (
    <DetailPanel title="البيان" description="رقم وحالة وتواريخ البيان">
      {hasBayan ? (
        <DetailFieldGrid cols={2}>
          <DetailField label="رقم البيان" value={raw} mono />
          {!hideStatus ? (
            <DetailField
              label="حالة البيان"
              value={
                shipment.bayan_status
                  ? BAYAN_STATUS_LABELS[shipment.bayan_status as BayanStatus]
                  : '—'
              }
            />
          ) : null}
          <DetailField label="تاريخ البيان" value={shipment.bayan_date || '—'} />
          <DetailField label="تاريخ البيان (هجري)" value={shipment.bayan_date_hijri || '—'} />
        </DetailFieldGrid>
      ) : (
        <DetailNotice>لم تتم إضافة رقم البيان بعد</DetailNotice>
      )}
      {isOperationStage(shipment) ? (
        <p className="mt-3 text-xs text-slate-500">
          تتم إضافة رقم البيان بواسطة قسم الإدخال بعد تحويل الشحنة.
        </p>
      ) : null}
    </DetailPanel>
  )
}
