import { toast } from 'sonner'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { t } from '@/i18n/t'
import { clientInvoicesService } from '../../api/clientInvoicesService'
import { clientReceiptsService } from '../../api/clientReceiptsService'
import { paymentVouchersService } from '../../api/paymentVouchersService'
import { payrollService } from '../../api/payrollService'
import type { PayrollRunPrintMode } from '../../types/paySlip.type'

async function openPdf(path: string, params?: Record<string, string>) {
  try {
    openBlobInNewTab(await downloadAuthorizedFile(path, params))
  } catch {
    toast.error(t('تعذر فتح ملف الطباعة'))
  }
}

/** One voucher's pay slip as PDF, to print or save. */
export function printSlip(voucherId: number) {
  return openPdf(paymentVouchersService.slipPdfPath(voucherId))
}

/** A payroll run: one summary sheet, or the sheet followed by every slip. */
export function printRun(runId: number, mode: PayrollRunPrintMode) {
  return openPdf(payrollService.runPdfPath(runId), { mode })
}

/** A client invoice as PDF (tax invoice with the ZATCA QR). */
export function printClientInvoice(invoiceId: number) {
  return openPdf(clientInvoicesService.pdfPath(invoiceId))
}

/** A reduction / addition note as PDF. */
export function printClientInvoiceNote(noteId: number) {
  return openPdf(clientInvoicesService.notePdfPath(noteId))
}

/** A client receipt (سند قبض) as PDF. */
export function printClientReceipt(receiptId: number) {
  return openPdf(clientReceiptsService.pdfPath(receiptId))
}
