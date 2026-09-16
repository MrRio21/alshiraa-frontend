import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  updateTransportOrderContainerPriceSchema,
  type UpdateTransportOrderContainerPriceFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useUpdateTransportOrderContainerPrice } from '../../hooks/useTransportOrders'
import { containerNumberLabel } from '../../utils/containerWorkspace.helpers'
import {
  formatContainerCustomerPrice,
  hasContainerCustomerPrice,
} from '../../utils/transportOrderContainer.helpers'
import type { TransportOrderContainer } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

function toFormPrice(value: string | number | null | undefined): number | undefined {
  if (value == null || value === '') return undefined
  const numeric = typeof value === 'number' ? value : Number.parseFloat(String(value))
  return Number.isNaN(numeric) ? undefined : numeric
}

interface EditContainerPriceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orderId: number
  container: TransportOrderContainer
  currencyCode?: string | null
}

export function EditContainerPriceDialog({
  open,
  onOpenChange,
  orderId,
  container,
  currencyCode,
}: EditContainerPriceDialogProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useUpdateTransportOrderContainerPrice()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<UpdateTransportOrderContainerPriceFormInput>({
    resolver: zodResolver(updateTransportOrderContainerPriceSchema),
    defaultValues: { customer_price: toFormPrice(container.customer_price) },
  })

  const titleNumber = containerNumberLabel({
    container_number: container.container_number ?? container.shipment_container?.container_number,
    shipment_container_id: container.shipment_container_id,
  })
  const hasPrice = hasContainerCustomerPrice(container)

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      reset({ customer_price: toFormPrice(container.customer_price) })
      setFormError(null)
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = (data: UpdateTransportOrderContainerPriceFormInput) => {
    setFormError(null)
    mutate(
      {
        orderId,
        containerId: container.id,
        data: { customer_price: data.customer_price },
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (error) => {
          const fields = getValidationErrors(error)
          if (fields && applyServerValidationErrors(fields, setError)) return
          setFormError(getErrorMessage(error, t('فشل تحديث سعر نقل الحاوية')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="break-all pe-8">
            {hasPrice ? t('تعديل السعر') : t('تحديد السعر')}{' '}
            <span className="font-mono font-bold tracking-wide" dir="ltr">
              {titleNumber}
            </span>
          </DialogTitle>
        </DialogHeader>

        <form className="space-y-3" onSubmit={handleSubmit(onSubmit)}>
          <p className="text-sm text-slate-600">
            {t('السعر الحالي:')}{' '}
            <span className="font-medium text-slate-800">
              {formatContainerCustomerPrice(container.customer_price, currencyCode)}
            </span>
          </p>

          <div className="space-y-1.5">
            <Label htmlFor="container_customer_price">{t('سعر النقل')}</Label>
            <input
              id="container_customer_price"
              type="number"
              step="0.01"
              min="0"
              className="input h-9 py-1.5"
              dir="ltr"
              {...register('customer_price', { valueAsNumber: true })}
            />
            {errors.customer_price ? (
              <p className="text-xs text-red-600">{errors.customer_price.message}</p>
            ) : null}
          </div>

          {formError ? <p className="text-sm text-red-600">{formError}</p> : null}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('إلغاء')}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('حفظ')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
