import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Banknote, FileStack, Paperclip, Pencil, Plus, Printer, Wallet, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'
import { hideCols } from '@/components/shared/listTableVisibility'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { RegisterCell, RegisterRow, RegisterSkeleton, RegisterTable } from '@/features/transport/components/shared/TransportRegisterTable'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportFilterField, TransportListFilters } from '@/features/transport/components/shared/TransportListFilters'
import { FieldInput } from '@/components/ui/field-input'
import { SelectField } from '@/components/ui/select-field'
import { t } from '@/i18n/t'
import { paymentVouchersService, yardVouchersService } from '../../api/paymentVouchersService'
import { VOUCHER_SIDES } from '../../constants/documentSides'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { PRICES_VIEW } from '../../constants/permissions'
import { useCancelPaymentVoucher, usePaymentVouchers } from '../../hooks/usePaymentVouchers'
import { voucherTypePermission, voucherTypesOf, type PaymentVoucher, type PaymentVoucherType } from '../../types/paymentVoucher.type'
import { printSlip } from './printPdf'
import { VOUCHER_TYPE_META, VOUCHER_TYPE_TONE, isPayrollType } from './voucherTypes'
import { VoucherTypeChip } from './VoucherTypeChip'
import { YardFilterField, YardName } from '../yard-accounts/YardFields'
import { useSideYardFilter } from '../../hooks/useYardAccounting'
import { AmountText } from '../shared/AmountText'
import { DocStatusBadge } from '../shared/DocStatusBadge'
import { SummaryCards, type SummaryCardItem } from '../shared/SummaryCards'

const ACTION_BTN = 'rounded-lg p-1.5 text-slate-500 transition-colors'

async function openAttachment(voucher: PaymentVoucher, side: InvoiceSide) {
  try {
    openBlobInNewTab(await downloadAuthorizedFile((side === 'yards' ? yardVouchersService : paymentVouchersService).attachmentPath(voucher.id)))
  } catch {
    toast.error(t('تعذر فتح المرفق'))
  }
}

/** Who or what the voucher paid, for the list. */
function voucherTarget(voucher: PaymentVoucher): string {
  if (voucher.party) return localizedName(voucher.party)
  if (voucher.service_item?.service) return `${voucher.shipment?.transaction_number ?? ''} — ${localizedName(voucher.service_item.service)}`
  if (voucher.expense_account) return localizedName(voucher.expense_account)
  return '—'
}

