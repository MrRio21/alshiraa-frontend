import type { TransportExpense, TransportExpenseStatus } from '../types/transportExpense.type'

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
  return isPendingExpense(expense)
}

export function expenseHasReceipt(expense: Pick<TransportExpense, 'receipt_exists'>): boolean {
  return expense.receipt_exists === true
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
