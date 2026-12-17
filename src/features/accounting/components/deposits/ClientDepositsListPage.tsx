import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, FileText, Paperclip, Pencil, PiggyBank, Plus, Scale, Undo2, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SelectField } from '@/components/ui/select-field'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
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
import { t } from '@/i18n/t'
import { clientDepositsService } from '../../api/clientDepositsService'
import { CLIENT_DEPOSITS_CANCEL, CLIENT_DEPOSITS_STORE, CLIENT_DEPOSITS_UPDATE, PAYMENT_VOUCHERS_DEPOSIT_REFUND, PAYMENT_VOUCHERS_INDEX } from '../../constants/permissions'
import { ClientDepositDialog } from './ClientDepositFormPage'
import { useCancelClientDeposit, useClientDeposits } from '../../hooks/useClientDeposits'
import type { ClientDeposit, ClientDepositType } from '../../types/clientDeposit.type'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { SummaryCards, type SummaryCardItem } from '../shared/SummaryCards'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'
const CARD_AMOUNT = 'text-base sm:text-lg'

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
  // A receipt opens in a popup: null = a new one, a deposit = editing it.
  const [dialog, setDialog] = useState<{ deposit: ClientDeposit | null } | null>(null)
  const deposits = getPaginatedItems(data)
  const cols = 7
  const summary = data?.summary ?? null
  const summaryCards: SummaryCardItem[] = summary
    ? [
        { key: 'received', label: t('المقبوض أمانات'), value: <AmountText value={summary.received} className={CARD_AMOUNT} />, icon: ArrowDownLeft, tone: 'bg-emerald-50 text-emerald-600' },
        { key: 'refunded', label: t('المردود للعملاء'), value: <AmountText value={summary.refunded} className={CARD_AMOUNT} />, icon: ArrowUpRight, tone: 'bg-amber-50 text-amber-600' },
        { key: 'net', label: t('صافي الأمانات'), value: <AmountText value={summary.net} className={CARD_AMOUNT} />, hint: t('المقبوض ناقص المردود'), icon: Scale, tone: 'bg-navy-50 text-navy-700' },
        { key: 'count', label: t('عدد السندات النشطة'), value: summary.active_count.toLocaleString('en-US'), icon: FileText, tone: 'bg-slate-100 text-slate-600' },
      ]
    : []
  const canStore = hasPermission(CLIENT_DEPOSITS_STORE)
  const canRefund = hasPermission(PAYMENT_VOUCHERS_DEPOSIT_REFUND)

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('أمانات العملاء')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {t('سندات قبض الأمانات وردها للعملاء')} — {getTotalCount(data)} {t('سند')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canStore ? (
            <Button onClick={() => setDialog({ deposit: null })}>
              <Plus className="ms-1 h-4 w-4" />
              {t('سند قبض أمانة')}
            </Button>
          ) : null}
          {/* A refund is money out: a payment voucher «رد أمانة عميل». */}
          {canRefund ? (
            <Button variant="outline" onClick={() => navigate('/accounting/payment-vouchers/new?type=deposit_refund')}>
              <Undo2 className="ms-1 h-4 w-4" />
              {t('رد أمانة')}
            </Button>
          ) : null}
          {hasPermission(PAYMENT_VOUCHERS_INDEX) ? (
            <Link to="/accounting/payment-vouchers?type=deposit_refund" className="text-sm font-medium text-navy-700 hover:underline">
              {t('ردود الأمانات في سندات الصرف')}
            </Link>
          ) : null}
        </div>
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
          <SelectField
            size="sm"
            aria-label={t('النوع')}
            className="lg:w-36"
            placeholder={t('الكل')}
            options={[
              { value: 'receipt', label: t('قبض') },
              { value: 'refund', label: t('رد') },
            ]}
            value={type}
            onChange={(next) => {
              setType((next ?? '') as ClientDepositType | '')
              setPage(1)
            }}
          />
        </TransportFilterField>
      </TransportListFilters>

      <SummaryCards items={summaryCards} loading={isLoading && !data} />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل الأمانات')}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 3: 'lg', 5: 'xl' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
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
              <RegisterRow key={deposit.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <span className={cn('inline-flex items-center gap-1.5 font-mono font-semibold', cancelled ? 'text-slate-400 line-through' : 'text-slate-800')}>
                    {deposit.type === 'receipt' ? <ArrowDownLeft className="h-4 w-4 text-emerald-600" aria-hidden /> : <ArrowUpRight className="h-4 w-4 text-amber-600" aria-hidden />}
                    {deposit.number}
                  </span>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">{deposit.deposit_date}</span>
                </RegisterCell>
                <RegisterCell>{deposit.client ? localizedName(deposit.client) : '—'}</RegisterCell>
                <RegisterCell>{deposit.cash_account ? localizedName(deposit.cash_account) : '—'}</RegisterCell>
                <RegisterCell>
                  <span dir="ltr" className="inline-flex items-center">
                    {deposit.type === 'refund' && deposit.amount !== null ? <span className={cn('font-mono font-semibold', cancelled ? 'text-slate-400' : 'text-amber-700')}>-</span> : null}
                    <AmountText value={deposit.amount} muted={cancelled} className={cn(!cancelled && deposit.type === 'refund' && 'text-amber-700')} />
                  </span>
                </RegisterCell>
                <RegisterCell>
                  <span className="block max-w-[16rem] truncate text-xs text-slate-600" title={deposit.description ?? undefined}>{deposit.description ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغى') : t('نشط')} />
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
                    {/* An old refund (RF-) is only cancelled: new refunds are payment vouchers. */}
                    {!cancelled && deposit.type === 'receipt' && hasPermission(CLIENT_DEPOSITS_UPDATE) ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')}
                        onClick={() => setDialog({ deposit })}
                        aria-label={`${t('تعديل')} ${deposit.number}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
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
      {dialog ? <ClientDepositDialog key={dialog.deposit?.id ?? 'new'} deposit={dialog.deposit} onClose={() => setDialog(null)} /> : null}
    </TransportListPageLayout>
  )
}
