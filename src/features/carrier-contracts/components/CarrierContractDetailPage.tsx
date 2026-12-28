import { formatDateTime } from '@/lib/formatDate'
import { formatDate } from '@/lib/formatDate'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Pencil, Trash2 } from 'lucide-react'
import { useCarrierContract, useDeleteCarrierContract } from '../hooks/useCarrierContracts'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/axios'
import { CONTRACT_STATUS_LABELS } from '@/features/contracts/utils/contractLabels'
import { CarrierTransportRatesSection } from './CarrierTransportRatesSection'
import { CarrierServiceRatesSection } from './CarrierServiceRatesSection'
import { ContractDocumentsSection } from '@/features/contracts/components/ContractDocumentsSection'
import type { ContractStatus } from '@/features/contracts/types/contract.type'
import { t } from '@/i18n/t'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'transport', label: 'أسعار النقل' },
  { id: 'services', label: 'أسعار الخدمات' },
  { id: 'documents', label: 'المستندات' },
] as const

type TabId = (typeof TABS)[number]['id']

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-end">{value ?? '—'}</span>
    </div>
  )
}

export function CarrierContractDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const contractId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('overview')
  const { data: contract, isLoading, error } = useCarrierContract(contractId)
  const { mutate: deleteContract } = useDeleteCarrierContract()

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        <p>{t('تعذر تحميل العقد')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  if (!contract) {
    return <div className="p-8 text-center text-slate-500">{t('العقد غير موجود')}</div>
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/carrier-contracts" className="hover:text-navy-700">
            
            {t('عقود الناقلين')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{contract.contract_number}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800 font-mono">
              {contract.contract_number}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {contract.carrier?.name_ar ?? `ناقل #${contract.transport_carrier_id}`}
            </p>
          </div>
          <div className="flex gap-2">
            <Can permission="carrier-contracts.update">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/carrier-contracts/${contract.id}/edit`)}
              >
                <Pencil className="w-4 h-4 ms-1" />
                
                {t('تعديل')}
              </Button>
            </Can>
            <Can permission="carrier-contracts.destroy">
              <Button
                type="button"
                variant="outline"
                className="text-red-600"
                onClick={() => {
                  if (confirm(`حذف العقد "${contract.contract_number}"؟`)) {
                    deleteContract(contract.id, {
                      onSuccess: () => navigate('/carrier-contracts'),
                    })
                  }
                }}
              >
                <Trash2 className="w-4 h-4 ms-1" />
                
                {t('حذف')}
              </Button>
            </Can>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {TABS.map((tabItem) => (
          <button
            key={tabItem.id}
            type="button"
            className={`px-3 py-1.5 text-sm rounded-md ${
              tab === tabItem.id
                ? 'bg-navy-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            onClick={() => setTab(tabItem.id)}
          >
            {t(tabItem.label)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="card p-6 space-y-3 max-w-2xl">
          <DetailRow label={t('رقم العقد')} value={contract.contract_number} />
          <DetailRow
            label={t('الناقل')}
            value={contract.carrier?.name_ar ?? `#${contract.transport_carrier_id}`}
          />
          <DetailRow label={t('تاريخ البداية')} value={formatDate(contract.start_date)} />
          <DetailRow label={t('تاريخ النهاية')} value={formatDate(contract.end_date)} />
          <DetailRow
            label={t('الحالة')}
            value={
              t(CONTRACT_STATUS_LABELS[contract.status as ContractStatus]) ?? contract.status
            }
          />
          <DetailRow label={t('شروط الدفع (أيام)')} value={contract.payment_terms_days} />
          <DetailRow
            label={t('تاريخ الاعتماد')}
            value={
              contract.approved_at
                ? formatDateTime(contract.approved_at)
                : '—'
            }
          />
          <DetailRow label={t('ملاحظات')} value={contract.notes || '—'} />
        </div>
      )}

      {tab === 'transport' && <CarrierTransportRatesSection contractId={contract.id} />}
      {tab === 'services' && <CarrierServiceRatesSection contractId={contract.id} />}
      {tab === 'documents' && (
        <ContractDocumentsSection contractId={contract.id} owner="carrier-contract" />
      )}
    </div>
  )
}
