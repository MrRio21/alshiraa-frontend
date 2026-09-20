import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import type { ReviewInvoicePreview } from '../utils/invoiceFeeReview'
import { t } from '@/i18n/t'

function invoiceTypeTitles(invoiceType?: number | string | null): { ar: string; en: string } {
  const n = Number(invoiceType)
  if (n === 1) {
    return { ar: t('فاتورة ضريبية مبسطة'), en: 'Simplified Tax Invoice' }
  }
  if (n === 2) {
    return { ar: t('فاتورة أولية'), en: 'Proforma Invoice' }
  }
  return { ar: t('فاتورة ضريبية'), en: 'Tax Invoice' }
}

export function InvoiceDraftPreview({
  preview,
  companyName,
  companyNameEn,
  companyTaxNumber,
  companyCr,
  companyAddress,
  companyPhone,
  clientName,
  clientTaxNumber,
  subClientName,
  transactionNumber,
  blNumber,
  issueDate,
  dueDate,
  notes,
  invoiceType,
}: {
  preview: ReviewInvoicePreview
  companyName?: string | null
  companyNameEn?: string | null
  companyTaxNumber?: string | null
  companyCr?: string | null
  companyAddress?: string | null
  companyPhone?: string | null
  clientName?: string | null
  clientTaxNumber?: string | null
  subClientName?: string | null
  transactionNumber?: string | null
  blNumber?: string | null
  issueDate?: string | null
  dueDate?: string | null
  notes?: string | null
  invoiceType?: number | string | null
}) {
  const titles = invoiceTypeTitles(invoiceType)
  const seller = companyName?.trim() || t('الشركة')
  const buyer = clientName?.trim() || '—'
  const subClient = subClientName?.trim()
  const isProforma = Number(invoiceType) === 2

  return (
    <section
      className="overflow-hidden rounded-xl border border-emerald-800/30 bg-white shadow-sm"
      data-testid="invoice-draft-preview"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-emerald-800/20 bg-[#006C35] px-5 py-4 text-white">
        <div>
          <p className="text-xs text-emerald-100/80">
            {t('مسودة')} — {t('قبل الإصدار')}
          </p>
          <p className="mt-1 text-lg font-bold">{seller}</p>
          {companyNameEn?.trim() && companyNameEn.trim() !== seller ? (
            <p className="text-sm text-emerald-50">{companyNameEn.trim()}</p>
          ) : null}
          {companyAddress?.trim() ? (
            <p className="mt-1 text-xs text-emerald-100/80">{companyAddress.trim()}</p>
          ) : null}
          {companyPhone?.trim() ? (
            <p className="text-xs text-emerald-100/80" dir="ltr">
              {companyPhone.trim()}
            </p>
          ) : null}
        </div>
        <div className="min-w-[180px] rounded-md bg-white/10 px-4 py-3 text-center">
          <p className="text-lg font-bold leading-tight">{titles.ar}</p>
          <p className="text-xs text-emerald-50">{titles.en}</p>
          <p className="mt-2 text-[11px] text-emerald-100/80">
            {t('المملكة العربية السعودية')}
            <br />
            Kingdom of Saudi Arabia
          </p>
        </div>
      </div>

      <div className="space-y-4 p-5 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-emerald-800">{t('المبلغ بالريال السعودي')}</p>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
            {t('لم تُصدر بعد')}
          </span>
        </div>

        <dl className="grid gap-2 rounded-md border border-slate-100 bg-slate-50 px-3 py-2 sm:grid-cols-2">
          <PreviewMeta label={t('رقم الفاتورة')} value={t('يُصدر بعد التأكيد')} />
          <PreviewMeta label={t('تاريخ الإصدار')} value={issueDate} />
          <PreviewMeta label={t('تاريخ الاستحقاق')} value={dueDate || '—'} />
          <PreviewMeta label={`${t('العملة')} / Currency`} value="SAR" />
        </dl>

        <div className="grid gap-3 sm:grid-cols-2">
          <PartyBox
            title={`${t('البائع')} / Seller`}
            name={seller}
            rows={[
              companyTaxNumber ? `${t('الرقم الضريبي')} / VAT: ${companyTaxNumber}` : null,
              companyCr ? `${t('السجل التجاري')} / CR: ${companyCr}` : null,
              companyAddress?.trim() || null,
            ]}
          />
          <PartyBox
            title={`${t('المشتري')} / Buyer`}
            name={buyer}
            rows={[
              subClient ? `${t('العميل الفرعي')}: ${subClient}` : null,
              clientTaxNumber ? `${t('الرقم الضريبي')} / VAT: ${clientTaxNumber}` : null,
              transactionNumber ? `${t('رقم المعاملة')}: ${transactionNumber}` : null,
              blNumber ? `${t('رقم البوليصة')}: ${blNumber}` : null,
            ]}
          />
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-800">{t('بنود الفاتورة')}</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[#006C35] text-white">
                  <th className="border border-emerald-800 px-2 py-1.5 text-start font-medium">#</th>
                  <th className="border border-emerald-800 px-2 py-1.5 text-start font-medium">{t('البند')}</th>
                  <th className="border border-emerald-800 px-2 py-1.5 text-end font-medium">{t('الكمية')}</th>
                  <th className="border border-emerald-800 px-2 py-1.5 text-end font-medium">
                    {t('غير شامل الضريبة')}
                  </th>
                  <th className="border border-emerald-800 px-2 py-1.5 text-end font-medium">
                    {t('نسبة الضريبة %')}
                  </th>
                  <th className="border border-emerald-800 px-2 py-1.5 text-end font-medium">{t('الضريبة')}</th>
                  <th className="border border-emerald-800 px-2 py-1.5 text-end font-medium">{t('شامل الضريبة')}</th>
                </tr>
              </thead>
              <tbody>
                {preview.lines.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-slate-200 px-2 py-4 text-center text-slate-500">
                      {t('لا توجد بنود بعد. أدخل الرسوم أعلاه لمعاينة الفاتورة.')}
                    </td>
                  </tr>
                ) : (
                  preview.lines.map((line, index) => (
                    <tr key={line.key}>
                      <td className="border border-slate-200 px-2 py-1.5">{index + 1}</td>
                      <td className="border border-slate-200 px-2 py-1.5">
                        <div>{t(line.name)}</div>
                        <div className="text-[11px] text-slate-500">
                          {line.kind === 'reimbursement' ? t('رسوم مستردة') : t('خدمة')}
                        </div>
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-end" dir="ltr">
                        1
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-end" dir="ltr">
                        {formatInvoiceMoney(line.amount)}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-end" dir="ltr">
                        {line.kind === 'service' && preview.taxRate > 0
                          ? `${preview.taxRate.toFixed(2)}%`
                          : '0.00%'}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-end" dir="ltr">
                        {formatInvoiceMoney(line.tax)}
                      </td>
                      <td className="border border-slate-200 px-2 py-1.5 text-end font-medium" dir="ltr">
                        {formatInvoiceMoney(line.amount + line.tax)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={6} className="border border-slate-200 px-2 py-1.5 text-slate-600">
                    {t('إجمالي الخدمات')}
                  </td>
                  <td className="border border-slate-200 px-2 py-1.5 text-end" dir="ltr">
                    {formatInvoiceMoney(preview.subtotalService)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={6} className="border border-slate-200 px-2 py-1.5 text-slate-600">
                    {t('إجمالي الرسوم المستردة')}
                  </td>
                  <td className="border border-slate-200 px-2 py-1.5 text-end" dir="ltr">
                    {formatInvoiceMoney(preview.subtotalReimbursement)}
                  </td>
                </tr>
                <tr>
                  <td colSpan={6} className="border border-slate-200 px-2 py-1.5 text-slate-600">
                    {t('ضريبة القيمة المضافة')} ({preview.taxRate.toFixed(2)}%)
                  </td>
                  <td className="border border-slate-200 px-2 py-1.5 text-end" dir="ltr">
                    {formatInvoiceMoney(preview.taxAmount)}
                  </td>
                </tr>
                <tr className="bg-emerald-50 font-bold">
                  <td colSpan={6} className="border border-slate-200 px-2 py-2">
                    {t('إجمالي الفاتورة')}
                  </td>
                  <td className="border border-slate-200 px-2 py-2 text-end" dir="ltr">
                    {formatInvoiceMoney(preview.total, 'SAR')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {!isProforma ? (
          <div className="flex items-start gap-3 rounded-md border border-dashed border-emerald-300 bg-emerald-50/60 px-3 py-2 text-xs text-emerald-900">
            <div className="grid h-16 w-16 shrink-0 place-items-center border border-emerald-200 bg-white text-[10px] leading-tight text-emerald-700">
              QR
            </div>
            <p>{t('رمز الاستجابة السريعة يُطبع على الفاتورة الصادرة')}</p>
          </div>
        ) : null}

        {notes?.trim() ? (
          <p className="text-xs text-slate-500">
            {t('ملاحظات')}: {notes.trim()}
          </p>
        ) : null}
        <p className="text-xs text-slate-400">
          {t('هذه معاينة للنموذج قبل الإصدار. رقم الفاتورة يُنشأ عند التأكيد.')}
        </p>
      </div>
    </section>
  )
}

function PartyBox({
  title,
  name,
  rows,
}: {
  title: string
  name: string
  rows: Array<string | null>
}) {
  return (
    <div className="overflow-hidden rounded-md border border-emerald-800/40">
      <div className="bg-[#006C35] px-3 py-1.5 text-xs font-semibold text-white">{title}</div>
      <div className="space-y-1 px-3 py-2">
        <p className="font-semibold text-slate-900">{name}</p>
        {rows.filter(Boolean).map((row) => (
          <p key={row} className="text-xs text-slate-600" dir="auto">
            {row}
          </p>
        ))}
      </div>
    </div>
  )
}

function PreviewMeta({
  label,
  value,
  mono,
}: {
  label: string
  value?: string | null
  mono?: boolean
}) {
  return (
    <div>
      <dt className="text-[11px] text-slate-500">{label}</dt>
      <dd className={`font-medium text-slate-800 ${mono ? 'font-mono' : ''}`} dir={mono ? 'ltr' : undefined}>
        {value?.trim() || '—'}
      </dd>
    </div>
  )
}
