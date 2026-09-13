import { Link } from 'react-router-dom'
import { Can } from '@/components/shared/Can'
import { MANAGEMENT_EXCEPTIONS_VIEW } from '../../constants/permissions'
import type { CommandCenterShipments } from '../../types/management.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface ExecutiveSnapshotProps {
  shipments: CommandCenterShipments
  openExceptions: number | null
}

function Metric({
  label,
  value,
  emphasis = 'secondary',
  href,
}: {
  label: string
  value: number
  emphasis?: 'primary' | 'secondary'
  href?: string
}) {
  const content = (
    <div className={emphasis === 'primary' ? 'min-w-[7rem]' : ''}>
      <p
        className={
          emphasis === 'primary'
            ? 'text-3xl font-bold tabular-nums text-navy-900'
            : 'text-lg font-semibold tabular-nums text-slate-800'
        }
      >
        {value.toLocaleString(getDateLocale())}
      </p>
      <p className="mt-0.5 text-xs text-slate-500">{label}</p>
    </div>
  )

  if (!href) return content
  return (
    <Link to={href} className="rounded-lg hover:bg-slate-50">
      {content}
    </Link>
  )
}

export function ExecutiveSnapshot({ shipments, openExceptions }: ExecutiveSnapshotProps) {
  return (
    <section className="card p-5">
      <div className="flex flex-wrap items-end gap-8">
        <Metric label={t('الشحنات النشطة')} value={shipments.total_active} emphasis="primary" />
        <Metric
          label={t('بدون موظف مسؤول')}
          value={shipments.currently_unassigned}
          emphasis="primary"
        />
        <Can permission={MANAGEMENT_EXCEPTIONS_VIEW}>
          <Metric
            label={t('حالات تحتاج تدخلاً')}
            value={openExceptions ?? 0}
            emphasis="primary"
            href="/management/exceptions"
          />
        </Can>
      </div>

      <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <span>
          
          {t('شحنات اليوم')}{' '}
          <strong className="tabular-nums text-slate-800">
            {shipments.created_today.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('المكتملة اليوم')}{' '}
          <strong className="tabular-nums text-slate-800">
            {shipments.completed_today.toLocaleString(getDateLocale())}
          </strong>
        </span>
        <span>
          
          {t('المحولة للنقل اليوم')}{' '}
          <strong className="tabular-nums text-slate-800">
            {shipments.transferred_to_transport_today.toLocaleString(getDateLocale())}
          </strong>
        </span>
      </div>
    </section>
  )
}
