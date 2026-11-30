import type { ReactNode } from 'react'
import { Can } from '@/components/shared/Can'
import { useAuthStore } from '@/store/authStore'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import { useTransportOrderBillingReadiness } from '../../hooks/useTransportOrders'
import {
  TransportOrderBillingReadinessPanel,
  type TransportOrderBillingAction,
} from './TransportOrderBillingReadinessPanel'

export type { TransportOrderBillingAction } from './TransportOrderBillingReadinessPanel'

interface Props {
  orderId: number
  enabled?: boolean
  workspaceHref?: string | null
  onOpenAction?: (action: TransportOrderBillingAction) => void
  handoffAction?: ReactNode
}

export function TransportOrderBillingReadinessCard({
  orderId,
  enabled = true,
  workspaceHref,
  onOpenAction,
  handoffAction,
}: Props) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canView = hasPermission(TRANSPORT_ORDER_PERMISSIONS.billingReadiness)
  const { data: billing, isLoading, error } = useTransportOrderBillingReadiness(
    orderId,
    enabled && canView
  )

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.billingReadiness}>
      <TransportOrderBillingReadinessPanel
        orderId={orderId}
        billing={billing}
        isLoading={isLoading}
        error={error}
        workspaceHref={workspaceHref}
        onOpenAction={onOpenAction}
        handoffAction={handoffAction}
      />
    </Can>
  )
}
