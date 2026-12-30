import { formatDate } from '@/lib/formatDate'
import { DateInput } from '@/components/ui/date-input'
import { useMemo, useState } from 'react'
import { formatAmount } from '../shared/formatAmount'
import { today } from '../expenses/expenseFormUtils'
import { Link } from 'react-router-dom'
import { CalendarCheck, Loader2, Printer, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { EmptyState } from '@/components/shared/EmptyState'

import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { localizedName } from '@/i18n/locale'
import { usePayPayroll, usePayrollPreview, usePayrollRuns } from '../../hooks/usePayroll'
import { printRun, printSlip } from '../vouchers/printPdf'
import { VOUCHER_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { useYardAccountingOptions, useYardChoice } from '../../hooks/useYardAccounting'
import { CashAccountField, YardField } from '../yard-accounts/YardFields'

function thisMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

const SOURCE_LABELS = { both: 'المرتب والردود', salary: 'المرتب فقط', allowance: 'الردود فقط' } as const

/** مسير المرتبات: the month's pay of every employee from HR; pay all or some at once, one voucher each. The yards pay their own, one yard at a time. */
export function PayrollPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const yards = side === 'yards'
  const [yardId, setYardId] = useYardChoice(yards)
  const { data: options } = useYardAccountingOptions(yards)
  const [month, setMonth] = useState(thisMonth())
  const [selected, setSelected] = useState<number[]>([])
  const [voucherDate, setVoucherDate] = useState(today())
  const [cashAccountId, setCashAccountId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { data, isLoading } = usePayrollPreview(month, side, yardId)
  const pay = usePayPayroll(side)

  const lines = useMemo(() => data?.lines ?? [], [data])
  const payable = useMemo(() => lines.filter((line) => line.payable), [lines])
  const chosen = payable.filter((line) => selected.includes(line.employee_id))
  const chosenTotal = chosen.reduce((sum, line) => sum + Number(line.net), 0)
  const allChosen = payable.length > 0 && chosen.length === payable.length

  /** Opens here only when this side (and yard) paid it. */
  const paidHere = (voucher: { yard_id?: number | null }) => (voucher.yard_id ?? null) === (yards ? yardId : null)

  const toggle = (employeeId: number) =>
    setSelected((current) => (current.includes(employeeId) ? current.filter((id) => id !== employeeId) : [...current, employeeId]))

  const submit = () => {
    if (chosen.length === 0) return setError(t('اختر موظفاً واحداً على الأقل'))
    if (!cashAccountId) return setError(t('اختر الخزينة أو البنك أو المحفظة'))
    setError(null)
    if (!confirm(`${t('صرف مرتبات')} ${chosen.length} ${t('موظف بإجمالي')} ${formatAmount(String(chosenTotal))}؟`)) return
    pay.mutate(
      { ...(yards ? { yard_id: yardId as number } : {}), month, voucher_date: voucherDate, cash_account_id: cashAccountId, employee_ids: chosen.map((line) => line.employee_id) },
      { onSuccess: () => setSelected([]) },
    )
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{yards ? t('رواتب موظفي الساحات') : t('مسير المرتبات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {yards ? t('رواتب موظفي الساحة من الموارد البشرية، وتُصرف من خزن الساحات وبنوكها وتُحسب على مصروفاتها.') : t('تُحسب الأرقام من الموارد البشرية. لكل موظف سند صرف مستقل، ويمكنك الصرف للجميع أو لموظفين محددين.')}
          </p>
          {data && !yards ? (
            <p className="mt-1 text-xs text-slate-500">
              {t('رد السائق:')} {data.allowance_with_salary ? t('مع المرتب') : t('منفصل')} · {t('خصم السلف من:')} {t(SOURCE_LABELS[data.deduction_source])}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-end gap-3">
        {yards && (options?.yards.length ?? 0) > 1 ? (
          <div className="w-full sm:w-56">
            <YardField id="payroll-yard" value={yardId} onChange={(id) => { setYardId(id); setSelected([]) }} />
          </div>
        ) : null}
        {yards && options?.yards.length === 1 ? <p className="pb-2 text-sm font-medium text-slate-700">{localizedName(options.yards[0])}</p> : null}
        <div className="flex flex-col gap-2">
          <Label htmlFor="payroll-month">{t('الشهر')}</Label>
          <input
            id="payroll-month"
            type="month"
            dir="ltr"
            className="input w-[170px]"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value)
              setSelected([])
            }}
          />
        </div>
        </div>
      </div>

      {data?.paid_by_yards ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800" data-testid="paid-by-yards">
          {t('عدد موظفي الساحات الذين لم تُصرف رواتبهم')}: {data.paid_by_yards}. {t('تُصرف رواتبهم من «رواتب الموظفين» في حسابات الساحات.')}
        </p>
      ) : null}

      <PayrollRuns month={month} side={side} yardId={yardId} />

      <RegisterTable
        columns={[
          {
            key: 'select',
            label: (
              <input
                type="checkbox"
                aria-label={t('تحديد الكل')}
                checked={allChosen}
                disabled={payable.length === 0}
                onChange={() => setSelected(allChosen ? [] : payable.map((line) => line.employee_id))}
              />
            ),
          },
          { key: 'employee', label: t('الموظف') },
          { key: 'basic', label: t('الأساسي') },
          { key: 'additions', label: t('إضافات') },
          { key: 'deductions', label: t('خصومات') },
          { key: 'allowance', label: t('رد السائق') },
          { key: 'advance', label: t('قسط السلفة') },
          { key: 'net', label: t('الصافي') },
          { key: 'status', label: t('الحالة') },
        ]}
      >
        {isLoading ? (
          <RegisterSkeleton cols={9} />
        ) : lines.length === 0 ? (
          <EmptyState title={t('لا توجد مرتبات مستحقة عن هذا الشهر')} icon={CalendarCheck} colSpan={9} />
        ) : (
          lines.map((line) => (
            <RegisterRow key={line.employee_id}>
              <RegisterCell>
                <input
                  type="checkbox"
                  aria-label={line.name}
                  checked={selected.includes(line.employee_id)}
                  disabled={!line.payable}
                  onChange={() => toggle(line.employee_id)}
                />
              </RegisterCell>
              <RegisterCell>
                <p className="text-sm font-medium text-slate-800">{line.name}</p>
                <p className="font-mono text-xs text-slate-500" dir="ltr">{line.employee_number}</p>
              </RegisterCell>
              <RegisterCell><Money value={line.basic} /></RegisterCell>
              <RegisterCell><Money value={line.additions} tone="text-emerald-700" /></RegisterCell>
              <RegisterCell><Money value={line.deductions} tone="text-red-600" /></RegisterCell>
              <RegisterCell><Money value={line.allowance} tone="text-emerald-700" /></RegisterCell>
              <RegisterCell>
                <Money value={line.advance_deduction} tone="text-amber-700" />
                {Number(line.advance_carried) > 0 ? (
                  <p className="text-xs text-amber-700">{t('يُرحَّل')} <span dir="ltr" className="font-mono">{formatAmount(line.advance_carried)}</span></p>
                ) : null}
              </RegisterCell>
              <RegisterCell><Money value={line.net} tone="font-bold text-slate-800" /></RegisterCell>
              <RegisterCell actions>
                {line.paid_voucher ? (
                  <span className="inline-flex items-center gap-1">
                    {paidHere(line.paid_voucher) ? (
                      <Link to={`${VOUCHER_SIDES[side].path}/${line.paid_voucher.id}`} className="font-mono text-xs text-sky-700 hover:underline" dir="ltr">
                        {line.paid_voucher.number}
                      </Link>
                    ) : (
                      <span className="font-mono text-xs text-slate-600" dir="ltr" title={t('صُرف من حسابات الجهة الأخرى')}>{line.paid_voucher.number}</span>
                    )}
                    {paidHere(line.paid_voucher) ? <button
                      type="button"
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      onClick={() => void printSlip((line.paid_voucher as { id: number }).id, side)}
                      aria-label={`${t('طباعة القسيمة')} ${line.paid_voucher.number}`}
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button> : null}
                  </span>
                ) : line.missing_contract ? (
                  <span className="text-xs font-medium text-red-600" data-testid={`no-contract-${line.employee_id}`}>{t('لا يوجد عقد ساري')}</span>
                ) : line.payable ? (
                  <span className="text-xs text-slate-500">{t('مستحق')}</span>
                ) : (
                  <span className="text-xs text-slate-400">{t('لا يوجد صافي')}</span>
                )}
              </RegisterCell>
            </RegisterRow>
          ))
        )}
      </RegisterTable>

      {payable.length > 0 ? (
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="payroll-date">{t('تاريخ الصرف')}</Label>
              <DateInput id="payroll-date" type="date" max={today()} className="input w-full" value={voucherDate} onChange={(event) => setVoucherDate(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="payroll-cash">{t('دُفع من')}</Label>
              <CashAccountField side={side} yardId={yardId} id="payroll-cash" value={cashAccountId} onChange={setCashAccountId} />
            </div>
            <div className="space-y-1">
              <p className="text-sm text-slate-500">{t('المحدد')}: {chosen.length} / {payable.length}</p>
              <p className="font-mono text-lg font-bold text-slate-800" dir="ltr">{formatAmount(String(chosenTotal))}</p>
            </div>
          </div>
          {error ? <p className="text-sm text-red-500">{error}</p> : null}
          <div className="flex justify-end">
            <Button type="button" onClick={submit} disabled={pay.isPending || chosen.length === 0}>
              {pay.isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : <Wallet className="ms-2 h-4 w-4" />}
              {t('صرف المحدد')}
            </Button>
          </div>
        </div>
      ) : null}
    </TransportListPageLayout>
  )
}

function Money({ value, tone }: { value: string; tone?: string }) {
  return (
    <span dir="ltr" className={cn('font-mono text-sm', Number(value) === 0 ? 'text-slate-400' : tone)}>
      {formatAmount(value)}
    </span>
  )
}

/** The month's runs (paid together): print one summary sheet, or every slip. */
function PayrollRuns({ month, side, yardId }: { month: string; side: InvoiceSide; yardId: number | null }) {
  const { data: runs = [] } = usePayrollRuns(month, side, yardId)
  if (runs.length === 0) return null

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4" data-testid="payroll-runs">
      <h2 className="mb-2 text-sm font-bold text-slate-700">{t('دفعات الشهر')}</h2>
      <ul className="divide-y divide-slate-100">
        {runs.map((run) => (
          <li key={run.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="flex items-center gap-3">
              <span className="font-mono font-semibold text-slate-800">{run.number}</span>
              <span dir="ltr" className="font-mono text-xs text-slate-500">{formatDate(run.voucher_date)}</span>
              <span className="text-xs text-slate-500">{run.vouchers_count} {t('موظف')}</span>
              <span dir="ltr" className="font-mono font-semibold">{formatAmount(run.total)}</span>
            </span>
            <span className="flex gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => void printRun(run.id, 'summary', side)}>
                <Printer className="ms-1 h-4 w-4" />
                {t('طباعة مجمعة')}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => void printRun(run.id, 'detailed', side)}>
                <Printer className="ms-1 h-4 w-4" />
                {t('طباعة تفصيلي')}
              </Button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
