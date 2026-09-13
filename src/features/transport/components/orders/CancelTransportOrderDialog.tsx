import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getValidationErrors } from '@/lib/axios'
import {
  cancelTransportOrderSchema,
  type CancelTransportOrderFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useCancelTransportOrder } from '../../hooks/useTransportOrders'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

interface CancelTransportOrderDialogProps {
  order: TransportOrder
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CancelTransportOrderDialog({
  order,
  open,
  onOpenChange,
}: CancelTransportOrderDialogProps) {
  const { mutate, isPending } = useCancelTransportOrder()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CancelTransportOrderFormInput>({
    resolver: zodResolver(cancelTransportOrderSchema),
    defaultValues: { cancellation_reason: '' },
  })

  const onSubmit = (data: CancelTransportOrderFormInput) => {
    mutate(
      { id: order.id, data },
      {
        onSuccess: () => {
          onOpenChange(false)
          reset()
        },
        onError: (error) => {
          const validationErrors = getValidationErrors(error)
          if (validationErrors) {
            applyServerValidationErrors(validationErrors, setError)
          }
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('إلغاء أمر النقل')}</DialogTitle>
          <DialogDescription>
            
            {t('سيتم إلغاء الأمر')}{' '}
            <span dir="ltr" className="font-mono">
              {order.order_number}
            </span>{' '}
            
            {t('مع الاحتفاظ بسجل الأمر. لا يمكن التراجع عن هذا الإجراء.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cancellation_reason">{t('سبب الإلغاء')}</Label>
            <textarea
              id="cancellation_reason"
              className="input min-h-[100px]"
              placeholder={t('اكتب سبب الإلغاء...')}
              {...register('cancellation_reason')}
            />
            {errors.cancellation_reason && (
              <p className="text-sm text-red-500">{errors.cancellation_reason.message}</p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              
              {t('تراجع')}
            </Button>
            <Button type="submit" variant="destructive" disabled={isPending}>
              {isPending ? t('جارٍ الإلغاء...') : t('تأكيد الإلغاء')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
