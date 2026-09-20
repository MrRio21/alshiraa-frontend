import type { CreateTransportExpensePayload, TransportExpense, TransportExpenseStatus } from '../types/transportExpense.type'
import {
  CARRIER_PURCHASE_EXPENSE_TYPE,
  INTERNAL_TRANSPORT_EXPENSE_TYPES,
} from '../constants/transportExpense.constants'
import type { TransportMovementExecutionInput } from '../types/transportTrip.type'
import { t } from '@/i18n/t'

export interface DispatchExpenseDraft {
  key: string
  expense_type: string
  amount: string
  receipt: File | null
}

export interface CompletedDispatchExpense {
  payload: CreateTransportExpensePayload
  receipt: File | null
}

export function emptyDispatchExpenseDraft(expenseType = ''): DispatchExpenseDraft {
  return {
    key: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    expense_type: expenseType,
    amount: '',
    receipt: null,
  }
}

export function emptyExternalDispatchExpenseDraft(amount = ''): DispatchExpenseDraft {
  return { ...emptyDispatchExpenseDraft(CARRIER_PURCHASE_EXPENSE_TYPE), amount }
}

export function validateDispatchExpenses(
  drafts: DispatchExpenseDraft[],
  executionType: TransportMovementExecutionInput = 'internal'
): string | null {
  const allowed = new Set<string>(
    executionType === 'external'
      ? [CARRIER_PURCHASE_EXPENSE_TYPE]
      : INTERNAL_TRANSPORT_EXPENSE_TYPES.map((item) => item.value)
  )
  for (const row of drafts) {
    const type = row.expense_type.trim()
    const amountRaw = row.amount.trim()
    if (!amountRaw && !row.receipt) continue
    if (!type || !allowed.has(type)) {
      return executionType === 'external'
        ? t('اختر نوع مصروف صالح للنقل الخارجي')
        : t('اختر نوع مصروف صالح للنقل الداخلي')
    }
    const amount = Number(amountRaw)
    if (!Number.isFinite(amount) || amount < 0.01) {
      return t('أدخل مبلغ مصروف أكبر من صفر')
    }
  }
  return null
}

export function completedDispatchExpenseEntries(
  drafts: DispatchExpenseDraft[],
  currencyCode?: string | null
): CompletedDispatchExpense[] {
  const today = new Date().toISOString().slice(0, 10)
  const currency = currencyCode?.trim() || 'SAR'
  const rows: CompletedDispatchExpense[] = []
  for (const row of drafts) {
    const type = row.expense_type.trim()
    const amount = Number(row.amount.trim())
    if (!type || !Number.isFinite(amount) || amount < 0.01) continue
    rows.push({
      payload: {
        expense_type: type,
        amount,
        currency_code: currency,
        expense_date: today,
      },
      receipt: row.receipt,
    })
  }
  return rows
}

export function completedDispatchExpenses(
  drafts: DispatchExpenseDraft[],
  currencyCode?: string | null
): CreateTransportExpensePayload[] {
  return completedDispatchExpenseEntries(drafts, currencyCode).map((row) => row.payload)
}

export function carrierPurchaseExpenseFromCost(
  supplierCost: string | number | null | undefined,
  currencyCode?: string | null
): CreateTransportExpensePayload | null {
  const amount = Number(supplierCost)
  if (!Number.isFinite(amount) || amount < 0.01) return null
  return {
    expense_type: CARRIER_PURCHASE_EXPENSE_TYPE,
    amount,
    currency_code: currencyCode?.trim() || 'SAR',
    expense_date: new Date().toISOString().slice(0, 10),
  }
}

export function buildDispatchExpenseEntries(options: {
  executionType: TransportMovementExecutionInput
  drafts: DispatchExpenseDraft[]
  supplierCost?: string | number | null
  currencyCode?: string | null
}): CompletedDispatchExpense[] {
  if (options.executionType === 'external') {
    const fromDrafts = completedDispatchExpenseEntries(
      options.drafts.map((row) => ({
        ...row,
        expense_type: CARRIER_PURCHASE_EXPENSE_TYPE,
      })),
      options.currencyCode
    )
    if (fromDrafts.length > 0) return fromDrafts
    const purchase = carrierPurchaseExpenseFromCost(options.supplierCost, options.currencyCode)
    return purchase ? [{ payload: purchase, receipt: null }] : []
  }
  return completedDispatchExpenseEntries(options.drafts, options.currencyCode)
}

export function buildDispatchExpenses(options: {
  executionType: TransportMovementExecutionInput
  drafts: DispatchExpenseDraft[]
  supplierCost?: string | number | null
  currencyCode?: string | null
}): CreateTransportExpensePayload[] {
  return buildDispatchExpenseEntries(options).map((row) => row.payload)
}

export function isPendingExpense(
  expense: Pick<TransportExpense, 'status'> | TransportExpenseStatus
): boolean {
  const status = typeof expense === 'string' ? expense : expense.status
  return status === 'pending'
}

export function isExpenseReadOnly(expense: Pick<TransportExpense, 'status'>): boolean {
  return !isPendingExpense(expense)
}

export function canEditExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return isPendingExpense(expense)
}

export function canApproveExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return isPendingExpense(expense)
}

export function canCancelExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return isPendingExpense(expense)
}

export function canDeleteExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return isPendingExpense(expense)
}

export function canManageExpenseReceipt(expense: Pick<TransportExpense, 'status'>): boolean {
  return expense.status !== 'cancelled'
}

export function expenseHasReceipt(expense: Pick<TransportExpense, 'receipt_exists'>): boolean {
  return expense.receipt_exists === true
}

export function expenseCreatedByName(
  expense: Pick<TransportExpense, 'created_by_user' | 'submitted_by_user'>
): string | null {
  return expense.created_by_user?.name?.trim() || expense.submitted_by_user?.name?.trim() || null
}

export function expenseAssignmentDetails(
  expense: Pick<
    TransportExpense,
    | 'trip_id'
    | 'transport_trip_id'
    | 'trip'
    | 'vehicle_number'
    | 'driver_name'
    | 'transport_order_id'
    | 'shipment_id'
    | 'shipment_number'
  >
): Array<{ label: string; value: string }> {
  const tripId = expense.trip_id ?? expense.transport_trip_id
  const tripNumber = expense.trip?.trip_number?.trim()
  const items: Array<{ label: string; value: string }> = []
  if (expense.vehicle_number?.trim()) {
    items.push({ label: t('رقم اللوحة'), value: expense.vehicle_number.trim() })
  }
  if (expense.driver_name?.trim()) {
    items.push({ label: t('السائق'), value: expense.driver_name.trim() })
  }
  if (tripNumber || tripId) {
    items.push({ label: t('رقم الرحلة'), value: tripNumber || String(tripId) })
  }
  if (expense.transport_order_id) {
    items.push({ label: t('رقم أمر النقل'), value: String(expense.transport_order_id) })
  }
  if (expense.shipment_number?.trim() || expense.shipment_id) {
    items.push({
      label: t('رقم الشحنة'),
      value: expense.shipment_number?.trim() || String(expense.shipment_id),
    })
  }
  return items
}

export function buildExpenseReceiptFallbackFilename(expenseId: number, mimeType?: string | null): string {
  const extension = mimeType?.includes('pdf')
    ? 'pdf'
    : mimeType?.includes('png')
      ? 'png'
      : mimeType?.includes('jpeg') || mimeType?.includes('jpg')
        ? 'jpg'
        : 'bin'
  return `expense-${expenseId}-receipt.${extension}`
}
