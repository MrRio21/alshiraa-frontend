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
  cancelTransportTripSchema,
  type CancelTransportTripFormInput,
} from '../../schemas/transportTrip.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useCancelTransportTrip } from '../../hooks/useTransportTrips'
import type { TransportTrip } from '../../types/transportTrip.type'
import { t } from '@/i18n/t'

interface CancelTransportTripDialogProps {
  trip: TransportTrip
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CancelTransportTripDialog({
  trip,
  open,
  onOpenChange,
}: CancelTransportTripDialogProps) {
  const { mutate, isPending } = useCancelTransportTrip()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<CancelTransportTripFormInput>({
    resolver: zodResolver(cancelTransportTripSchema),
    defaultValues: { notes: '' },
  })

  const onSubmit = (data: CancelTransportTripFormInput) => {
    mutate(
      { id: trip.id, data },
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
          <DialogTitle>{t('إلغاء الرحلة')}</DialogTitle>
          <DialogDescription>
            
            {t('سيتم إلغاء الرحلة')}{' '}
            <span dir="ltr" className="font-mono">
              {trip.trip_number}
            </span>
            {' '}{t('وإيقاف تنفيذها نهائياً. لا يمكن التراجع عن هذا الإجراء.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="notes">{t('ملاحظات')}</Label>
            <textarea
              id="notes"
              className="input min-h-[100px]"
              placeholder={t('ملاحظات الإلغاء (اختياري)...')}
              {...register('notes')}
            />
            {errors.notes && (
              <p className="text-sm text-red-500">{errors.notes.message}</p>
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
