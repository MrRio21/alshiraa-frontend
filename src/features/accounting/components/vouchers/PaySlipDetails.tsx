
import { formatDate } from '@/lib/formatDate'
import { t } from '@/i18n/t'
import { formatAmount } from '../shared/formatAmount'
import type { PaySlip } from '../../types/paySlip.type'

const TH = 'border-b border-slate-200 bg-slate-50 px-3 py-2 text-start text-xs font-semibold text-slate-600'
const TD = 'border-b border-slate-100 px-3 py-2 text-sm text-slate-700'

function Money({ value, sign }: { value: string; sign?: '+' | '−' }) {
  return (
    <span dir="ltr" className="font-mono">
      {sign ? `${sign} ` : ''}
      {formatAmount(value)}
    </span>
  )
}

function DateCell({ value }: { value: string | null }) {
  return <span dir="ltr" className="font-mono text-xs">{formatDate(value)}</span>
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-navy-700">{title}</h3>
      <div className="overflow-x-auto rounded-lg border border-slate-200">{children}</div>
    </div>
  )
}

function TotalRow({ label, value, span, sign }: { label: string; value: string; span: number; sign?: '+' | '−' }) {
  return (
    <tr className="bg-slate-50 font-semibold">
      <td className={TD} colSpan={span}>{label}</td>
      <td className={TD}><Money value={value} sign={sign} /></td>
    </tr>
  )
}

/** Every line of a salary / driver settlement voucher, each with its date. */
export function PaySlipDetails({ slip }: { slip: PaySlip }) {
  const hasAllowance = Number(slip.allowance_amount) > 0
  const hasAdvances = Number(slip.advance_deduction) > 0

  return (
    <div className="space-y-5" data-testid="pay-slip">
      {slip.type === 'salary' ? (
        <Section title={t('المرتب')}>
          <table className="w-full">
            <thead><tr><th className={TH}>{t('التاريخ')}</th><th className={TH}>{t('البند')}</th><th className={TH}>{t('ملاحظات')}</th><th className={TH}>{t('المبلغ')}</th></tr></thead>
            <tbody>
              <tr><td className={TD}><DateCell value={slip.month} /></td><td className={TD}>{t('المرتب الأساسي')}</td><td className={TD} /><td className={TD}><Money value={slip.basic_salary} /></td></tr>
              {slip.additions.map((line, index) => (
                <tr key={`a${index}`}><td className={TD}><DateCell value={line.date} /></td><td className={TD}>{t('إضافة:')} {line.title}</td><td className={TD}>{line.notes ?? '—'}</td><td className={`${TD} text-emerald-700`}><Money value={line.amount} sign="+" /></td></tr>
              ))}
              {slip.deductions.map((line, index) => (
                <tr key={`d${index}`}><td className={TD}><DateCell value={line.date} /></td><td className={TD}>{t('خصم:')} {line.title}</td><td className={TD}>{line.notes ?? '—'}</td><td className={`${TD} text-red-600`}><Money value={line.amount} sign="−" /></td></tr>
              ))}
              <TotalRow label={t('المرتب بعد الإضافات والخصومات')} value={slip.salary_amount} span={3} />
            </tbody>
          </table>
        </Section>
      ) : null}

      {hasAllowance ? (
        <Section title={t('رد السائق')}>
          <table className="w-full">
            <thead><tr><th className={TH}>{t('التاريخ')}</th><th className={TH}>{t('الرحلة')}</th><th className={TH}>{t('المسار')}</th><th className={TH}>{t('المبلغ')}</th></tr></thead>
            <tbody>
              {slip.allowance_trips.length === 0 ? (
                <tr><td className={`${TD} text-slate-400`} colSpan={4}>{t('لا توجد رحلات مسجلة لهذا المبلغ')}</td></tr>
              ) : slip.allowance_trips.map((trip, index) => (
                <tr key={index}>
                  <td className={TD}><DateCell value={trip.date} /></td>
                  <td className={TD}><span className="font-mono">{trip.trip_number ?? trip.description ?? '—'}</span></td>
                  <td className={TD}>{trip.from || trip.to ? `${trip.from ?? '—'} ← ${trip.to ?? '—'}` : '—'}</td>
                  <td className={TD}><Money value={trip.amount} /></td>
                </tr>
              ))}
              <TotalRow label={t('إجمالي رد السائق')} value={slip.allowance_amount} span={3} />
            </tbody>
          </table>
        </Section>
      ) : null}

      {hasAdvances ? (
        <Section title={t('أقساط السلف المخصومة')}>
          <table className="w-full">
            <thead><tr><th className={TH}>{t('تاريخ السلفة')}</th><th className={TH}>{t('السلفة')}</th><th className={TH}>{t('القسط')}</th><th className={TH}>{t('شهر القسط')}</th><th className={TH}>{t('المبلغ')}</th></tr></thead>
            <tbody>
              {slip.advance_installments.map((row, index) => (
                <tr key={index}>
                  <td className={TD}><DateCell value={row.request_date} /></td>
                  <td className={TD}><span className="font-mono">{row.advance_number}</span></td>
                  <td className={TD}>{row.sequence} {t('من')} {row.installments_count}</td>
                  <td className={TD}><DateCell value={row.due_month} /></td>
                  <td className={`${TD} text-amber-700`}><Money value={row.amount} sign="−" /></td>
                </tr>
              ))}
              <TotalRow label={t('إجمالي الأقساط')} value={slip.advance_deduction} span={4} sign="−" />
            </tbody>
          </table>
        </Section>
      ) : null}

      <div className="ms-auto max-w-sm space-y-1 rounded-lg border border-slate-200 p-3 text-sm" data-testid="pay-slip-net">
        {slip.type === 'salary' ? <div className="flex justify-between"><span>{t('المرتب')}</span><Money value={slip.salary_amount} /></div> : null}
        {hasAllowance ? <div className="flex justify-between"><span>{t('رد السائق')}</span><Money value={slip.allowance_amount} sign="+" /></div> : null}
        {hasAdvances ? <div className="flex justify-between"><span>{t('أقساط السلف')}</span><Money value={slip.advance_deduction} sign="−" /></div> : null}
        <div className="flex justify-between rounded-md bg-navy-700 px-2 py-1.5 font-bold text-white"><span>{t('الصافي المستلم')}</span><Money value={slip.net} /></div>
      </div>
    </div>
  )
}
