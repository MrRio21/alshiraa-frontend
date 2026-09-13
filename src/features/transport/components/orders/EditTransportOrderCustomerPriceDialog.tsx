import { useState } from 'react'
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
import { Can } from '@/components/shared/Can'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import {
  updateTransportOrderCustomerPriceSchema,
  type UpdateTransportOrderCustomerPriceFormInput,
} from '../../schemas/transportOrder.schema'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import { useUpdateTransportOrder } from '../../hooks/useTransportOrders'
import {
  canEditTransportOrderCustomerPrice,
  formatTransportMoney,
  isBelowContractMinimum,
} from '../../utils/transportOrder.helpers'
import { TRANSPORT_ORDER_PERMISSIONS } from '../../constants/transportOrder.constants'
import type { TransportOrder } from '../../types/transportOrder.type'
import { t } from '@/i18n/t'

function toFormPrice(value: string | number | null | undefined): number | undefined {
  if (value == null || value === '') return undefined
  const numeric = typeof value === 'number' ? value : Number.parseFloat(String(value))
  return Number.isNaN(numeric) ? undefined : numeric
}

interface EditTransportOrderCustomerPriceDialogProps {
  order: TransportOrder
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditTransportOrderCustomerPriceDialog({
  order,
  open,
  onOpenChange,
}: EditTransportOrderCustomerPriceDialogProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const { mutate, isPending } = useUpdateTransportOrder()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    watch,
    formState: { errors },
  } = useForm<UpdateTransportOrderCustomerPriceFormInput>({
    resolver: zodResolver(updateTransportOrderCustomerPriceSchema),
    defaultValues: { customer_price: toFormPrice(order.customer_price) },
  })

  const draftPrice = watch('customer_price')
  const belowFloor = isBelowContractMinimum(draftPrice, order.contract_minimum_price)

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      reset({ customer_price: toFormPrice(order.customer_price) })
      setFormError(null)
    }
    onOpenChange(nextOpen)
  }

  const onSubmit = (data: UpdateTransportOrderCustomerPriceFormInput) => {
    setFormError(null)
    mutate(
      {
        id: order.id,
        data: {
          customer_price: data.customer_price,
          currency_code: order.currency_code || 'SAR',
        },
      },
      {
        onSuccess: () => handleOpenChange(false),
        onError: (error) => {
          const validationErrors = getValidationErrors(error)
          if (validationErrors) {
            applyServerValidationErrors(validationErrors, setError)
            return
          }
          setFormError(getErrorMessage(error, t('فشل تحديث سعر العميل')))
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {order.customer_price != null && order.customer_price !== ''
              ? t('تعديل سعر العميل')
              : t('تعيين سعر العميل')}
          </DialogTitle>
          <DialogDescription>
            
            {t('الأمر')}{' '}
            <span dir="ltr" className="font-mono">
              {order.order_number}
            </span>
            
            {t('. الحد الأدنى من العقد يُطبَّق من النظام ولا يمكن تجاوزه.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="customer_price">{t('سعر العميل')}</Label>
            <div className="flex items-center gap-2">
              <input
                id="customer_price"
                type="number"
                step="0.01"
                min="0.01"
                className="input"
                dir="ltr"
                {...register('customer_price', { valueAsNumber: true })}
              />
              <span className="text-sm text-slate-500">{order.currency_code || 'SAR'}</span>
            </div>
            {errors.customer_price && (
              <p className="text-sm text-red-500">{errors.customer_price.message}</p>
            )}
            {order.contract_minimum_price != null && order.contract_minimum_price !== '' && (
              <p className={`text-xs ${belowFloor ? 'text-red-600' : 'text-slate-500'}`}>
                
                {t('الحد الأدنى للعقد:')}{' '}
                {formatTransportMoney(order.contract_minimum_price, order.currency_code)}
                {belowFloor ? t(' — السعر أقل من الحد الأدنى') : ''}
              </p>
            )}
          </div>

          {formError && <p className="text-sm text-red-500">{formError}</p>}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              
              {t('تراجع')}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? t('جارٍ الحفظ...') : t('حفظ السعر')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

interface TransportOrderCustomerPriceActionProps {
  order: TransportOrder
  compact?: boolean
}

export function TransportOrderCustomerPriceAction({
  order,
  compact = false,
}: TransportOrderCustomerPriceActionProps) {
  const [open, setOpen] = useState(false)
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canEdit =
    hasPermission(TRANSPORT_ORDER_PERMISSIONS.update) &&
    canEditTransportOrderCustomerPrice(order.status)

  if (!canEdit) return null

  return (
    <Can permission={TRANSPORT_ORDER_PERMISSIONS.update}>
      <Button
        type="button"
        variant={compact ? 'ghost' : 'outline'}
        size="sm"
        className={
          compact
            ? 'h-7 px-2 text-xs font-medium text-navy-700 hover:bg-navy-50 hover:text-navy-800'
            : undefined
        }
        onClick={() => setOpen(true)}
      >
        {order.customer_price != null && order.customer_price !== ''
          ? t('تعديل السعر')
          : t('تعيين السعر')}
      </Button>
      <EditTransportOrderCustomerPriceDialog order={order} open={open} onOpenChange={setOpen} />
    </Can>
  )
}

export function TransportOrderCustomerPriceBlock({
  order,
  compact = true,
}: {
  order: TransportOrder
  compact?: boolean
}) {
  const belowFloor = isBelowContractMinimum(order.customer_price, order.contract_minimum_price)

  return (
    <div className="inline-flex min-w-0 flex-wrap items-center gap-2">
      <span className={belowFloor ? 'font-semibold text-red-600' : 'font-semibold text-slate-900'}>
        {formatTransportMoney(order.customer_price, order.currency_code)}
        {belowFloor ? t(' (أقل من الحد الأدنى)') : ''}
      </span>
      <TransportOrderCustomerPriceAction order={order} compact={compact} />
    </div>
  )
}
