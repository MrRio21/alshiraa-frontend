import type { AccountOption } from './account.type'
import type { YardRef } from './yardInvoice.type'

/** What the yard accounting forms choose from: the user's yards, and what the yards may use. */
export interface YardAccountingOptions {
  yards: YardRef[]
  cash_accounts: AccountOption[]
  expense_accounts: AccountOption[]
  suppliers: YardRef[]
  purchase_tax_rate: number
  vat_registered: boolean
}
