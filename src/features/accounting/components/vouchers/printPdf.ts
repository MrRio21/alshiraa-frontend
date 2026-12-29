import { toast } from 'sonner'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import { t } from '@/i18n/t'
import { generalReceiptsService } from '../../api/generalReceiptsService'
import { fixedAssetsService } from '../../api/fixedAssetsService'
import { manualEntriesService } from '../../api/manualEntriesService'
import { profitDistributionsService } from '../../api/profitDistributionsService'
import { cashTransfersService, yardTransfersService } from '../../api/cashTransfersService'
import { clientInvoicesService } from '../../api/clientInvoicesService'
import { yardInvoicesService } from '../../api/yardInvoicesService'
import type { InvoiceSide } from '../../constants/invoiceSides'
import { clientReceiptsService, yardReceiptsService } from '../../api/clientReceiptsService'
import { reportsService, reportQuery } from '../../api/financialReportsService'
import { paymentVouchersService, yardVouchersService } from '../../api/paymentVouchersService'
import { payrollService, yardPayrollService } from '../../api/payrollService'
import { vatSettlementsService } from '../../api/vatSettlementsService'
import type { PayrollRunPrintMode } from '../../types/paySlip.type'
import type { FinancialReportKey, FinancialReportParams, ReportScope } from '../../types/financialReport.type'

async function openPdf(path: string, params?: Record<string, string>) {
  try {
    openBlobInNewTab(await downloadAuthorizedFile(path, params))
  } catch {
    toast.error(t('تعذر فتح ملف الطباعة'))
  }
}

/** One voucher's pay slip as PDF, to print or save. */
export function printSlip(voucherId: number, side: InvoiceSide = 'transport') {
  return openPdf((side === 'yards' ? yardVouchersService : paymentVouchersService).slipPdfPath(voucherId))
}

/** A payroll run: one summary sheet, or the sheet followed by every slip. */
export function printRun(runId: number, mode: PayrollRunPrintMode, side: InvoiceSide = 'transport') {
  return openPdf((side === 'yards' ? yardPayrollService : payrollService).runPdfPath(runId), { mode })
}

/** A client invoice as PDF (tax invoice with the ZATCA QR). */
export function printClientInvoice(invoiceId: number, side: InvoiceSide = 'transport') {
  return openPdf((side === 'yards' ? yardInvoicesService : clientInvoicesService).pdfPath(invoiceId))
}

/** A reduction / addition note as PDF. */
export function printClientInvoiceNote(noteId: number, side: InvoiceSide = 'transport') {
  return openPdf((side === 'yards' ? yardInvoicesService : clientInvoicesService).notePdfPath(noteId))
}

/** A client receipt (سند قبض) as PDF. */
export function printClientReceipt(receiptId: number, side: InvoiceSide = 'transport') {
  return openPdf((side === 'yards' ? yardReceiptsService : clientReceiptsService).pdfPath(receiptId))
}

/** A cash transfer (سند تحويل نقدية) as PDF. */
export function printCashTransfer(transferId: number, side: InvoiceSide = 'transport') {
  return openPdf((side === 'yards' ? yardTransfersService : cashTransfersService).pdfPath(transferId))
}

export function printGeneralReceipt(receiptId: number) {
  return openPdf(generalReceiptsService.pdfPath(receiptId))
}

export function printManualEntry(entryId: number) {
  return openPdf(manualEntriesService.pdfPath(entryId))
}

export function printProfitDistribution(distributionId: number) {
  return openPdf(profitDistributionsService.pdfPath(distributionId))
}

/** A fixed asset sale / scrapping as PDF. */
export function printAssetDisposal(disposalId: number) {
  return openPdf(fixedAssetsService.disposalPdfPath(disposalId))
}

/** A financial report as PDF, with the same filters as on screen. */
export function printFinancialReport(report: FinancialReportKey, params: FinancialReportParams, scope: ReportScope = 'company') {
  return openPdf(reportsService(scope).pdfPath(report), reportQuery(params))
}

/** One period's VAT return as PDF. */
export function printVatReturn(start: string, end: string) {
  return openPdf(vatSettlementsService.pdfPath, { start, end })
}
