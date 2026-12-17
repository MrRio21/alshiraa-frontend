import { Navigate, useSearchParams } from 'react-router-dom'

/**
 * The deposits page is gone: deposits are a tab of the receipts page, a new
 * deposit is a receipt type and a refund a payment voucher. Old links land there.
 */
export function LegacyDepositRedirect({ to }: { to: 'list' | 'new' }) {
  const [searchParams] = useSearchParams()
  if (to === 'new') {
    const target = searchParams.get('type') === 'refund' ? '/accounting/payment-vouchers/new?type=deposit_refund' : '/accounting/client-receipts/new?kind=deposit'
    return <Navigate to={target} replace />
  }
  return <Navigate to="/accounting/client-receipts?tab=deposits" replace />
}
