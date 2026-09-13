import {
  EXPENSE_RECEIPT_ALLOWED_EXTENSIONS,
  EXPENSE_RECEIPT_ALLOWED_MIMES,
  EXPENSE_RECEIPT_MAX_BYTES,
} from '../constants/transportExpense.constants'
import { t } from '@/i18n/t'

export interface ExpenseFileValidationResult {
  valid: boolean
  message?: string
}

function hasAllowedExtension(filename: string): boolean {
  const lower = filename.toLowerCase()
  return EXPENSE_RECEIPT_ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))
}

export function validateExpenseReceiptFile(file: File): ExpenseFileValidationResult {
  const mime = file.type.toLowerCase()
  const mimeOk = EXPENSE_RECEIPT_ALLOWED_MIMES.includes(
    mime as (typeof EXPENSE_RECEIPT_ALLOWED_MIMES)[number]
  )
  const typeOk = mimeOk || hasAllowedExtension(file.name)

  if (!typeOk) {
    return {
      valid: false,
      message: t('نوع الملف غير مدعوم. استخدم PDF أو JPG أو JPEG أو PNG.'),
    }
  }

  if (file.size > EXPENSE_RECEIPT_MAX_BYTES) {
    return {
      valid: false,
      message: t('حجم الملف يتجاوز الحد الأقصى 5 ميجابايت.'),
    }
  }

  return { valid: true }
}
