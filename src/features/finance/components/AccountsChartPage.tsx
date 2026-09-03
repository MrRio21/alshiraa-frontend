import { Fragment } from 'react'
import { Landmark, Loader2 } from 'lucide-react'
import { useAccountsChart } from '../hooks/useAccountsChart'
import { FinanceQueryError } from './FinanceQueryError'
import type { FinanceAccount } from '../types/financeAccount.type'

const TYPE_LABELS: Record<string, string> = {
  asset: 'أصول',
  liability: 'خصوم',
  equity: 'حقوق ملكية',
  revenue: 'إيرادات',
  expense: 'مصروفات',
}

function AccountRows({ accounts, depth = 0 }: { accounts: FinanceAccount[]; depth?: number }) {
  return (
    <>
      {accounts.map((account) => (
        <Fragment key={account.id}>
          <tr className="table-row">
            <td className="table-cell font-mono" dir="ltr">
              {account.code}
            </td>
            <td className="table-cell" style={{ paddingInlineStart: `${depth * 16 + 12}px` }}>
              {account.name_ar}
              {account.is_header ? <span className="mr-2 text-xs text-slate-400">حساب رئيسي</span> : null}
            </td>
            <td className="table-cell">{TYPE_LABELS[account.type ?? ''] ?? account.type ?? '—'}</td>
            <td className="table-cell">{account.is_active === false ? 'غير نشط' : 'نشط'}</td>
          </tr>
          {account.children?.length ? (
            <AccountRows accounts={account.children} depth={depth + 1} />
          ) : null}
        </Fragment>
      ))}
    </>
  )
}

export function AccountsChartPage() {
  const { data, isLoading, isError, error, refetch } = useAccountsChart()
  const accounts = data ?? []

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage="ليس لديك صلاحية لعرض دليل الحسابات"
        errorMessage="حدث خطأ في تحميل دليل الحسابات"
        onRetry={() => refetch()}
      />
    )
  }

  return (
    <div className="animate-slide-up space-y-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Landmark className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">دليل الحسابات</h1>
          <p className="mt-0.5 text-sm text-slate-500">شجرة الحسابات المعرّفة في النظام — للقراءة فقط</p>
        </div>
      </div>

      <div className="table-container">
        <div className="overflow-x-auto">
          <table className="w-full" dir="rtl">
            <thead>
              <tr className="table-header">
                <th className="table-cell">الرمز</th>
                <th className="table-cell">الحساب</th>
                <th className="table-cell">النوع</th>
                <th className="table-cell">الحالة</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-navy-700" />
                  </td>
                </tr>
              ) : accounts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center text-slate-500">
                    لا توجد حسابات
                  </td>
                </tr>
              ) : (
                <AccountRows accounts={accounts} />
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
