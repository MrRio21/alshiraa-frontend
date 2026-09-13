import { Link, useParams } from 'react-router-dom'
import {
  Loader2,
  ChevronLeft,
  Pencil,
  UserCheck,
  Phone,
  Percent,
  Calendar,
} from 'lucide-react'
import { useAgent } from '../hooks/useAgents'
import { Button } from '@/components/ui/button'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Can } from '@/components/shared/Can'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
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

export function AgentDetailPage() {
  const { id } = useParams()
  const agentId = id ? parseInt(id, 10) : 0
  const { data: agent, isLoading } = useAgent(agentId)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!agent) {
    return <div className="p-8 text-center text-slate-500">{t('الوكيل غير موجود')}</div>
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/agents" className="hover:text-navy-700 transition-colors">
              
              {t('الوكلاء')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تفاصيل الوكيل')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{agent.name_ar}</h1>
          <p className="text-slate-500 text-sm mt-0.5" dir="ltr">
            {agent.name_en}
          </p>
        </div>
        <Can permission="agents.update">
          <Link to={`/agents/${agent.id}/edit`}>
            <Button>
              <Pencil className="h-4 w-4 ms-2" />
              
              {t('تعديل')}
            </Button>
          </Link>
        </Can>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <DetailCard icon={<UserCheck className="h-5 w-5" />} title={t('المعلومات الأساسية')}>
          <div className="space-y-3">
            <DetailRow label={t('الاسم (عربي):')} value={agent.name_ar} />
            <DetailRow label={t('الاسم (إنجليزي):')} value={<span dir="ltr">{agent.name_en}</span>} />
            <DetailRow
              label={t('الحالة:')}
              value={
                <StatusBadge
                  variant={isEntityActive(agent) ? 'success' : 'danger'}
                  label={isEntityActive(agent) ? t('نشط') : t('غير نشط')}
                />
              }
            />
          </div>
        </DetailCard>

        <DetailCard icon={<Phone className="h-5 w-5" />} title={t('معلومات التواصل')}>
          <div className="space-y-3">
            <DetailRow
              label={t('الهاتف:')}
              value={
                agent.phone ? (
                  <span dir="ltr">{agent.phone}</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
            <DetailRow
              label={t('البريد:')}
              value={
                agent.email ? (
                  <span dir="ltr">{agent.email}</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
          </div>
        </DetailCard>

        <DetailCard icon={<Percent className="h-5 w-5" />} title={t('العمولة')}>
          <div className="space-y-3">
            <DetailRow
              label={t('نسبة العمولة:')}
              value={
                agent.commission_rate != null ? (
                  <span className="text-green-600 font-semibold">{agent.commission_rate}%</span>
                ) : (
                  <span className="text-slate-400">—</span>
                )
              }
            />
          </div>
        </DetailCard>
      </div>

      <div className="flex items-center gap-3 text-sm text-slate-500 pb-4">
        <Calendar className="h-4 w-4" />
        <span>{t('تم الإنشاء:')} {new Date(agent.created_at).toLocaleDateString(getDateLocale())}</span>
        <span>•</span>
        <span>{t('آخر تحديث:')} {new Date(agent.updated_at).toLocaleDateString(getDateLocale())}</span>
      </div>
    </div>
  )
}
