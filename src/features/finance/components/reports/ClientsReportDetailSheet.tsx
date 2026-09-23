import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { FINANCE_PERMISSIONS } from '../../constants/finance.constants'
import { useClientStatement } from '../../hooks/useFinancialReports'
import { formatFinancePartyName, formatInvoiceMoney } from '../../utils/clientInvoiceDisplay'
import { FinanceQueryError } from '../FinanceQueryError'
import { moneyCell, ReportTable } from './ReportTable'
import type { ClientsReportRow } from '../../types/financialReport.type'
import { t } from '@/i18n/t'

interface Props {
  client: ClientsReportRow | null
  open: boolean
  onOpenChange: (open: boolean) => void
  fromDate?: string
  toDate?: string
}

function DetailStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900" dir="ltr">
        {value}
      </p>
    </div>
  )
}

export function ClientsReportDetailSheet({
  client,
  open,
  onOpenChange,
  fromDate,
  toDate,
}: Props) {
  const [showJournal, setShowJournal] = useState(false)
  const statementQuery = useClientStatement(
    client?.id,
    { from_date: fromDate, to_date: toDate },
    open && showJournal && client != null
  )

  const journalRows = (statementQuery.data?.entries ?? []).map((entry) => ({
    date: entry.date ?? '—',
    number: entry.entry_number ?? '—',
    description: entry.description ?? '—',
    debit: moneyCell(entry.debit),
    credit: moneyCell(entry.credit),
    balance: moneyCell(entry.balance),
  }))

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setShowJournal(false)
        onOpenChange(next)
      }}
    >
      <SheetContent
        side="left"
        className={`w-full overflow-y-auto p-0 ${showJournal ? 'max-w-3xl' : 'max-w-md'}`}
      >
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
          <SheetHeader className="space-y-1 text-start">
            <SheetTitle className="text-lg">{t('تفاصيل العميل')}</SheetTitle>
            <p className="text-sm text-slate-600">
              {client ? formatFinancePartyName(client) : '—'}
              {client?.code ? (
                <span className="ms-2 text-slate-400" dir="ltr">
                  ({client.code})
                </span>
              ) : null}
            </p>
          </SheetHeader>
        </div>

        {client ? (
          <div className="space-y-3 p-5">
            <DetailStat
              label={t('إجمالي الدخل')}
              value={formatInvoiceMoney(client.total_income)}
            />
            <DetailStat
              label={t('إجمالي الرسوم المستردة المسددة')}
              value={formatInvoiceMoney(client.total_returned_fees_paid)}
            />
            <DetailStat
              label={t('إجمالي غير المسدد (المتبقي)')}
              value={formatInvoiceMoney(client.total_unpaid ?? client.remaining_balance)}
            />
            <DetailStat
              label={t('الإجمالي الكلي')}
              value={formatInvoiceMoney(client.total_everything)}
            />
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {t('فواتير بمتبقي:')}{' '}
              <span className="font-semibold text-slate-900" dir="ltr">
                {client.remaining_count ?? 0}
              </span>
            </div>

            <Can permission={FINANCE_PERMISSIONS.reportClientStatement}>
              <button
                type="button"
                className="btn-secondary w-full"
                onClick={() => setShowJournal((prev) => !prev)}
              >
                {showJournal ? t('إخفاء حركات القيود') : t('عرض حركات القيود')}
              </button>
            </Can>

            {showJournal ? (
              <div className="space-y-3 pt-1">
                {statementQuery.isError ? (
                  <FinanceQueryError
                    error={statementQuery.error}
                    forbiddenMessage={t('ليس لديك صلاحية لعرض كشف العميل')}
                    errorMessage={t('تعذر تحميل حركات القيود')}
                    onRetry={() => statementQuery.refetch()}
                  />
                ) : statementQuery.isLoading ? (
                  <div className="flex h-28 items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>
                        {t('رصيد أول المدة:')}{' '}
                        <span dir="ltr" className="font-mono font-semibold text-slate-900">
                          {formatInvoiceMoney(statementQuery.data?.opening_balance)}
                        </span>
                      </span>
                      <span>
                        {t('رصيد آخر المدة:')}{' '}
                        <span dir="ltr" className="font-mono font-semibold text-slate-900">
                          {formatInvoiceMoney(statementQuery.data?.closing_balance)}
                        </span>
                      </span>
                    </div>
                    <ReportTable
                      title={t('حركات القيود')}
                      columns={[
                        { key: 'date', header: t('التاريخ') },
                        { key: 'number', header: t('رقم القيد') },
                        { key: 'description', header: t('البيان') },
                        { key: 'debit', header: t('مدين'), align: 'end', money: true },
                        { key: 'credit', header: t('دائن'), align: 'end', money: true },
                        { key: 'balance', header: t('الرصيد'), align: 'end', money: true },
                      ]}
                      rows={journalRows}
                      emptyMessage={t('لا توجد حركات في هذه الفترة')}
                      maxHeightClassName="max-h-[min(48vh,28rem)]"
                    />
                  </>
                )}
              </div>
            ) : null}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
