import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { useUploadExtensionInvoice } from '../hooks/useContainerExtensions'

export function UploadInvoiceDialog({
  open,
  onOpenChange,
  shipmentId,
  requestId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  shipmentId: number
  requestId: number
}) {
  const [file, setFile] = useState<File | null>(null)
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [issuerName, setIssuerName] = useState('')
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useUploadExtensionInvoice(shipmentId)

  const submit = () => {
    setFormError(null)
    if (!file) {
      setFormError(t('أرفق ملف الفاتورة'))
      return
    }
    mutate(
      {
        requestId,
        payload: {
          invoice_file: file,
          invoice_number: invoiceNumber,
          issuer_name: issuerName,
          amount,
          notes,
        },
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          const fields = getValidationErrors(error)
          const first = fields ? Object.values(fields)[0]?.[0] : null
          setFormError(first || getErrorMessage(error, t('تعذر إرفاق فاتورة التمديد')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('إرفاق فاتورة تمديد')}</DialogTitle>
          <DialogDescription>
            {t('الفاتورة تُربط بطلب التمديد. حالة السداد تظهر للقراءة فقط.')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="extension-invoice-file">{t('ملف الفاتورة')}</Label>
            <input
              id="extension-invoice-file"
              type="file"
              accept="application/pdf,image/*"
              className="input mt-1 w-full py-2"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </div>
          <div>
            <Label>{t('رقم الفاتورة')}</Label>
            <input
              className="input mt-1 w-full py-2"
              value={invoiceNumber}
              onChange={(event) => setInvoiceNumber(event.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
          <div>
            <Label>{t('الجهة المصدرة')}</Label>
            <input
              className="input mt-1 w-full py-2"
              value={issuerName}
              onChange={(event) => setIssuerName(event.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
          <div>
            <Label>{t('المبلغ')}</Label>
            <input
              type="number"
              min="0"
              step="0.01"
              className="input mt-1 w-full py-2"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
          <div>
            <Label>{t('ملاحظات')}</Label>
            <textarea
              className="input mt-1 min-h-[64px] w-full py-2"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={t('اختياري')}
            />
          </div>
          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('إلغاء')}
          </Button>
          <Button type="button" onClick={submit} disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t('رفع الفاتورة')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
