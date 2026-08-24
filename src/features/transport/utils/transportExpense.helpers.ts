import type { TransportExpense } from '../types/transportExpense.type'

export function canEditExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return expense.status === 'pending'
}

export function canApproveExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return expense.status === 'pending'
}

export function canCancelExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return expense.status === 'pending'
}

export function canDeleteExpense(expense: Pick<TransportExpense, 'status'>): boolean {
  return expense.status === 'pending' || expense.status === 'cancelled'
}
