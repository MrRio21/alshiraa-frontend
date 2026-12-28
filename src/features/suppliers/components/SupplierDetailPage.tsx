import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { PartyBalanceCard } from '@/features/parties/components/PartyBalanceCard'
import { PartySideBadges } from '@/features/parties/components/PartySideBadges'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useSupplier } from '../hooks/useSuppliers'
import type { SupplierPageProps } from '../types/supplier.type'

/** A supplier's page: what we owe it on each side, and its details. */
export function SupplierDetailPage({ basePath = '/suppliers' }: SupplierPageProps) {
  const { id } = useParams()
  const { data: supplier, isLoading } = useSupplier(Number(id))

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }
  if (!supplier) return <div className="p-8 text-center text-slate-500">{t('المورد غير موجود')}</div>

  const ltr = (value: string | null) => (value ? <span dir="ltr">{value}</span> : '—')
  const rows: [string, React.ReactNode][] = [
    [t('الكود'), ltr(supplier.code)],
    [t('النوع'), supplier.legal_type === 'person' ? t('شخص') : supplier.legal_type === 'company' ? t('شركة') : t('غير محدد')],
    ...(supplier.legal_type === 'person'
      ? [[t('رقم الهوية / الإقامة'), ltr(supplier.identity_number)] as [string, React.ReactNode]]
      : ([[t('السجل التجاري'), ltr(supplier.commercial_registration)], [t('الرقم الضريبي'), ltr(supplier.tax_number)]] as [string, React.ReactNode][])),
    [t('الهاتف'), ltr(supplier.phone)],
    [t('البريد'), ltr(supplier.email)],
    [t('الدولة'), supplier.country ? localizedName(supplier.country) : '—'],
    [t('أيام الائتمان'), supplier.credit_days ?? 0],
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-4 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
            <Link to={basePath} className="hover:text-navy-700">{t('الموردون')}</Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
            <span>{t('تفاصيل المورد')}</span>
          </div>
          <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold text-slate-800">
            {localizedName(supplier)}
            <PartySideBadges party={supplier} />
            {!supplier.is_active && <StatusBadge variant="danger" label={t('غير نشط')} />}
          </h1>
        </div>
        <Can permission="suppliers.update">
          <Link to={`${basePath}/${supplier.id}/edit`}>
            <Button><Pencil className="h-4 w-4" aria-hidden />{t('تعديل')}</Button>
          </Link>
        </Can>
      </div>

      <PartyBalanceCard kind="suppliers" id={supplier.id} />

      <section className="card p-4 sm:p-6">
        <h2 className="mb-4 font-semibold text-slate-800">{t('بيانات المورد')}</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3 lg:grid-cols-4">
          {rows.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-0.5 break-words font-medium text-slate-800">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
