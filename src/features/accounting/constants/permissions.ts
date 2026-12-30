export const SHIPMENT_SERVICES_INDEX = 'shipment-services.index'
export const SHIPMENT_SERVICES_STORE = 'shipment-services.store'
export const SHIPMENT_SERVICES_UPDATE = 'shipment-services.update'
export const SHIPMENT_SERVICES_DESTROY = 'shipment-services.destroy'
/** Any price or cost is shown / set only with this permission. */
export const PRICES_VIEW = 'prices.view'
export const ACCOUNTS_INDEX = 'accounts.index'
export const ACCOUNTS_STORE = 'accounts.store'
export const ACCOUNTS_UPDATE = 'accounts.update'
export const ACCOUNTS_DESTROY = 'accounts.destroy'
export const SHIPMENT_SERVICES_VIEW_DELETED = 'shipment-services.view-deleted'
export const SERVICE_EXPENSES_INDEX = 'service-expenses.index'
export const SERVICE_EXPENSES_STORE = 'service-expenses.store'
export const SERVICE_EXPENSES_UPDATE = 'service-expenses.update'
export const SERVICE_EXPENSES_CANCEL = 'service-expenses.cancel'
export const CLIENT_DEPOSITS_INDEX = 'client-deposits.index'
export const CLIENT_DEPOSITS_STORE = 'client-deposits.store'
export const CLIENT_DEPOSITS_UPDATE = 'client-deposits.update'
export const CLIENT_DEPOSITS_CANCEL = 'client-deposits.cancel'
export const CLIENT_INVOICES_INDEX = 'client-invoices.index'
export const CLIENT_INVOICES_STORE = 'client-invoices.store'
export const CLIENT_INVOICES_CANCEL = 'client-invoices.cancel'
export const CLIENT_INVOICES_NOTES = 'client-invoices.notes'
export const CLIENT_INVOICES_EDIT_DETAILS = 'client-invoices.edit-details'
/** Yard invoices: only the user's own yards. */
export const YARD_INVOICES_INDEX = 'yard-invoices.index'
export const YARD_INVOICES_STORE = 'yard-invoices.store'
export const YARD_INVOICES_CANCEL = 'yard-invoices.cancel'
export const YARD_INVOICES_CANCEL_RELEASED = 'yard-invoices.cancel-released'
export const YARD_INVOICES_NOTES = 'yard-invoices.notes'
export const YARD_INVOICES_EDIT_DETAILS = 'yard-invoices.edit-details'
/** The yards' own receipts, deposits, vouchers, supplier invoices and transfers. */
export const YARD_RECEIPTS_INDEX = 'yard-receipts.index'
export const YARD_RECEIPTS_STORE = 'yard-receipts.store'
export const YARD_RECEIPTS_UPDATE = 'yard-receipts.update'
export const YARD_RECEIPTS_CANCEL = 'yard-receipts.cancel'
export const YARD_DEPOSITS_INDEX = 'yard-deposits.index'
export const YARD_DEPOSITS_STORE = 'yard-deposits.store'
export const YARD_DEPOSITS_UPDATE = 'yard-deposits.update'
export const YARD_DEPOSITS_CANCEL = 'yard-deposits.cancel'
export const YARD_VOUCHERS_INDEX = 'yard-vouchers.index'
export const YARD_VOUCHERS_GENERAL_EXPENSE = 'yard-vouchers.general-expense'
export const YARD_VOUCHERS_SUPPLIER_PAYMENT = 'yard-vouchers.supplier-payment'
export const YARD_VOUCHERS_DEPOSIT_REFUND = 'yard-vouchers.deposit-refund'
/** The yard's employees: their salaries (the yard payroll) and advances. */
export const YARD_VOUCHERS_SALARY = 'yard-vouchers.salary'
export const YARD_VOUCHERS_EMPLOYEE_ADVANCE = 'yard-vouchers.employee-advance'
export const YARD_VOUCHERS_CANCEL = 'yard-vouchers.cancel'
export const YARD_PURCHASES_INDEX = 'yard-purchases.index'
export const YARD_PURCHASES_STORE = 'yard-purchases.store'
export const YARD_PURCHASES_NOTES = 'yard-purchases.notes'
export const YARD_PURCHASES_CANCEL = 'yard-purchases.cancel'
export const YARD_PURCHASES_EDIT_DETAILS = 'yard-purchases.edit-details'
/** Between transport and the yards: developer and super-admin only. */
export const SIDE_TRANSFERS_STORE = 'side-transfers.store'
export const SIDE_TRANSFERS_CANCEL = 'side-transfers.cancel'
export const YARD_ACCOUNTS_INDEX = 'yard-accounts.index'
export const YARD_ACCOUNTS_STORE = 'yard-accounts.store'
export const YARD_ACCOUNTS_UPDATE = 'yard-accounts.update'
export const YARD_ACCOUNTS_DESTROY = 'yard-accounts.destroy'
/** IBAN, SWIFT and logo of the yards' banks. */
export const YARD_ACCOUNTS_BANK = 'yard-accounts.bank'
export const YARD_TRANSFERS_INDEX = 'yard-transfers.index'
export const YARD_TRANSFERS_STORE = 'yard-transfers.store'
export const YARD_TRANSFERS_CANCEL = 'yard-transfers.cancel'
export const CLIENT_RECEIPTS_INDEX = 'client-receipts.index'
export const CLIENT_RECEIPTS_STORE = 'client-receipts.store'
export const CLIENT_RECEIPTS_UPDATE = 'client-receipts.update'
export const CLIENT_RECEIPTS_CANCEL = 'client-receipts.cancel'
export const YARD_REPORTS = [
  'yard-reports.client-statement',
  'yard-reports.supplier-statement',
  'yard-reports.client-aging',
  'yard-reports.supplier-aging',
  'yard-reports.trial-balance',
  'yard-reports.income-statement',
  'yard-reports.balance-sheet',
  'yard-reports.account-ledger',
]
export const FINANCIAL_REPORTS = [
  'financial-reports.client-statement',
  'financial-reports.supplier-statement',
  'financial-reports.carrier-statement',
  'financial-reports.driver-statement',
  'financial-reports.client-aging',
  'financial-reports.supplier-aging',
  'financial-reports.carrier-aging',
  'financial-reports.vehicle-report',
  'financial-reports.trial-balance',
  'financial-reports.income-statement',
  'financial-reports.balance-sheet',
  'financial-reports.account-ledger',
  'financial-reports.shipment-profitability',
]
export const SHIPMENT_PROFITABILITY = 'financial-reports.shipment-profitability'
export const PURCHASE_INVOICES_INDEX = 'purchase-invoices.index'
export const PURCHASE_INVOICES_STORE = 'purchase-invoices.store'
export const PURCHASE_INVOICES_NOTES = 'purchase-invoices.notes'
export const PURCHASE_INVOICES_CANCEL = 'purchase-invoices.cancel'
export const PURCHASE_INVOICES_EDIT_DETAILS = 'purchase-invoices.edit-details'
export const PURCHASE_INVOICES_EDIT_TRIP_PRICE = 'purchase-invoices.edit-trip-price'
export const VAT_SETTLEMENTS_INDEX = 'vat-settlements.index'
export const VAT_SETTLEMENTS_SETTLE = 'vat-settlements.settle'
export const VAT_SETTLEMENTS_CANCEL = 'vat-settlements.cancel'
export const FIXED_ASSETS_INDEX = 'fixed-assets.index'
export const FIXED_ASSETS_STORE = 'fixed-assets.store'
export const FIXED_ASSETS_UPDATE = 'fixed-assets.update'
export const FIXED_ASSETS_CANCEL = 'fixed-assets.cancel'
export const FIXED_ASSETS_DEPRECIATE = 'fixed-assets.depreciate'
export const FIXED_ASSETS_CANCEL_DEPRECIATION = 'fixed-assets.cancel-depreciation'
export const FIXED_ASSETS_DISPOSE = 'fixed-assets.dispose'
export const FIXED_ASSETS_CANCEL_DISPOSAL = 'fixed-assets.cancel-disposal'
export const ZAKAT_TAX_INDEX = 'zakat-tax.index'
export const ZAKAT_TAX_POST = 'zakat-tax.post'
export const ZAKAT_TAX_CANCEL = 'zakat-tax.cancel'
export const YEAR_CLOSE_INDEX = 'year-close.index'
export const YEAR_CLOSE_CLOSE = 'year-close.close'
export const YEAR_CLOSE_REOPEN = 'year-close.reopen'
export const OPENING_BALANCES_INDEX = 'opening-balances.index'
export const OPENING_BALANCES_MANAGE = 'opening-balances.manage'
export const CASH_TRANSFERS_INDEX = 'cash-transfers.index'
export const CASH_TRANSFERS_STORE = 'cash-transfers.store'
export const CASH_TRANSFERS_CANCEL = 'cash-transfers.cancel'
export const GENERAL_RECEIPTS_INDEX = 'general-receipts.index'
export const GENERAL_RECEIPTS_OTHER_INCOME = 'general-receipts.other-income'
export const GENERAL_RECEIPTS_PARTNER_DEPOSIT = 'general-receipts.partner-deposit'
export const GENERAL_RECEIPTS_CANCEL = 'general-receipts.cancel'
export const MANUAL_ENTRIES_INDEX = 'manual-entries.index'
export const MANUAL_ENTRIES_STORE = 'manual-entries.store'
export const MANUAL_ENTRIES_CANCEL = 'manual-entries.cancel'
export const PROFIT_DISTRIBUTIONS_INDEX = 'profit-distributions.index'
export const PROFIT_DISTRIBUTIONS_STORE = 'profit-distributions.store'
export const PROFIT_DISTRIBUTIONS_CANCEL = 'profit-distributions.cancel'
export const PAYMENT_VOUCHERS_PARTNER_WITHDRAWAL = 'payment-vouchers.partner-withdrawal'
export const PAYMENT_VOUCHERS_DEPOSIT_REFUND = 'payment-vouchers.deposit-refund'
export const PAYMENT_VOUCHERS_INDEX = 'payment-vouchers.index'
export const PAYMENT_VOUCHERS_CANCEL = 'payment-vouchers.cancel'
/** Salaries: the single salary voucher and the payroll (مسير المرتبات). */
export const PAYMENT_VOUCHERS_SALARY = 'payment-vouchers.salary'
export const PAYMENT_VOUCHERS_CARRIER_PAYMENT = 'payment-vouchers.carrier-payment'
export const PAYMENT_VOUCHERS_SUPPLIER_PAYMENT = 'payment-vouchers.supplier-payment'
/** Fuel card statements: store = upload / fix lines / delete a draft. */
export const FUEL_IMPORTS_INDEX = 'fuel-imports.index'
export const FUEL_IMPORTS_STORE = 'fuel-imports.store'
export const FUEL_IMPORTS_CONFIRM = 'fuel-imports.confirm'
export const FUEL_IMPORTS_CANCEL = 'fuel-imports.cancel'
