import { Navigate, useSearchParams } from 'react-router-dom'

/**
 * The deposits and general receipts pages are tabs of the receipts page now,
 * and their new documents types of «سند قبض جديد» (a refund is a payment
 * voucher). Old links land there.
 */
export function LegacyDepositRedirect({ to }: { to: 'list' | 'new' }) {
  const [searchParams] = useSearchParams()
  if (to === 'new') {
    const target = searchParams.get('type') === 'refund' ? '/accounting/payment-vouchers/new?type=deposit_refund' : '/accounting/client-receipts/new?kind=deposit'
    return <Navigate to={target} replace />
  }
  return <Navigate to="/accounting/client-receipts?tab=deposits" replace />
}

/** /general-receipts → the tab; ?new=other_income|partner_deposit → the new receipt on that type. */
export function LegacyGeneralReceiptsRedirect() {
  const [searchParams] = useSearchParams()
  const type = searchParams.get('new')
  if (type === 'other_income' || type === 'partner_deposit') return <Navigate to={`/accounting/client-receipts/new?kind=${type}`} replace />
  return <Navigate to="/accounting/client-receipts?tab=general" replace />
}
