import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Loader2, Pencil, Trash2 } from 'lucide-react'
import { useContract, useDeleteContract } from '../hooks/useContracts'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { getErrorMessage } from '@/lib/axios'
import { CONTRACT_STATUS_LABELS } from '../utils/contractLabels'
import { ClearanceRatesSection } from './ClearanceRatesSection'
import { TransportRatesSection } from './TransportRatesSection'
import { ContractDocumentsSection } from './ContractDocumentsSection'
import type { ContractStatus } from '../types/contract.type'

const TABS = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'clearance', label: 'أسعار التخليص' },
  { id: 'transport', label: 'أسعار النقل' },
  { id: 'documents', label: 'المستندات' },
] as const

type TabId = (typeof TABS)[number]['id']

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-left">{value ?? '—'}</span>
    </div>
  )
}

export function ContractDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const contractId = id ? parseInt(id, 10) : 0
  const [tab, setTab] = useState<TabId>('overview')
  const { data: contract, isLoading, error } = useContract(contractId)
  const { mutate: deleteContract } = useDeleteContract()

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
        <p>تعذر تحميل العقد</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  if (!contract) {
    return <div className="p-8 text-center text-slate-500">العقد غير موجود</div>
  }

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/contracts" className="hover:text-navy-700">
            العقود
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{contract.contract_number}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800 font-mono">
              {contract.contract_number}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {contract.client?.name_ar ?? `عميل #${contract.client_id}`}
            </p>
          </div>
          <div className="flex gap-2">
            <Can permission="contracts.update">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/contracts/${contract.id}/edit`)}
              >
                <Pencil className="w-4 h-4 ml-1" />
                تعديل
              </Button>
            </Can>
            <Can permission="contracts.destroy">
              <Button
                type="button"
                variant="outline"
                className="text-red-600"
                onClick={() => {
                  if (confirm(`حذف العقد "${contract.contract_number}"؟`)) {
                    deleteContract(contract.id, {
                      onSuccess: () => navigate('/contracts'),
                    })
                  }
                }}
              >
                <Trash2 className="w-4 h-4 ml-1" />
                حذف
              </Button>
            </Can>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`px-3 py-1.5 text-sm rounded-md ${
              tab === t.id
                ? 'bg-navy-700 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="card p-6 space-y-3 max-w-2xl">
          <DetailRow label="رقم العقد" value={contract.contract_number} />
          <DetailRow
            label="العميل"
            value={contract.client?.name_ar ?? `#${contract.client_id}`}
          />
          <DetailRow label="تاريخ البداية" value={contract.start_date} />
          <DetailRow label="تاريخ النهاية" value={contract.end_date} />
          <DetailRow
            label="الحالة"
            value={
              CONTRACT_STATUS_LABELS[contract.status as ContractStatus] ?? contract.status
            }
          />
          <DetailRow label="شروط الدفع (أيام)" value={contract.payment_terms_days} />
          <DetailRow
            label="تاريخ الاعتماد"
            value={
              contract.approved_at
                ? new Date(contract.approved_at).toLocaleString('ar-SA')
                : '—'
            }
          />
          <DetailRow label="ملاحظات" value={contract.notes || '—'} />
        </div>
      )}

      {tab === 'clearance' && <ClearanceRatesSection contractId={contract.id} />}
      {tab === 'transport' && <TransportRatesSection contractId={contract.id} />}
      {tab === 'documents' && <ContractDocumentsSection contractId={contract.id} />}
    </div>
  )
}