/** Payment vouchers (سند صرف): every cash out of the user's types, newest first. */
export function PaymentVouchersListPage({ side = 'transport' }: { side?: InvoiceSide }) {
  const yards = side === 'yards'
  const { path, cancel: cancelPermission } = VOUCHER_SIDES[side]
  const navigate = useNavigate()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  // ?type= opens the list on one type (e.g. the deposits page's «refunds» link).
  const [searchParams] = useSearchParams()
  const [type, setType] = useState<PaymentVoucherType | ''>(() => {
    const initial = searchParams.get('type') as PaymentVoucherType | null
    return initial && voucherTypesOf(side).includes(initial) ? initial : ''
  })
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const yard = useSideYardFilter(side)
  const { data, isLoading: listLoading, error } = usePaymentVouchers({
    page,
    per_page: 15,
    search: search || undefined,
    type: type || undefined,
    from: from || undefined,
    to: to || undefined,
    yard_id: yard.yardId,
  }, side, yard.ready)
  const isLoading = listLoading || !yard.ready
  const cancel = useCancelPaymentVoucher(side)
  const vouchers = getPaginatedItems(data)
  const allowedTypes = voucherTypesOf(side).filter((item) => hasPermission(voucherTypePermission(item, side)))
  const cols = 8
  const summary = data?.summary ?? null
  const summaryCards: SummaryCardItem[] = summary
    ? [
        { key: 'total', label: t('إجمالي المصروف'), value: <AmountText value={summary.total_amount} size="md" className="text-base sm:text-lg" />, hint: t('السندات النشطة فقط'), icon: Banknote, tone: 'bg-navy-50 text-navy-700' },
        { key: 'count', label: t('عدد السندات النشطة'), value: summary.active_count.toLocaleString('en-US'), icon: FileStack, tone: 'bg-slate-100 text-slate-600' },
        ...summary.by_type.slice(0, 2).map((row) => ({
          key: row.type,
          label: VOUCHER_TYPE_META[row.type].label,
          value: <AmountText value={row.amount} size="md" className="text-base sm:text-lg" />,
          hint: `${row.count.toLocaleString('en-US')} ${t('سند')}`,
          icon: VOUCHER_TYPE_META[row.type].icon,
          tone: VOUCHER_TYPE_TONE[row.type],
        })),
      ]
    : []

  return (
    <TransportListPageLayout contentClassName="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{yards ? t('مصروفات وسندات صرف الساحات') : t('سندات الصرف')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            {yards ? t('مصروفات الساحات ورواتب موظفيها وسداد مورديها ورد أمانات عملائها') : t('كل الأموال التي خرجت من الخزائن والبنوك والمحافظ')} — {getTotalCount(data)} {t('سند')}
          </p>
        </div>
        {allowedTypes.some((item) => !yards || item !== 'salary') ? (
          <Button onClick={() => navigate(`${path}/new`)}>
            <Plus className="ms-1 h-4 w-4" />
            {t('سند صرف جديد')}
          </Button>
        ) : null}
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('ابحث برقم السند أو اسم الجهة...')}
        panelId="payment-vouchers-filters"
      >
        {yards ? (
          <YardFilterField filter={yard} onChange={() => setPage(1)} />
        ) : null}
        <TransportFilterField label={t('نوع الصرف')}>
          <SelectField
            size="sm"
            aria-label={t('نوع الصرف')}
            className="lg:w-44"
            placeholder={t('الكل')}
            searchPlaceholder={t('ابحث بنوع الصرف...')}
            options={allowedTypes.map((item) => ({ value: item, label: VOUCHER_TYPE_META[item].label }))}
            value={type}
            onChange={(next) => {
              setType(next ?? '')
              setPage(1)
            }}
          />
        </TransportFilterField>
        <TransportFilterField label={t('من')} inlineLabel>
          <FieldInput size="sm" type="date" aria-label={t('من')} className="lg:w-[150px]" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} />
        </TransportFilterField>
        <TransportFilterField label={t('إلى')} inlineLabel>
          <FieldInput size="sm" type="date" aria-label={t('إلى')} className="lg:w-[150px]" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} />
        </TransportFilterField>
      </TransportListFilters>

      <SummaryCards items={summaryCards} loading={isLoading && !data} />

      {error ? <p className="text-sm text-red-500">{t('تعذر تحميل سندات الصرف')}</p> : null}

      <RegisterTable
        tableClassName={hideCols({ 4: 'lg', 6: 'xl' })}
        columns={[
          { key: 'number', label: t('الرقم / التاريخ') },
          { key: 'type', label: t('نوع الصرف') },
          { key: 'target', label: t('الجهة / الحساب') },
          { key: 'account', label: t('دُفع من') },
          { key: 'amount', label: t('المبلغ') },
          { key: 'description', label: t('البيان') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={!isLoading && vouchers.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      >
        {isLoading ? (
          <RegisterSkeleton cols={cols} />
        ) : vouchers.length === 0 ? (
          <EmptyState title={t('لا توجد سندات صرف')} description={t('سجّل أول سند صرف')} icon={Wallet} colSpan={cols} />
        ) : (
          vouchers.map((voucher) => {
            const cancelled = voucher.status === 'cancelled'
            const mayEdit = !cancelled && hasPermission(voucherTypePermission(voucher.type, side))
            return (
              <RegisterRow key={voucher.id} className={cn(cancelled && 'opacity-70')}>
                <RegisterCell>
                  <Link
                    to={`${path}/${voucher.id}`}
                    className={cn('font-mono font-semibold hover:underline', cancelled ? 'text-slate-400 line-through' : 'text-slate-800 hover:text-sky-700')}
                  >
                    {voucher.number}
                  </Link>
                  <span className="mt-0.5 block text-[11px] tabular-nums text-slate-500">{formatDate(voucher.voucher_date)}</span>
                </RegisterCell>
                <RegisterCell>
                  <VoucherTypeChip type={voucher.type} />
                </RegisterCell>
                <RegisterCell>
                  {voucherTarget(voucher)}
                  {voucher.salary_month ? <span className="ms-1 text-xs text-slate-500">({formatDate(voucher.salary_month)})</span> : null}
                  <YardName yard={voucher.yard} />
                </RegisterCell>
                <RegisterCell>{voucher.cash_account ? localizedName(voucher.cash_account) : '—'}</RegisterCell>
                <RegisterCell>
                  <AmountText value={voucher.amount} muted={cancelled} />
                </RegisterCell>
                <RegisterCell>
                  <span className="block max-w-[16rem] truncate text-xs text-slate-600" title={voucher.description ?? undefined}>{voucher.description ?? '—'}</span>
                </RegisterCell>
                <RegisterCell>
                  <DocStatusBadge tone={cancelled ? 'cancelled' : 'active'} label={cancelled ? t('ملغى') : t('نشط')} />
                </RegisterCell>
                <RegisterCell actions>
                  <div className="flex items-center gap-0.5">
                    {voucher.has_attachment ? (
                      <button type="button" className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')} onClick={() => void openAttachment(voucher, side)} aria-label={`${t('المرفق')} ${voucher.number}`}>
                        <Paperclip className="h-4 w-4" />
                      </button>
                    ) : null}
                    {isPayrollType(voucher.type) && (yards || hasPermission(PRICES_VIEW)) && hasPermission(voucherTypePermission(voucher.type, side)) ? (
                      <button type="button" className={cn(ACTION_BTN, 'hover:bg-slate-100 hover:text-slate-700')} onClick={() => void printSlip(voucher.id, side)} aria-label={`${t('طباعة القسيمة')} ${voucher.number}`}>
                        <Printer className="h-4 w-4" />
                      </button>
                    ) : null}
                    {mayEdit ? (
                      <Link to={`${path}/${voucher.id}/edit`} className={cn(ACTION_BTN, 'hover:bg-sky-50 hover:text-sky-700')} aria-label={`${t('تعديل')} ${voucher.number}`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                    ) : null}
                    {mayEdit && hasPermission(cancelPermission) ? (
                      <button
                        type="button"
                        className={cn(ACTION_BTN, 'hover:bg-red-50 hover:text-red-600')}
                        onClick={() => {
                          if (confirm(`${t('إلغاء السند')} ${voucher.number}؟ ${t('سيُلغى قيده أيضاً.')}`)) cancel.mutate(voucher.id)
                        }}
                        aria-label={`${t('إلغاء')} ${voucher.number}`}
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
