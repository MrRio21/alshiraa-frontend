import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, FileText, Loader2 } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { INVOICE_SIDES } from '../../constants/invoiceSides'
import { useCurrentYardOf } from '../../hooks/useYardAccounting'
import { useBillableYardExits, useYardInvoiceOptions } from '../../hooks/useYardInvoices'
import { YardInvoiceLinesForm } from './YardInvoiceLinesForm'
import { servesYard } from '../../types/account.type'

/** New yard invoice: yard and client → the client's exits not yet invoiced → preview → issue. */
export function YardInvoiceFormPage() {
  // From the ready list: ?client_id=&yard_id= opens straight on them.
  const [params] = useSearchParams()
  const [clientId, setClientId] = useState<number | null>(Number(params.get('client_id')) || null)
  // An unregistered client is not in the clients list: opened by their ID number.
  const [customer, setCustomer] = useState(params.get('customer'))
  const [pickedYard, setPickedYard] = useState<number | null>(Number(params.get('yard_id')) || null)
  const { data: options, isLoading: optionsLoading } = useYardInvoiceOptions()
  const yards = options?.yards ?? []
  const current = useCurrentYardOf(options?.yards)
  const yardId = pickedYard ?? current.yardId
  const { data: billable, isLoading, error } = useBillableYardExits(clientId, yardId, customer)

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="space-y-1">
        <Link to={INVOICE_SIDES.yards.path} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700">
          <ArrowRight className="h-4 w-4 ltr:rotate-180" />
          {INVOICE_SIDES.yards.title}
        </Link>
        <h1 className="text-xl font-bold text-slate-800">{t('فاتورة ساحة جديدة')}</h1>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="yi-yard">{t('الساحة')} <span className="text-red-500">*</span></Label>
          <SelectField
            id="yi-yard"
            options={yards.map((yard) => ({ value: yard.id, label: localizedName(yard) }))}
            value={yardId}
            loading={optionsLoading}
            placeholder={t('اختر الساحة')}
            onChange={setPickedYard}
          />
        </div>
        <div className="space-y-2">
          <Label>{t('العميل')} <span className="text-red-500">*</span></Label>
          {customer ? (
            <div className="input flex w-full items-center justify-between gap-2">
              <span className="truncate">{billable?.customer?.name ?? <bdi dir="ltr">{customer}</bdi>} — {t('عميل نقدي غير مسجل')}</span>
              <button
                type="button"
                className="shrink-0 text-xs font-medium text-navy-700 hover:underline"
                onClick={() => {
                  setCustomer(null)
                  setClientId(null)
                }}
              >
                {t('تغيير')}
              </button>
            </div>
          ) : (
            <ClientSelect activity="yards" value={clientId} onChange={setClientId} />
          )}
        </div>
      </div>

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الحاويات الجاهزة للفوترة')}</p> : null}
      {isLoading ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      ) : billable && billable.exits.length > 0 ? (
        <YardInvoiceLinesForm key={`${billable.client.id}-${billable.yard.id}-${customer ?? ''}`} billable={billable} cashAccounts={(options?.cash_accounts ?? []).filter((account) => servesYard(account, billable.yard.id))} />
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 bg-white px-4 py-10 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-50 text-slate-400">
            <FileText className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-sm text-slate-500">{billable ? t('لا توجد حاويات لهذا العميل جاهزة للفوترة في هذه الساحة') : t('اختر الساحة والعميل لعرض الحاويات المسجل خروجها')}</p>
        </div>
      )}
    </TransportListPageLayout>
  )
}
