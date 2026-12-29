import { Link } from 'react-router-dom'
import { Scale, ScrollText } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { formatAmount } from '@/features/accounting/components/shared/formatAmount'
import { t } from '@/i18n/t'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'
import { usePartyBalance } from '../hooks/useParties'
import type { PartyKind } from '../types/party.type'

const money = (value: string) => <span dir="ltr" className="tabular-nums">{formatAmount(value)}</span>

/** What the client owes / the supplier is owed: transport's part, the yards' part, and the total. */
export function PartyBalanceCard({ kind, id }: { kind: PartyKind; id: number }) {
  const { data, isLoading } = usePartyBalance(kind, id)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  if (isLoading) return <div className="h-32 animate-pulse rounded-2xl border border-slate-100 bg-slate-50" aria-busy="true" />
  if (!data) return null

  const report = kind === 'clients' ? 'client-statement' : 'supplier-statement'
  const seesCompany = hasPermission(`financial-reports.${report}`)
  const figures = [
    ...(data.transport !== null ? [{ key: 'transport', label: t('النقل'), value: data.transport, deposit: data.deposits?.transport }] : []),
    { key: 'yards', label: t('الساحات'), value: data.yards, deposit: data.deposits?.yards },
    ...(data.total !== null ? [{ key: 'total', label: t('الإجمالي'), value: data.total, deposit: null }] : []),
  ]

  return (
    <section className="card p-4 sm:p-6" data-testid="party-balance">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold text-slate-800">
          <Scale className="h-5 w-5 text-navy-700" aria-hidden />
          {kind === 'clients' ? t('المستحق على العميل') : t('المستحق للمورد')}
        </h2>
        <Can permission={`financial-reports.${report}`}>
          <Link to={`/accounting/financial-reports?report=${report}&party_id=${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline">
            <ScrollText className="h-4 w-4" aria-hidden />
            {t('كشف الحساب')}
          </Link>
        </Can>
        {seesCompany ? null : (
          <Can permission={`yard-reports.${report}`}>
            <Link to={`/accounting/yard-reports?report=${report}&party_id=${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-700 hover:underline">
              <ScrollText className="h-4 w-4" aria-hidden />
              {t('كشف الحساب')}
            </Link>
          </Can>
        )}
      </div>
      <div className={cn('grid gap-3', figures.length === 3 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1')}>
        {figures.map(({ key, label, value, deposit }) => (
          <div key={key} data-testid={`balance-${key}`} className={cn('rounded-xl border p-3 sm:p-4', key === 'total' ? 'col-span-2 sm:col-span-1 border-navy-100 bg-navy-50' : 'border-slate-200')}>
            <p className="text-xs text-slate-500">{label}</p>
            <p className={cn('mt-1 text-lg font-bold', key === 'total' ? 'text-navy-900' : 'text-slate-900')}>{money(value)}</p>
            {deposit && Number(deposit) ? <p className="mt-1 text-xs text-slate-500">{t('أمانات')}: {money(deposit)}</p> : null}
          </div>
        ))}
      </div>
      {data.by_yard.length > 1 ? (
        <ul className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
          {data.by_yard.map((yard) => (
            <li key={yard.yard_id} className="rounded-lg bg-slate-50 px-2.5 py-1.5">{yard.name}: <span className="font-semibold">{money(yard.balance)}</span></li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
