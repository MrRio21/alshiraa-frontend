import { Link } from 'react-router-dom'
import { Eye, Pencil, Trash2, Power } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { t } from '@/i18n/t'

interface TransportRowActionsProps {
  id: number
  basePath: string
  name: string
  onDelete?: () => void
  onToggleStatus?: () => void
  showPermission: string
  updatePermission: string
  /** @deprecated V5 uses updatePermission for is_active toggle */
  statusPermission?: string
  destroyPermission?: string
}

export function TransportRowActions({
  id,
  basePath,
  name,
  onDelete,
  onToggleStatus,
  showPermission,
  updatePermission,
  statusPermission,
  destroyPermission,
}: TransportRowActionsProps) {
  const togglePermission = statusPermission ?? updatePermission
  return (
    <div className="flex items-center gap-1">
      <Can permission={showPermission}>
        <Link to={`${basePath}/${id}`}>
          <button
            type="button"
            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
            title={t('عرض')}
          >
            <Eye className="h-4 w-4" />
          </button>
        </Link>
      </Can>
      <Can permission={updatePermission}>
        <Link to={`${basePath}/${id}/edit`}>
          <button
            type="button"
            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
            title={t('تعديل')}
          >
            <Pencil className="h-4 w-4" />
          </button>
        </Link>
      </Can>
      {onToggleStatus && (
        <Can permission={togglePermission}>
          <button
            type="button"
            onClick={onToggleStatus}
            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
            title={`تغيير حالة ${name}`}
          >
            <Power className="h-4 w-4" />
          </button>
        </Can>
      )}
      {onDelete && destroyPermission && (
        <Can permission={destroyPermission}>
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
            title={t('حذف')}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </Can>
      )}
    </div>
  )
}
