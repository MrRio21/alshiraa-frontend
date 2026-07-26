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
  assignResponsibleUserSchema,
  type AssignResponsibleUserFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { EmployeeUserSelect } from '../shared/EmployeeUserSelect'
import { useAssignTransportOrderResponsible } from '../../hooks/useTransportOrders'
import type { TransportOrder } from '../../types/transportOrder.type'

interface AssignResponsibleUserDialogProps {
  order: TransportOrder
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AssignResponsibleUserDialog({
  order,
  open,
  onOpenChange,
}: AssignResponsibleUserDialogProps) {
  const { mutate, isPending } = useAssignTransportOrderResponsible()
  const {
    handleSubmit,
    setValue,
    watch,
    setError,
    reset,
    formState: { errors },
  } = useForm<AssignResponsibleUserFormInput>({
    resolver: zodResolver(assignResponsibleUserSchema),
    defaultValues: {
      assigned_to: order.assigned_to ?? undefined,
    },
  })

  const assignedTo = watch('assigned_to')

  const onSubmit = (data: AssignResponsibleUserFormInput) => {
    mutate(
      { id: order.id, data },
      {
        onSuccess: () => {
          onOpenChange(false)
          reset({ assigned_to: data.assigned_to })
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
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>تعيين المسؤول</DialogTitle>
          <DialogDescription>
            تعيين مستخدم داخلي مسؤول عن متابعة طلب النقل{' '}
            <span dir="ltr" className="font-mono">
              {order.order_number}
            </span>
            . هذا لا يعيّن سائقاً أو مركبة.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>المستخدم المسؤول</Label>
            <EmployeeUserSelect
              value={assignedTo ?? null}
              onChange={(value) => setValue('assigned_to', value ?? 0, { shouldValidate: true })}
              selectedLabel={order.assigned_to_user?.name}
            />
            {errors.assigned_to && (
              <p className="text-sm text-red-500">{errors.assigned_to.message}</p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'جارٍ الحفظ...' : 'تعيين'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
