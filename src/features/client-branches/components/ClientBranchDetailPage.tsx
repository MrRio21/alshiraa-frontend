import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  Trash2,
  GitBranch,
  Building2,
  Calendar,
} from 'lucide-react'
import { useClientBranch } from '../hooks/useClientBranch'
import { useDeleteClientBranch } from '../hooks/useDeleteClientBranch'
import { useClients } from '@/features/clients/hooks/useClients'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface DetailCardProps {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}

function DetailCard({ icon, title, children }: DetailCardProps) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-4 text-navy-700">
        {icon}
        <h2 className="font-semibold text-slate-800">{title}</h2>
      </div>
      {children}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2 text-sm gap-4">
      <span className="text-slate-500 flex-shrink-0">{label}</span>
      <span className="font-medium text-slate-800 text-end">{value}</span>
    </div>
  )
}

export function ClientBranchDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const branchId = id ? parseInt(id, 10) : 0
  const { data: branch, isLoading } = useClientBranch(branchId)
  const { mutate: deleteClientBranch, isPending: isDeleting } = useDeleteClientBranch()
  const { data: clientsData } = useClients({ per_page: 100 })
  const clients = getPaginatedItems(clientsData)

  const parentClient = clients.find((c) => c.id === branch?.client_id)
  const parentClientName = parentClient
    ? parentClient.name || parentClient.name_ar
    : branch
      ? `#${branch.client_id}`
      : '—'

  const handleDelete = () => {
    if (!branch) return
    if (confirm(`هل أنت متأكد من حذف الفرع "${branch.name}"؟`)) {
      deleteClientBranch(branch.id, {
        onSuccess: () => navigate('/client-branches'),
      })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!branch) {
    return <div className="p-8 text-center text-slate-500">{t('الفرع غير موجود')}</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/client-branches" className="hover:text-navy-700 transition-colors">
              
              {t('العميل الفرعي')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل الفرع')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{branch.name}</h1>
          <p className="text-slate-600 text-sm mt-0.5">{branch.name_ar}</p>
          {branch.name_en && (
            <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
              {branch.name_en}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link to="/client-branches">
            <Button variant="outline">{t('العودة للقائمة')}</Button>
          </Link>
          <Link to={`/client-branches/${branch.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ms-2" />
              
              {t('تعديل')}
            </Button>
          </Link>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin ms-2" />
            ) : (
              <Trash2 className="h-4 w-4 ms-2" />
            )}
            
            {t('حذف')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<GitBranch className="h-5 w-5" />} title={t('البيانات الأساسية')}>
          <div className="space-y-3">
            <DetailRow label={t('المعرّف:')} value={branch.id} />
            <DetailRow label={t('الاسم:')} value={branch.name} />
            <DetailRow label={t('الاسم (عربي):')} value={branch.name_ar} />
            <DetailRow
              label={t('الاسم (إنجليزي):')}
              value={
                branch.name_en ? (
                  <span dir="ltr">{branch.name_en}</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
          </div>
        </DetailCard>

        <DetailCard icon={<Building2 className="h-5 w-5" />} title={t('العميل الرئيسي')}>
          <div className="space-y-3">
            <DetailRow
              label={t('العميل:')}
              value={
                <Link
                  to={`/clients/${branch.client_id}`}
                  className="text-navy-700 hover:underline"
                >
                  {parentClientName}
                </Link>
              }
            />
            <DetailRow label={t('معرّف العميل:')} value={branch.client_id} />
          </div>
        </DetailCard>
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>{t('تم الإنشاء:')} {new Date(branch.created_at).toLocaleDateString(getDateLocale())}</span>
        <span>•</span>
        <span>{t('آخر تحديث:')} {new Date(branch.updated_at).toLocaleDateString(getDateLocale())}</span>
      </div>
    </div>
  )
}
