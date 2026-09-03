import type { ClientInvoiceSource } from '../types/clientInvoice.type'

export const FINANCE_PERMISSIONS = {
  accountsChartIndex: 'accounts-chart.index',
  settingsIndex: 'finance-settings.index',
  settingsUpdate: 'finance-settings.update',
  advancesIndex: 'client-advances.index',
  advancesShow: 'client-advances.show',
  advancesStore: 'client-advances.store',
  expensesIndex: 'general-expenses.index',
  expensesShow: 'general-expenses.show',
  expensesStore: 'general-expenses.store',
  ledgersIndex: 'client-ledgers.index',
  ledgersShow: 'client-ledgers.show',
  fiscalPreview: 'fiscal-years.preview',
  fiscalClose: 'fiscal-years.close',
  reportAccountStatement: 'financial-reports.account-statement',
  reportClientStatement: 'financial-reports.client-statement',
  reportTrialBalance: 'financial-reports.trial-balance',
  reportProfitLoss: 'financial-reports.profit-loss',
  reportBalanceSheet: 'financial-reports.balance-sheet',
} as const

export const FINANCE_HUB_PERMISSIONS = [
  'payment-requests.index',
  'client-invoices.index',
  'client-invoices.store',
  'client-advances.index',
  'client-advances.store',
  'general-expenses.index',
  'general-expenses.store',
  'accounts-chart.index',
  'client-ledgers.index',
  'finance-settings.index',
  'fiscal-years.preview',
  'financial-reports.trial-balance',
  'financial-reports.profit-loss',
  'financial-reports.balance-sheet',
  'financial-reports.account-statement',
  'financial-reports.client-statement',
] as const

export const CLIENT_INVOICE_SOURCE_LABELS: Record<ClientInvoiceSource, string> = {
  clearance: 'تخليص',
  transport: 'نقل',
  yard: 'ساحة',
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

export const GENERAL_EXPENSE_CATEGORIES = [
  'إيجار',
  'رواتب إدارية',
  'كهرباء ومياه',
  'صيانة',
  'قرطاسية',
  'اتصالات',
  'تأمين',
  'أخرى',
] as const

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
