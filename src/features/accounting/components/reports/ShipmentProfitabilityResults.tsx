import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Loader2, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { t } from '@/i18n/t'
import { formatAmount } from '../shared/formatAmount'
import { REPORT_EMPTY_CELL, REPORT_HEAD, REPORT_ROW, REPORT_TABLE, REPORT_WRAP } from '../shared/reportStyles'
import { useShipmentProfitability } from '../../hooks/useFinancialReports'
import type { ProfitAmounts, ShipmentProfitabilityReport } from '../../types/financialReport.type'

const money = (value: string | number | null | undefined) => (
  <span dir="ltr" className="font-mono tabular-nums">{formatAmount(value ?? '0')}</span>
)
const loss = (value: string) => (Number(value) < 0 ? 'text-red-600' : '')
const margin = (value: string | null) => (value === null ? '—' : <span dir="ltr">{value}%</span>)

function AmountCells({ row }: { row: ProfitAmounts }) {
  return (
    <>
      <td className="p-2">{money(row.transport_revenue)}</td>
      <td className="p-2">{money(row.services_revenue)}</td>
      <td className="p-2">{money(row.other_revenue)}</td>
      <td className="p-2 font-semibold">{money(row.revenue)}</td>
      <td className="p-2">{money(row.transport_cost)}</td>
      <td className="p-2">{money(row.services_cost)}</td>
      <td className="p-2">{money(row.other_cost)}</td>
      <td className="p-2 font-semibold">{money(row.cost)}</td>
      <td className={cn('p-2 font-semibold', loss(row.profit))}>{money(row.profit)}</td>
      <td className={cn('p-2', loss(row.profit))}>{margin(row.margin)}</td>
    </>
  )
}

