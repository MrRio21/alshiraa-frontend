import { useAuthStore } from '@/store/authStore'
import { GENERAL_RECEIPTS_OTHER_INCOME, GENERAL_RECEIPTS_PARTNER_DEPOSIT } from '../../constants/permissions'
import type { GeneralReceiptType } from '../../types/generalReceipt.type'

export const GENERAL_RECEIPT_TYPE_LABELS: Record<GeneralReceiptType, string> = {
  other_income: 'إيراد آخر',
  partner_deposit: 'إيداع شريك',
}

/** The general receipt types this user may add, in order. */
export function useAllowedGeneralReceiptTypes(): GeneralReceiptType[] {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  return [
    ...(hasPermission(GENERAL_RECEIPTS_OTHER_INCOME) ? (['other_income'] as const) : []),
    ...(hasPermission(GENERAL_RECEIPTS_PARTNER_DEPOSIT) ? (['partner_deposit'] as const) : []),
  ]
}
