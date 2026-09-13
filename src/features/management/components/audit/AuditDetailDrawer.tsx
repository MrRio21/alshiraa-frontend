import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { AuditLog } from '../../types/audit.type'
import { getAuditActorLabel } from '../../utils/auditActor'
import { relevantAuditMetadata } from '../../utils/auditDiff'
import {
  formatAuditDateTime,
  getAuditActionLabel,
  getAuditCategoryLabel,
  getAuditModuleLabel,
} from '../../utils/auditLabels'
import { getAuditShipmentPath } from '../../utils/auditRoutes'
import { getAuditTargetSubtitle, getAuditTargetTitle } from '../../utils/auditTarget'
import { AuditDiff } from './AuditDiff'
import { AuditSeverityBadge } from './AuditSeverityBadge'
import { AuditTargetLink } from './AuditTargetLink'
import { t } from '@/i18n/t'

interface AuditDetailDrawerProps {
  item: AuditLog | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-2.5 last:border-0">
      <span className="shrink-0 text-sm text-slate-500">{label}</span>
      <div className="text-sm font-medium text-slate-800">{value}</div>
    </div>
  )
}

export function AuditDetailDrawer({ item, open, onOpenChange }: AuditDetailDrawerProps) {
  if (!item) return null

  const actor = getAuditActorLabel(item.actor, item.metadata)
  const metadata = relevantAuditMetadata(item.metadata)
  const shipmentPath = getAuditShipmentPath(item.shipment_id)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-full max-w-lg overflow-y-auto p-6"
        aria-describedby={undefined}
      >
        <SheetHeader>
          <SheetTitle>{getAuditActionLabel(item.action)}</SheetTitle>
        </SheetHeader>

        <section className="mt-5">
          <p className="mb-2 text-xs font-semibold text-slate-400">{t('البيانات الأساسية')}</p>
          <DetailRow label={t('الإجراء')} value={getAuditActionLabel(item.action)} />
          <DetailRow
            label={t('المستخدم')}
            value={
              <div className="text-end">
                <div>{actor.name}</div>
                {actor.secondary && (
                  <div className="text-xs font-normal text-slate-400" dir="ltr">
                    {actor.secondary}
                  </div>
                )}
              </div>
            }
          />
          <DetailRow
            label={t('الوقت')}
            value={
              <span dir="ltr">{formatAuditDateTime(item.created_at)}</span>
            }
          />
          <DetailRow
            label={t('العنصر المتأثر')}
            value={
              <div className="text-end">
                <AuditTargetLink target={item.target} />
                {!item.target.label && (
                  <span className="sr-only">
                    {getAuditTargetTitle(item.target)} {getAuditTargetSubtitle(item.target)}
                  </span>
                )}
              </div>
            }
          />
          <DetailRow label={t('الفئة')} value={getAuditCategoryLabel(item.category)} />
          <DetailRow label={t('الأهمية')} value={<AuditSeverityBadge severity={item.severity} />} />
          <DetailRow label={t('الوحدة')} value={getAuditModuleLabel(item.module)} />
        </section>

        {(item.reason || item.ip_address || metadata.length > 0 || shipmentPath) && (
          <section className="mt-6">
            <p className="mb-2 text-xs font-semibold text-slate-400">{t('السياق')}</p>
            {item.reason && <DetailRow label={t('السبب')} value={item.reason} />}
            {item.ip_address && (
              <DetailRow label={t('عنوان IP')} value={<span dir="ltr">{item.ip_address}</span>} />
            )}
            {shipmentPath && (
              <DetailRow
                label={t('الشحنة المرتبطة')}
                value={
                  <Link to={shipmentPath} className="text-navy-700 hover:underline" dir="ltr">
                    #{item.shipment_id}
                  </Link>
                }
              />
            )}
            {metadata.map((entry) => (
              <DetailRow
                key={entry.key}
                label={t(entry.label)}
                value={
                  <span dir={/ip|id|url|number/i.test(entry.key) ? 'ltr' : undefined}>{entry.value}</span>
                }
              />
            ))}
          </section>
        )}

        <section className="mt-6">
          <p className="mb-2 text-xs font-semibold text-slate-400">{t('التغيير')}</p>
          <AuditDiff item={item} />
        </section>
      </SheetContent>
    </Sheet>
  )
}
