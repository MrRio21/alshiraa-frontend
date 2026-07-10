import { usePrintReceiptStore } from '@/store/printReceiptStore'

/**
 * Mounted once globally (see AppShell). Stays hidden via the `.printable-receipt`
 * CSS rule in index.css, and only becomes visible through the `@media print`
 * override once `usePrintReceiptStore.openReceipt()` is called.
 */
export function PrintableReceipt() {
  const data = usePrintReceiptStore((state) => state.data)

  if (!data) return null

  const dateLabel = data.date ? new Date(data.date).toLocaleString('ar-SA') : '—'
  const totals = (data.financials ?? []).reduce(
    (acc, row) => ({
      storage: acc.storage + row.storage_fees,
      handling: acc.handling + row.handling_fees,
      extra: acc.extra + row.extra_fees,
      total: acc.total + row.total_amount,
    }),
    { storage: 0, handling: 0, extra: 0, total: 0 }
  )
  const money = (v: number) => `${v.toLocaleString('ar-SA')} ر.س`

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
            <div style={{ fontSize: 12, color: '#666' }}>عقد استلام / تسليم بضائع — ساحة التخزين</div>
          </div>
        </div>
        <div style={{ textAlign: 'left', fontSize: 12 }}>
          <div>التاريخ والوقت: {dateLabel}</div>
          <div style={{ fontFamily: 'monospace', fontWeight: 700, marginTop: 4 }} dir="ltr">
            المرجع: {data.reference}
          </div>
        </div>
      </div>

      <table style={{ width: '100%', fontSize: 13, marginBottom: 16, borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td style={{ padding: '4px 0', color: '#666', width: 120 }}>العميل:</td>
            <td style={{ padding: '4px 0', fontWeight: 600 }}>{data.clientName}</td>
            <td style={{ padding: '4px 0', color: '#666', width: 120 }}>الحاوية:</td>
            <td style={{ padding: '4px 0', fontWeight: 600 }}>{data.containerNumber || '—'}</td>
          </tr>
          <tr>
            <td style={{ padding: '4px 0', color: '#666' }}>السائق:</td>
            <td style={{ padding: '4px 0' }}>{data.driverName || '—'}</td>
            <td style={{ padding: '4px 0', color: '#666' }}>هاتف السائق:</td>
            <td style={{ padding: '4px 0' }}>{data.driverPhone || '—'}</td>
          </tr>
          <tr>
            <td style={{ padding: '4px 0', color: '#666' }}>لوحة المركبة:</td>
            <td style={{ padding: '4px 0' }}>{data.vehiclePlate || '—'}</td>
            <td style={{ padding: '4px 0', color: '#666' }}>وصف البضاعة:</td>
            <td style={{ padding: '4px 0' }}>{data.goodsDescription || '—'}</td>
          </tr>
        </tbody>
      </table>

      <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 13 }}>بيانات الطلبيات (Pallets)</div>
      <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse', marginBottom: 16 }}>
        <thead>
          <tr style={{ background: '#f1f5f9' }}>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>رمز الطلبية</th>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>الموقع</th>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>عدد الطرود</th>
            <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>الحالة</th>
          </tr>
        </thead>
        <tbody>
          {data.entries.map((row) => (
            <tr key={row.entry_reference_number}>
              <td style={{ border: '1px solid #ccc', padding: 6 }} dir="ltr">
                {row.entry_reference_number}
              </td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.yard_slot_number || '—'}</td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.packages_count ?? '—'}</td>
              <td style={{ border: '1px solid #ccc', padding: 6 }}>{row.status_label || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {data.financials && data.financials.length > 0 && (
        <>
          <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 13 }}>الجدول المالي</div>
          <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse', marginBottom: 16 }}>
            <thead>
              <tr style={{ background: '#f1f5f9' }}>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>رمز الطلبية</th>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>تخزين</th>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>مناولة</th>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>إضافي</th>
                <th style={{ border: '1px solid #ccc', padding: 6, textAlign: 'right' }}>الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {data.financials.map((row) => (
                <tr key={row.entry_reference_number}>
                  <td style={{ border: '1px solid #ccc', padding: 6 }} dir="ltr">
                    {row.entry_reference_number}
                  </td>
                  <td style={{ border: '1px solid #ccc', padding: 6 }}>{money(row.storage_fees)}</td>
                  <td style={{ border: '1px solid #ccc', padding: 6 }}>{money(row.handling_fees)}</td>
                  <td style={{ border: '1px solid #ccc', padding: 6 }}>{money(row.extra_fees)}</td>
                  <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>
                    {money(row.total_amount)}
                  </td>
                </tr>
              ))}
              <tr style={{ background: '#f8fafc' }}>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>الإجمالي الكلي</td>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{money(totals.storage)}</td>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{money(totals.handling)}</td>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{money(totals.extra)}</td>
                <td style={{ border: '1px solid #ccc', padding: 6, fontWeight: 700 }}>{money(totals.total)}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 56 }}>
        <div style={{ textAlign: 'center', width: '40%' }}>
          <div style={{ borderTop: '1px solid #333', paddingTop: 6 }}>توقيع المستلم / السائق</div>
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
            ختم الشركة
          </div>
        </div>
      </div>
    </div>
  )
}
