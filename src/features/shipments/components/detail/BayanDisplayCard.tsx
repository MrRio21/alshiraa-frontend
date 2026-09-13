import { BAYAN_STATUS_LABELS } from '../../utils/shipmentLabels'
import { isOperationStage } from '../../utils/shipmentWorkflow'
import type { BayanStatus, Shipment } from '../../types/shipment.type'
import type { ShipmentClearance } from '../../types/clearanceWorkflow.type'
import { DetailField, DetailFieldGrid, DetailNotice, DetailPanel } from './DetailLayout'
import { t } from '@/i18n/t'

export const BAYAN_NOT_RECORDED_LABEL = 'لم يُسجّل بعد'

interface BayanDisplayCardProps {
  shipment: Shipment
  /** Prefer live clearance record when present so the card stays in sync after save. */
  clearance?: ShipmentClearance | null
  hideStatus?: boolean
  /** Operation/correction: رقم البيان only, no status/dates/controls. */
  numberOnly?: boolean
}

export function formatBayanNumberDisplay(value: string | null | undefined): string {
  const trimmed = value?.trim()
  return trimmed ? trimmed : BAYAN_NOT_RECORDED_LABEL
}

function resolveBayan(shipment: Shipment, clearance?: ShipmentClearance | null) {
  const bayan_number = clearance?.bayan_number ?? shipment.bayan_number
  const bayan_status = clearance?.bayan_status ?? shipment.bayan_status
  const bayan_date = clearance?.bayan_date ?? shipment.bayan_date
  const bayan_date_hijri = shipment.bayan_date_hijri
  return { bayan_number, bayan_status, bayan_date, bayan_date_hijri }
}

export function BayanDisplayCard({
  shipment,
  clearance,
  hideStatus = false,
  numberOnly = false,
}: BayanDisplayCardProps) {
  const resolved = resolveBayan(shipment, clearance)
  const raw = resolved.bayan_number
  const hasBayan = Boolean(raw?.trim())
  const numberValue = formatBayanNumberDisplay(raw)

  if (numberOnly) {
    return (
      <DetailPanel title={t('البيان')} description={t('رقم البيان المسجّل على الشحنة')}>
        <DetailFieldGrid cols={1}>
          <DetailField label={t('رقم البيان')} value={numberValue} mono />
        </DetailFieldGrid>
        {isOperationStage(shipment) ? (
          <p className="mt-3 text-xs text-slate-500">
            
            {t('تتم إضافة رقم البيان بواسطة قسم الإدخال بعد تحويل الشحنة.')}
          </p>
        ) : null}
      </DetailPanel>
    )
  }

  return (
    <DetailPanel title={t('البيان')} description={t('رقم وحالة وتواريخ البيان')}>
      {hasBayan ? (
        <DetailFieldGrid cols={2}>
          <DetailField label={t('رقم البيان')} value={raw} mono />
          {!hideStatus ? (
            <DetailField
              label={t('حالة البيان')}
              value={
                resolved.bayan_status
                  ? t(BAYAN_STATUS_LABELS[resolved.bayan_status as BayanStatus])
                  : '—'
              }
            />
          ) : null}
          <DetailField label={t('تاريخ البيان')} value={resolved.bayan_date || '—'} />
          <DetailField label={t('تاريخ البيان (هجري)')} value={resolved.bayan_date_hijri || '—'} />
        </DetailFieldGrid>
      ) : (
        <DetailNotice>{t('لم تتم إضافة رقم البيان بعد')}</DetailNotice>
      )}
      {isOperationStage(shipment) ? (
        <p className="mt-3 text-xs text-slate-500">
          
          {t('تتم إضافة رقم البيان بواسطة قسم الإدخال بعد تحويل الشحنة.')}
        </p>
      ) : null}
    </DetailPanel>
  )
}
