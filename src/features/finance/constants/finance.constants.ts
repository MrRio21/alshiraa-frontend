import type { ClientInvoiceSource } from '../types/clientInvoice.type'

export const FINANCE_PERMISSIONS = {
  accountsChartIndex: 'accounts-chart.index',
  accountsChartStore: 'accounts-chart.store',
  openingBalancesIndex: 'opening-balances.index',
  openingBalancesStore: 'opening-balances.store',
  settingsIndex: 'finance-settings.index',
  settingsUpdate: 'finance-settings.update',
  advancesIndex: 'client-advances.index',
  advancesShow: 'client-advances.show',
  advancesStore: 'client-advances.store',
  employeeAdvancesIndex: 'employee-advances.index',
  employeeAdvancesShow: 'employee-advances.show',
  employeeAdvancesStore: 'employee-advances.store',
  employeeAdvancesSettle: 'employee-advances.settle',
  expensesIndex: 'general-expenses.index',
  expensesShow: 'general-expenses.show',
  expensesStore: 'general-expenses.store',
  expensesPrint: 'general-expenses.print',
  extraServicesIndex: 'shipment-extra-services.index',
  extraServicesShow: 'shipment-extra-services.show',
  extraServicesStore: 'shipment-extra-services.store',
  extraServicesUpdate: 'shipment-extra-services.update',
  extraServicesDestroy: 'shipment-extra-services.destroy',
  extraServicesExpense: 'shipment-extra-services.expense',
  ledgersIndex: 'client-ledgers.index',
  ledgersShow: 'client-ledgers.show',
  fiscalPreview: 'fiscal-years.preview',
  fiscalClose: 'fiscal-years.close',
  reportAccountStatement: 'financial-reports.account-statement',
  reportClientStatement: 'financial-reports.client-statement',
  reportTrialBalance: 'financial-reports.trial-balance',
  reportProfitLoss: 'financial-reports.profit-loss',
  reportBalanceSheet: 'financial-reports.balance-sheet',
  reportClients: 'financial-reports.clients',
  reportShipments: 'financial-reports.shipments',
  reportUninvoicedFees: 'financial-reports.uninvoiced-fees',
  reportPaidReturnedFees: 'financial-reports.paid-returned-fees',
  reportVehicles: 'financial-reports.vehicles',
  reportExpenses: 'financial-reports.expenses',
} as const

export const EXTRA_SERVICE_PERMISSIONS = {
  index: 'shipment-extra-services.index',
  show: 'shipment-extra-services.show',
  store: 'shipment-extra-services.store',
  update: 'shipment-extra-services.update',
  destroy: 'shipment-extra-services.destroy',
  expense: 'shipment-extra-services.expense',
} as const

export const FINANCE_HUB_PERMISSIONS = [
  'payment-requests.index',
  'client-invoices.index',
  'client-invoices.store',
  'client-advances.index',
  'client-advances.store',
  'employee-advances.index',
  'employee-advances.store',
  'general-expenses.index',
  'general-expenses.store',
  'shipment-extra-services.index',
  'shipment-extra-services.store',
  'transport-expenses.index',
  'accounts-chart.index',
  'accounts-chart.store',
  'opening-balances.index',
  'opening-balances.store',
  'client-ledgers.index',
  'finance-settings.index',
  'fiscal-years.preview',
  'financial-reports.trial-balance',
  'financial-reports.profit-loss',
  'financial-reports.balance-sheet',
  'financial-reports.account-statement',
  'financial-reports.client-statement',
  'financial-reports.clients',
  'financial-reports.shipments',
  'financial-reports.uninvoiced-fees',
  'financial-reports.paid-returned-fees',
  'financial-reports.vehicles',
  'financial-reports.expenses',
  'carrier-payables.index',
] as const

export const CLIENT_INVOICE_SOURCE_LABELS: Record<ClientInvoiceSource, string> = {
  clearance: 'تخليص',
  transport: 'نقل',
  yard: 'ساحة',
  combined: 'مجمّعة',
}

export const CASH_BANK_LABELS: Record<'cash' | 'bank', string> = {
  cash: 'نقدي',
  bank: 'بنك',
}

export const EDITABLE_SETTING_KEYS = [
  'shipment_tax',
  'fiscal_year_end',
  'company_name_ar',
  'company_name_en',
  'company_tax_number',
  'company_commercial_registration',
  'company_address_ar',
  'company_address_en',
  'company_phone',
  'company_email',
  'company_website',
] as const

export const SETTING_LABELS: Record<string, string> = {
  shipment_tax: 'نسبة ضريبة القيمة المضافة %',
  fiscal_year_end: 'نهاية السنة المالية (شهر-يوم)',
  last_closed_fiscal_year: 'آخر سنة مقفلة',
  company_name_ar: 'اسم الشركة (عربي)',
  company_name_en: 'اسم الشركة (إنجليزي)',
  company_tax_number: 'الرقم الضريبي',
  company_commercial_registration: 'السجل التجاري',
  company_address_ar: 'العنوان (عربي)',
  company_address_en: 'العنوان (إنجليزي)',
  company_phone: 'الهاتف',
  company_email: 'البريد',
  company_website: 'الموقع',
  company_logo_path: 'شعار الشركة',
}

export const LEDGER_ENTRY_TYPE_LABELS: Record<string, string> = {
  advance_in: 'دفعة مقدمة',
  disbursement: 'مصروف مدفوع عن العميل',
  invoice: 'فاتورة',
  collection: 'تحصيل',
  advance_applied: 'تطبيق دفعة مقدمة',
}

export function todayIsoDate(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** First day of the current calendar year (YYYY-01-01). */
export function yearStartIsoDate(date = new Date()): string {
  return `${date.getFullYear()}-01-01`
}

export function flattenFinanceAccounts<T extends { children?: T[]; is_header?: boolean; id: number }>(
  nodes: T[],
  acc: T[] = []
): T[] {
  for (const node of nodes) {
    acc.push(node)
    if (node.children?.length) flattenFinanceAccounts(node.children, acc)
  }
  return acc
}

const CASH_BANK_PARENT_CODES = new Set(['1110', '1120'])

/** Active posting children under Cash (1110) or Bank (1120) for mark-paid account_id. */
export function cashBankPostingAccounts<
  T extends {
    id: number
    code: string
    name_ar?: string | null
    is_header?: boolean
    is_active?: boolean
    children?: T[]
  },
>(tree: T[]): T[] {
  const parents = flattenFinanceAccounts(tree).filter((a) => CASH_BANK_PARENT_CODES.has(a.code))
  const result: T[] = []
  for (const parent of parents) {
    for (const child of parent.children ?? []) {
      if (child.is_header) continue
      if (child.is_active === false) continue
      result.push(child)
    }
  }
  return result.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
}
