import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'
import { AlertCircle, ChevronLeft, FileText, Loader2, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getErrorMessage } from '@/lib/axios'
import { getBillingRequirementDisplay } from '@/features/transport/constants/billingReadiness.constants'
import { TRANSPORT_ORDER_PERMISSIONS } from '@/features/transport/constants/transportOrder.constants'
import {
  useTransportOrder,
  useTransportOrderBillingReadiness,
  useTransportOrderCostSummary,
} from '@/features/transport/hooks/useTransportOrders'
import { TransportOrderStatusBadge } from '@/features/transport/components/orders/TransportOrderStatusBadge'
import {
  canEditTransportOrderCustomerPrice,
  formatTransportMoney,
} from '@/features/transport/utils/transportOrder.helpers'
import {
  CLIENT_INVOICE_PERMISSIONS,
  getClientInvoiceStatusLabel,
  getClientInvoiceStatusVariant,
} from '../constants/clientInvoice.constants'
import { useFinanceTransportInvoiceAccess } from '../hooks/useFinanceTransportInvoiceAccess'
import { useTransportOrderClientInvoices } from '../hooks/useClientInvoices'
import { formatFinancePartyName, formatInvoiceDate, formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { TransportInvoicePermissionGap } from './TransportInvoicePermissionGap'
import { TransportOrderCustomerPriceAction } from '@/features/transport/components/orders/EditTransportOrderCustomerPriceDialog'
import { IssueTransportInvoiceDialog } from './IssueTransportInvoiceDialog'
import { ViewClientInvoiceButton } from './ViewClientInvoiceButton'
import { t } from '@/i18n/t'

export function TransportInvoiceOrderPage() {
  const { orderId: orderIdParam } = useParams()
  const orderId = orderIdParam ? Number.parseInt(orderIdParam, 10) : 0
  const access = useFinanceTransportInvoiceAccess()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const {
    data: order,
    isLoading: orderLoading,
    isError: orderError,
    error: orderErr,
    refetch: refetchOrder,
  } = useTransportOrder(orderId, access.canShowOrder)

  const {
    data: billing,
    isLoading: billingLoading,
    isError: billingError,
    error: billingErr,
    refetch: refetchBilling,
  } = useTransportOrderBillingReadiness(orderId, access.canReadBilling && orderId > 0)

  const {
    data: cost,
    isLoading: costLoading,
    isError: costError,
  } = useTransportOrderCostSummary(orderId, access.canReadCost && orderId > 0)

  const invoicesQuery = useTransportOrderClientInvoices(
    orderId,
    access.canIndexInvoices && orderId > 0
  )

  if (!access.canShowOrder) {
    return (
      <div className="animate-slide-up space-y-5">
        <BackLink />
        <TransportInvoicePermissionGap missingPermissions={access.missingReadPermissions} />
      </div>
    )
  }

  if (orderLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (orderError || !order) {
    const isForbidden = axios.isAxiosError(orderErr) && orderErr.response?.status === 403
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 animate-slide-up">
        <AlertCircle className={`h-12 w-12 ${isForbidden ? 'text-amber-500' : 'text-red-500'}`} />
        <p className={`font-medium ${isForbidden ? 'text-amber-800' : 'text-red-600'}`}>
          {isForbidden ? t('ليس لديك صلاحية عرض أمر النقل') : t('تعذر تحميل أمر النقل')}
        </p>
        {!isForbidden && (
          <p className="text-sm text-slate-500">{getErrorMessage(orderErr, t('الأمر غير موجود'))}</p>
        )}
        <button type="button" onClick={() => refetchOrder()} className="btn-primary">
          <RotateCcw className="h-4 w-4" />
          
          {t('إعادة المحاولة')}
        </button>
      </div>
    )
  }

  const clientLabel = formatFinancePartyName(order.client)
  const subClientLabel =
    order.sub_client != null ? formatFinancePartyName(order.sub_client) : null
  const transactionNumber =
    order.shipment?.transaction_number ||
    order.shipment?.shipment_number ||
    (order.shipment_id ? `#${order.shipment_id}` : null)

  const existingInvoice = invoicesQuery.existingInvoice
  const ready = billing?.ready === true
  const missing = billing?.missing_requirements ?? []
  const invoiceLookupSettled = !invoicesQuery.isLoading && !invoicesQuery.isError
  const billingSettled = !billingLoading && !billingError

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <BackLink />
          <div className="mt-2 flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-slate-800" dir="ltr">
              {order.order_number}
            </h1>
            <TransportOrderStatusBadge status={order.status} label={order.status_label} />
          </div>
          <p className="mt-1 text-sm text-slate-600">{t('سياق إصدار فاتورة النقل — بدون تفاصيل تشغيل السائق أو المركبة')}</p>
        </div>
      </div>

      {access.hasReadGap && (
        <TransportInvoicePermissionGap missingPermissions={access.missingReadPermissions} />
      )}

      <section className="card p-5 space-y-3">
        <h2 className="font-semibold text-slate-800">{t('سياق الفاتورة')}</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <Field label={t('رقم أمر النقل')} value={order.order_number} mono />
          <Field label={t('رقم المعاملة')} value={transactionNumber ?? '—'} mono />
          <Field label={t('العميل')} value={clientLabel} />
          {subClientLabel && subClientLabel !== '—' ? (
            <Field label={t('العميل الفرعي')} value={subClientLabel} />
          ) : null}
          <div>
            <dt className="text-slate-500">{t('سعر العميل')}</dt>
            <dd className="mt-1 flex items-center gap-2 flex-wrap">
              <span className="font-medium text-slate-800">
                {formatTransportMoney(order.customer_price, order.currency_code)}
              </span>
              <TransportOrderCustomerPriceAction order={order} compact />
            </dd>
            {!canEditTransportOrderCustomerPrice(order.status) &&
            (order.customer_price == null || order.customer_price === '') ? (
              <p className="mt-1 text-xs text-slate-500">
                
                {t('يُحدَّد سعر العميل عند إنشاء الأمر أو تعديله وهو في حالة مسودة/جاهز. بعد بدء التنفيذ لا يقبل النظام التعديل.')}
              </p>
            ) : null}
          </div>
          <div>
            <dt className="text-slate-500">{t('حالة الأمر')}</dt>
            <dd className="mt-1">
              <TransportOrderStatusBadge status={order.status} label={order.status_label} />
            </dd>
          </div>
        </dl>
      </section>

      <section className="card p-5 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="font-semibold text-slate-800">{t('جاهزية الفوترة')}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t('التقييم من النظام فقط. لا يوجد تجاوز من الواجهة.')}</p>
          </div>
          {billing && (
            <StatusBadge
              variant={ready ? 'success' : 'warning'}
              label={ready ? t('جاهز للفوترة') : t('غير جاهز للفوترة')}
            />
          )}
        </div>

        {!access.canReadBilling ? (
          <p className="text-sm text-amber-800">{t('لا توجد صلاحية لقراءة جاهزية الفوترة من النظام.')}</p>
        ) : billingLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
        ) : billingError ? (
          <div className="space-y-2">
            <p className="text-sm text-amber-800">
              {axios.isAxiosError(billingErr) && billingErr.response?.status === 403
                ? t('ليس لديك صلاحية عرض جاهزية الفوترة')
                : getErrorMessage(billingErr, t('تعذر تحميل جاهزية الفوترة'))}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetchBilling()}>
              
              {t('إعادة المحاولة')}
            </Button>
          </div>
        ) : !billing ? (
          <p className="text-sm text-slate-500">{t('لا توجد بيانات جاهزية من النظام.')}</p>
        ) : ready ? (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            
            {t('الأمر جاهز لإصدار الفاتورة بواسطة الحسابات.')}
          </p>
        ) : (
          <div className="space-y-2">
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
              
              {t('غير جاهز للفوترة — المتطلبات التالية من النظام:')}
            </p>
            {missing.length > 0 ? (
              <ul className="space-y-1 text-sm text-rose-800 pe-1">
                {missing.map((code) => {
                  const display = getBillingRequirementDisplay(code)
                  return (
                    <li key={code}>
                      {t(display.label)}
                      {display.debugCode ? (
                        <span className="me-2 font-mono text-[11px] text-slate-400" dir="ltr">
                          {display.debugCode}
                        </span>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-sm text-slate-600">{t('النظام لم يُرجع متطلبات ناقصة.')}</p>
            )}
          </div>
        )}
      </section>

      <Can permission={TRANSPORT_ORDER_PERMISSIONS.costSummary}>
        <section className="card p-5 space-y-3">
          <h2 className="font-semibold text-slate-800">{t('ملخص التكلفة')}</h2>
          {costLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          ) : costError ? (
            <p className="text-sm text-amber-800">{t('تعذر تحميل ملخص التكلفة')}</p>
          ) : (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <Field
                label={t('سعر العميل')}
                value={formatTransportMoney(cost?.customer_price, cost?.currency_code ?? order.currency_code)}
              />
              <Field
                label={t('تكلفة الناقل')}
                value={formatTransportMoney(cost?.carrier_cost, cost?.currency_code ?? order.currency_code)}
              />
              <Field
                label={t('المصروفات المعتمدة')}
                value={formatTransportMoney(
                  cost?.approved_expenses_total,
                  cost?.currency_code ?? order.currency_code
                )}
              />
              <Field
                label={t('الهامش قبل التكاليف الأخرى')}
                value={formatTransportMoney(
                  cost?.margin_before_other_costs,
                  cost?.currency_code ?? order.currency_code
                )}
              />
            </dl>
          )}
          <p className="text-xs text-slate-500">
            
            {t('ملخص التكلفة للسياق فقط. لا يُستخدم لحساب مبلغ الفاتورة في الواجهة.')}
          </p>
        </section>
      </Can>

      <section className="card p-5 space-y-3">
        <h2 className="font-semibold text-slate-800">{t('حالة الفاتورة')}</h2>
        {!access.canIndexInvoices ? (
          <p className="text-sm text-amber-800">{t('لا توجد صلاحية للبحث عن فاتورة قائمة لهذا الأمر.')}</p>
        ) : invoicesQuery.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
        ) : invoicesQuery.isError ? (
          <p className="text-sm text-amber-800">
            {getErrorMessage(invoicesQuery.error, t('تعذر التحقق من وجود فاتورة'))}
          </p>
        ) : existingInvoice ? (
          <div className="space-y-3">
            <p className="rounded-md border border-navy-100 bg-navy-50 px-3 py-2 text-sm text-navy-900">
              
              {t('صدرت فاتورة لهذا الأمر — لا يمكن إنشاء فاتورة جديدة من الواجهة.')}
            </p>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <Field label={t('رقم الفاتورة')} value={existingInvoice.invoice_number} mono />
              <Field label={t('تاريخ الإصدار')} value={formatInvoiceDate(existingInvoice.issue_date)} />
              <Field
                label={t('المبلغ')}
                value={formatInvoiceMoney(existingInvoice.total, existingInvoice.currency_code)}
              />
              <div>
                <dt className="text-slate-500">{t('الحالة')}</dt>
                <dd className="mt-1">
                  <StatusBadge
                    variant={getClientInvoiceStatusVariant(existingInvoice.status)}
                    label={getClientInvoiceStatusLabel(existingInvoice.status)}
                  />
                </dd>
              </div>
            </dl>
            <ViewClientInvoiceButton invoice={existingInvoice} />
          </div>
        ) : (
          <p className="text-sm text-slate-600">{t('لا توجد فاتورة صادرة لهذا الأمر عبر واجهة فواتير العملاء.')}</p>
        )}
      </section>

      <section className="card p-5 space-y-3">
        <h2 className="font-semibold text-slate-800">{t('إصدار الفاتورة')}</h2>
        {!access.canStoreInvoice ? (
          <p className="text-sm text-amber-800">{t('ليست لديك صلاحية إصدار فاتورة النقل.')}</p>
        ) : existingInvoice ? (
          <p className="text-sm text-slate-600">{t('الفاتورة قائمة — إجراء الإصدار مخفي لمنع التكرار العرضي.')}</p>
        ) : !access.canIndexInvoices ? (
          <p className="text-sm text-amber-800">
            
            {t('لا يمكن عرض إجراء الإصدار قبل التحقق من وجود فاتورة قائمة عبر واجهة فواتير العملاء.')}
          </p>
        ) : !access.canReadBilling ? (
          <p className="text-sm text-amber-800">
            
            {t('لا يمكن عرض إجراء الإصدار بدون قراءة جاهزية الفوترة من النظام.')}
          </p>
        ) : !billingSettled || !invoiceLookupSettled ? (
          <p className="text-sm text-slate-500">{t('جاري التحقق من الجاهزية والفاتورة القائمة...')}</p>
        ) : !ready ? (
          <p className="text-sm text-amber-800">{t('إجراء الإصدار يظهر فقط عندما يقرر النظام أن الأمر جاهز.')}</p>
        ) : (
          <div className="flex items-center gap-3 flex-wrap">
            <Button type="button" className="btn-primary" onClick={() => setConfirmOpen(true)}>
              <FileText className="h-4 w-4" />
              
              {t('إصدار فاتورة النقل')}
            </Button>
            <p className="text-xs text-slate-500">{t('سيُطلب تأكيد قبل الإرسال. المبلغ يحدده النظام.')}</p>
          </div>
        )}
      </section>

      <Can permission={CLIENT_INVOICE_PERMISSIONS.store}>
        <IssueTransportInvoiceDialog
          key={confirmOpen ? `open-${order.id}` : 'closed'}
          order={order}
          clientLabel={clientLabel}
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
        />
      </Can>
    </div>
  )
}

function BackLink() {
  return (
    <Link
      to="/finance/invoicing"
      className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy-700"
    >
      <ChevronLeft className="h-4 w-4" />
      
      {t('فوترة النقل')}
    </Link>
  )
}

function Field({
  label,
  value,
  mono,
}: {
  label: string
  value: string
  mono?: boolean
}) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className={`mt-1 font-medium text-slate-800 ${mono ? 'font-mono' : ''}`} dir={mono ? 'ltr' : undefined}>
        {value}
      </dd>
    </div>
  )
}