/** ربحية الشحنات: one row per shipment, a loss in red; a row opens the shipment's lines. */
export function ShipmentProfitabilityTable({ data }: { data: ShipmentProfitabilityReport }) {
  const [opened, setOpened] = useState<{ id: number; from: string; to: string } | null>(null)
  return (
    <div className="space-y-2" data-testid="profitability-result">
      {data.party ? <p className="text-sm font-semibold text-slate-800">{data.party.name}</p> : null}
      <div className={REPORT_WRAP}>
        <table className={REPORT_TABLE}>
          <thead className={REPORT_HEAD}>
            <tr>
              <th rowSpan={2} className="p-2 text-start">{t('رقم المعاملة')}</th>
              <th rowSpan={2} className="p-2 text-start">{t('البوليصة')}</th>
              <th rowSpan={2} className="p-2 text-start">{t('العميل')}</th>
              <th colSpan={4} className="border-s border-slate-200 p-2 text-center">{t('الإيرادات')}</th>
              <th colSpan={4} className="border-s border-slate-200 p-2 text-center">{t('التكاليف')}</th>
              <th rowSpan={2} className="border-s border-slate-200 p-2 text-start">{t('صافي الربح')}</th>
              <th rowSpan={2} className="p-2 text-start">{t('الهامش')}</th>
            </tr>
            <tr>
              <th className="border-s border-slate-200 p-2 text-start">{t('نقل')}</th>
              <th className="p-2 text-start">{t('خدمات')}</th>
              <th className="p-2 text-start">{t('أخرى')}</th>
              <th className="p-2 text-start">{t('الإجمالي')}</th>
              <th className="border-s border-slate-200 p-2 text-start">{t('نقل')}</th>
              <th className="p-2 text-start">{t('خدمات')}</th>
              <th className="p-2 text-start">{t('أخرى')}</th>
              <th className="p-2 text-start">{t('الإجمالي')}</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.length === 0 ? (
              <tr><td colSpan={13} className={REPORT_EMPTY_CELL}>{t('لا توجد إيرادات أو تكاليف على شحنات في هذه الفترة')}</td></tr>
            ) : data.rows.map((row) => (
              <tr key={row.shipment_id} className={REPORT_ROW}>
                <td className="p-2">
                  <button
                    type="button"
                    className="font-mono text-navy-700 hover:underline"
                    onClick={() => setOpened({ id: row.shipment_id, from: data.from, to: data.to })}
                  >
                    {row.transaction_number ?? '—'}
                  </button>
                </td>
                <td className="p-2 font-mono">{row.bl_number ?? '—'}</td>
                <td className="p-2">{row.client ?? '—'}</td>
                <AmountCells row={row} />
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 bg-slate-100 font-semibold">
            <tr className="border-t border-slate-200">
              <td colSpan={3} className="p-2">{t('الإجمالي')}</td>
              <AmountCells row={data.totals} />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-slate-500">{t('المبالغ بدون ضريبة القيمة المضافة، ومن القيود المرحّلة في الفترة. اضغط على رقم المعاملة لعرض تفاصيل الشحنة.')}</p>
      {opened ? <ShipmentProfitDialog shipmentId={opened.id} period={{ from: opened.from, to: opened.to }} onClose={() => setOpened(null)} /> : null}
    </div>
  )
}

/** One shipment's revenue and cost lines with their documents (no journal entry numbers). */
export function ShipmentProfitDialog({ shipmentId, period, onClose }: { shipmentId: number; period?: { from?: string; to?: string }; onClose: () => void }) {
  const { data, isLoading } = useShipmentProfitability(shipmentId, period)
  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t('ربحية الشحنة')} <span dir="ltr" className="font-mono">{data?.shipment.transaction_number}</span></DialogTitle>
          <DialogDescription>
            {period?.from ? `${t('من')} ${formatDate(period.from)} ${t('إلى')} ${formatDate(period.to)}` : t('حتى اليوم')}
          </DialogDescription>
        </DialogHeader>
        {isLoading || !data ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
        ) : (
          <div className="max-h-[60vh] overflow-auto">
            <table className={REPORT_TABLE} data-testid="profit-lines">
              <thead className={REPORT_HEAD}>
                <tr>
                  <th className="p-2 text-start">{t('التاريخ')}</th>
                  <th className="p-2 text-start">{t('المستند')}</th>
                  <th className="p-2 text-start">{t('الحساب')}</th>
                  <th className="p-2 text-start">{t('البيان')}</th>
                  <th className="p-2 text-start">{t('إيراد')}</th>
                  <th className="p-2 text-start">{t('تكلفة')}</th>
                </tr>
              </thead>
              <tbody>
                {data.lines.map((line, index) => (
                  <tr key={index} className={REPORT_ROW}>
                    <td className="p-2" dir="ltr">{formatDate(line.date)}</td>
                    <td className="p-2">{line.document} {line.number ? <span className="font-mono text-slate-500">{line.number}</span> : null}</td>
                    <td className="p-2">{line.account.name} <span className="text-slate-400">· {line.account.code}</span></td>
                    <td className="p-2">{line.description ?? '—'}</td>
                    <td className="p-2">{line.revenue !== null ? money(line.revenue) : ''}</td>
                    <td className="p-2">{line.cost !== null ? money(line.cost) : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="sticky bottom-0 bg-slate-100 font-semibold">
                <tr>
                  <td colSpan={4} className="p-2">{t('صافي الربح')}: <span className={loss(data.profit)}>{money(data.profit)}</span></td>
                  <td className="p-2">{money(data.revenue)}</td>
                  <td className="p-2">{money(data.cost)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** On the shipment's accounting page: revenue, cost and profit to date, with the lines on demand. */
export function ShipmentProfitCard({ shipmentId }: { shipmentId: number }) {
  const { data, isLoading } = useShipmentProfitability(shipmentId)
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-6 rounded-xl border border-slate-200 bg-white p-4" data-testid="shipment-profit-card">
      <div className="flex items-center gap-2 font-semibold text-slate-800">
        <TrendingUp className="h-5 w-5 text-slate-500" />
        {t('ربحية الشحنة حتى اليوم')}
      </div>
      {isLoading || !data ? (
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      ) : (
        <>
          <div className="text-sm"><span className="text-slate-500">{t('الإيرادات')}:</span> {money(data.revenue)}</div>
          <div className="text-sm"><span className="text-slate-500">{t('التكاليف')}:</span> {money(data.cost)}</div>
          <div className={cn('text-sm font-semibold', loss(data.profit))}><span className="font-normal text-slate-500">{t('صافي الربح')}:</span> {money(data.profit)}</div>
          <div className="text-sm"><span className="text-slate-500">{t('الهامش')}:</span> {margin(data.margin)}</div>
          <Button type="button" variant="outline" size="sm" className="ms-auto" onClick={() => setOpen(true)}>{t('التفاصيل')}</Button>
        </>
      )}
      {open ? <ShipmentProfitDialog shipmentId={shipmentId} onClose={() => setOpen(false)} /> : null}
    </div>
  )
}
