import { usePrintReceiptStore } from '@/store/printReceiptStore'
import type { ReceiptEntryLine, ReceiptFinancialLine } from '@/features/yards/types/receipt.type'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

/**
 * Mounted once globally (see AppShell). Stays hidden via the `.printable-receipt`
 * CSS rule in index.css, and only becomes visible through the `@media print`
 * override once `usePrintReceiptStore.openReceipt()` is called.
 */
export function PrintableReceipt() {
  const data = usePrintReceiptStore((state) => state.data)

  if (!data) return null

  const dateLabel = data.date ? new Date(data.date).toLocaleString(getDateLocale()) : '—'
  const entryRows: ReceiptEntryLine[] =
    data.entries ??
    data.batches?.flatMap((batch) => batch.entries) ??
    []
  const totals = (data.financials ?? []).reduce(
    (acc: { storage: number; services: number; total: number }, row: ReceiptFinancialLine) => ({
      storage: acc.storage + (row.storage_amount ?? 0),
      services: acc.services + (row.services_amount ?? 0),
      total: acc.total + (row.total_amount ?? 0),
    }),
    { storage: 0, services: 0, total: 0 }
  )
  const money = (v: number) => `${v.toLocaleString(getDateLocale())} ر.س`

  return (
    <div className="printable-receipt" dir="rtl">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '2px solid #1B4F9C', paddingBottom: 16, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 10,
              background: '#1B4F9C',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 20,
            }}
          >
            GSL
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Global Sail Logistics</div>
            <div style={{ fontSize: 12, color: '#666' }}>{t('عقد استلام / تسليم بضائع — ساحة التخزين')}</div>
          </div>
        </div>
        <div style={{ textAlign: 'left', fontSize: 12 }}>
          <div>{t('التاريخ والوقت:')} {dateLabel}</div>
          <div style={{ fontFamily: 'monospace', fontWeight: 700, marginTop: 4 }} dir="ltr">
            
            {t('المرجع:')} {data.displayReference}
          </div>
        </div>
      </div>

      <table style={{ width: '100%', fontSize: 13, marginBottom: 16, borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td style={{ padding: '4px 0', color: '#666', width: 120 }}>{t('العميل:')}</td>
            <td style={{ padding: '4px 0', fontWeight: 600 }}>{data.clientName || '—'}</td>
            <td style={{ padding: '4px 0', color: '#666', width: 120 }}>{t('الحاوية:')}</td>
            <td style={{ padding: '4px 0', fontWeight: 600 }}>{data.containerNumber || '—'}</td>
          </tr>
          <tr>
            <td style={{ padding: '4px 0', color: '#666' }}>{t('السائق:')}</td>
            <td style={{ padding: '4px 0' }}>{data.driverName || '—'}</td>
            <td style={{ padding: '4px 0', color: '#666' }}>{t('هاتف السائق:')}</td>
            <td style={{ padding: '4px 0' }}>{data.driverPhone || '—'}</td>
          </tr>
          <tr>
            <td style={{ padding: '4px 0', color: '#666' }}>{t('لوحة المركبة:')}</td>
            <td style={{ padding: '4px 0' }}>{data.vehiclePlate || '—'}</td>
            <td style={{ padding: '4px 0', color: '#666' }}>{t('وصف البضاعة:')}</td>
            <td style={{ padding: '4px 0' }}>{data.goodsDescription || '—'}</td>
          </tr>
        </tbody>
      </table>

      <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 13 }}>{t('بيانات السجلات')}</div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse', marginBottom: 16 }}>
        <thead>
          <tr style={{ background: '#f1f5f9' }}>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('رقم السجل')}</th>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('الموقع')}</th>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('عدد الطرود')}</th>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('الحالة')}</th>
          </tr>
        </thead>
        <tbody>
          {entryRows.map((row) => (
            <tr key={row.entry_number}>
              <td style={{ border: '1px solid #ccc', padding: 6 }} dir="ltr">
                {row.entry_number}
              </td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.yard_slot_code || '—'}</td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.packages_count ?? '—'}</td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.status_label || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {data.financials && data.financials.length > 0 && (
        <>
          <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 13 }}>{t('الجدول المالي')}</div>
          <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse', marginBottom: 16 }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('رقم السجل')}</th>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('تخزين')}</th>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('خدمات')}</th>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>{t('الإجمالي')}</th>
              </tr>
            </thead>
            <tbody>
              {data.financials.map((row) => (
                <tr key={row.entry_number}>
                  <td style={{ border: '1px solid #ccc', padding: 6 }} dir="ltr">
                    {row.entry_number}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: 6 }}>{money(row.storage_amount ?? 0)}</td>
                  <td style={{ border: '1px solid #ccc', padding: 6 }}>{money(row.services_amount ?? 0)}</td>
                  <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>
                    {money(row.total_amount ?? 0)}
                  </td>
                </tr>
              ))}
              <tr style={{ background: '#f8fafc' }}>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{t('الإجمالي الكلي')}</td>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{money(totals.storage)}</td>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{money(totals.services)}</td>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{money(totals.total)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 56 }}>
        <div style={{ textAlign: 'center', width: '40%' }}>
          <div style={{ borderTop: '1px solid #333', paddingTop: 6 }}>{t('توقيع المستلم / السائق')}</div>
        </div>
        <div style={{ textAlign: 'center', width: '40%' }}>
          <div
            style={{
              border: '1px dashed #999',
              borderRadius: 8,
              height: 70,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#999',
              fontSize: 12,
            }}
          >
            
            {t('ختم الشركة')}
          </div>
        </div>
      </div>
    </div>
  )
}
