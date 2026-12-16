import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, Paperclip, Pencil, PiggyBank, Plus, Undo2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import {
  RegisterCell,
  RegisterRow,
  RegisterSkeleton,
  RegisterTable,
} from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import {
  TransportFilterField,
  TransportListFilters,
} from '@/features/transport/components/shared/TransportListFilters'
import { ACCOUNTING_FILTER_SELECT } from '../shared/filterControls'
import { t } from '@/i18n/t'
import { clientDepositsService } from '../../api/clientDepositsService'
import { CLIENT_DEPOSITS_CANCEL, CLIENT_DEPOSITS_STORE, CLIENT_DEPOSITS_UPDATE } from '../../constants/permissions'
import { useCancelClientDeposit, useClientDeposits } from '../../hooks/useClientDeposits'
import type { ClientDeposit, ClientDepositType } from '../../types/clientDeposit.type'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

async function openAttachment(deposit: ClientDeposit) {
  try {
    openBlobInNewTab(await downloadAuthorizedFile(clientDepositsService.attachmentPath(deposit.id)))
  } catch {
    toast.error(t('تعذر فتح المرفق'))
  }
}

/** Client deposits (أمانات العملاء): every receipt and refund, newest first. */
export function ClientDepositsListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [type, setType] = useState<ClientDepositType | ''>('')
  const { data, isLoading, error } = useClientDeposits({ page, per_page: 15, search: search || undefined, type: type || undefined })
  const cancel = useCancelClientDeposit()
  const deposits = getPaginatedItems(data)
  const cols = 8
  const canStore = hasPermission(CLIENT_DEPOSITS_STORE)

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('أمانات العملاء')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('سندات قبض الأمانات وردها للعملاء')} — {getTotalCount(data)} {t('سند')}
          </p>
        </div>
        {canStore ? (
          <div className="flex gap-2">
            <Button onClick={() => navigate('/accounting/client-deposits/new?type=receipt')}>
              <Plus className="ms-1 h-4 w-4" />
              {t('سند قبض أمانة')}
            </Button>
            <Button variant="outline" onClick={() => navigate('/accounting/client-deposits/new?type=refund')}>
              <Undo2 className="ms-1 h-4 w-4" />
              {t('رد أمانة')}
            </Button>
          </div>
        ) : null}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم السند أو اسم العميل...')}
        panelId="client-deposits-filters"
      >
        <TransportFilterField label={t('النوع')}>
          <select
            aria-label={t('النوع')}
            className={ACCOUNTING_FILTER_SELECT}
            value={type}
            onChange={(event) => {
              setType(event.target.value as ClientDepositType | '')
              setPage(1)
            }}
          >
            <option value="">{t('الكل')}</option>
            <option value="receipt">{t('قبض')}</option>
            <option value="refund">{t('رد')}</option>
          </select>
        </TransportFilterField>
      </TransportListFilters>

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الأمانات')}</p> : null}

      <RegisterTable
        columns={[
          { key: 'number', label: t('الرقم') },
          { key: 'date', label: t('التاريخ') },
          { key: 'client', label: t('العميل') },
          { key: 'account', label: t('الخزينة / البنك') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'description', label: t('البيان') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && deposits.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : deposits.length === 0 ? (
          <EmptyState title={t('لا توجد أمانات')} description={t('سجّل أول سند قبض أمانة لعميل')} icon={PiggyBank} colSpan={cols} />
        ) : (
          deposits.map((deposit) => {
            const cancelled = deposit.status === 'cancelled'
            return (
              <RegisterRow key={deposit.id}>
                <RegisterCell>
                  <span className={cn('inline-flex items-center gap-1.5 font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>
                    {deposit.type === 'receipt' ? <ArrowDownLeft className="h-4 w-4 text-emerald-600" aria-hidden /> : <ArrowUpRight className="h-4 w-4 text-amber-600" aria-hidden />}
                    {deposit.number}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <span className="text-xs text-slate-600">{deposit.deposit_date}</span>
                </RegisterCell>
                <RegisterCell>{deposit.client ? localizedName(deposit.client) : '—'}</RegisterCell>
                <RegisterCell>{deposit.cash_account ? localizedName(deposit.cash_account) : '—'}</RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className={cn('font-mono font-semibold', deposit.type === 'refund' && 'text-amber-700')}>
                    {deposit.amount === null ? '—' : `${deposit.type === 'refund' ? '-' : ''}${formatMoney(deposit.amount)}`}
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <span className="text-xs text-slate-600">{deposit.description ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px]', cancelled ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700')}>
                    {cancelled ? t('ملغى') : t('نشط')}
                  </span>
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    {deposit.has_attachment ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')}
                        onClick={() => void openAttachment(deposit)}
                        aria-label={`${t('المرفق')} ${deposit.number}`}
                      >
                        <Paperclip className="h-4 w-4" />
                      </button>
                    ) : null}
                    {!cancelled && hasPermission(CLIENT_DEPOSITS_UPDATE) ? (
                      <Link
                        to={`/accounting/client-deposits/${deposit.id}/edit`}
                        className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                        aria-label={`${t('تعديل')} ${deposit.number}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                    ) : null}
                    {!cancelled && hasPermission(CLIENT_DEPOSITS_CANCEL) ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                        onClick={() => {
                          if (confirm(`${t('إلغاء السند')} ${deposit.number}؟ ${t('سيُلغى قيده أيضاً.')}`)) cancel.mutate(deposit.id)
                        }}
                        aria-label={`${t('إلغاء')} ${deposit.number}`}
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </RegisterCell>
              </RegisterRow>
            )
          })
        )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
