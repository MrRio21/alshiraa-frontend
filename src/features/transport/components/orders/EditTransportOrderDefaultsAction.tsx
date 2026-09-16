import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Can } from '@/components/shared/Can'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { canEditTransportOrderDefaults } from '../../utils/transportOrder.helpers'
import { transportOrderEditPath } from '../../utils/containerWorkspace.helpers'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

interface EditTransportOrderDefaultsActionProps {
  order: Pick<TransportOrder, 'id' | 'status'>
  from?: 'workspace'
  compact?: boolean
  label?: string
}

export function EditTransportOrderDefaultsAction({
  order,
  from,
  compact = false,
  label,
}: EditTransportOrderDefaultsActionProps) {
  if (!canEditTransportOrderDefaults(order.status)) return null

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.update}>
      <Link to={transportOrderEditPath(order.id, from)}>
        <Button
          type="button"
          variant={compact ? 'ghost' : 'outline'}
          size="sm"
          className={
            compact
              ? 'h-7 px-2 text-xs font-medium text-navy-700 hover:bg-navy-50 hover:text-navy-800'
              : undefined
          }
        >
          {t(label ?? (compact ? 'تعديل الافتراضي' : 'تعديل بيانات النقل الافتراضية'))}
        </Button>
      </Link>
    </Can>
  )
}
