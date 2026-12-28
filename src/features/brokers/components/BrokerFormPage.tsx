import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Handshake } from 'lucide-react'
import { useBroker, useCreateBroker, useUpdateBroker } from '../hooks/useBrokers'
import { brokerSchema, toBrokerPayload, type BrokerFormInput } from '../schemas/broker.schema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: BrokerFormInput = {
  name_ar: '',
  name_en: '',
  phone: '',
  percentage: 0,
  address: '',
  is_active: true,
}

export function BrokerFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const brokerId = id ? parseInt(id, 10) : 0
  const { data: broker, isLoading } = useBroker(isEdit ? brokerId : undefined)
  const { mutate: createBroker, isPending: isCreating } = useCreateBroker()
  const { mutate: updateBroker, isPending: isUpdating } = useUpdateBroker()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<BrokerFormInput>({
    resolver: zodResolver(brokerSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (!broker) return
    reset({
      name_ar: broker.name_ar ?? '',
      name_en: broker.name_en ?? '',
      phone: broker.phone ?? '',
      percentage: broker.percentage == null ? 0 : Number(broker.percentage),
      address: broker.address ?? '',
      is_active: isEntityActive(broker),
    })
  }, [broker, reset])

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof BrokerFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: BrokerFormInput) => {
    const payload = toBrokerPayload(data)
    if (isEdit) {
      updateBroker(
        { id: brokerId, data: payload },
        { onSuccess: () => navigate('/brokers'), onError: applyServerErrors }
      )
      return
    }
    createBroker(payload, {
      onSuccess: () => navigate('/brokers'),
      onError: applyServerErrors,
    })
  }

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/brokers" className="hover:text-navy-700">
            {t('الوسطاء')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `${t('تعديل')}: ${broker?.name_ar}` : t('إضافة وسيط')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Handshake className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات الوسيط')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>
              {t('الاسم بالعربية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_ar')} />
            {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              {t('الاسم بالإنجليزية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_en')} dir="ltr" />
            {errors.name_en && <p className="text-sm text-red-500">{errors.name_en.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              {t('الهاتف')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('phone')} dir="ltr" />
            {errors.phone && <p className="text-sm text-red-500">{errors.phone.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              {t('النسبة %')} <span className="text-red-500">*</span>
            </Label>
            <Input
              type="number"
              step="0.01"
              min={0}
              max={100}
              dir="ltr"
              {...register('percentage', {
                setValueAs: (v: string) =>
                  v === '' || Number.isNaN(Number(v)) ? undefined : Number(v),
              })}
            />
            {errors.percentage && (
              <p className="text-sm text-red-500">{errors.percentage.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t('الحالة')}</Label>
            <select
              className={selectClassName}
              {...register('is_active', {
                setValueAs: selectBoolean,
              })}
            >
              <option value="true">{t('نشط')}</option>
              <option value="false">{t('غير نشط')}</option>
            </select>
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>
              {t('العنوان')} <span className="text-slate-400 text-xs">({t('اختياري')})</span>
            </Label>
            <textarea className="input min-h-[88px] w-full" {...register('address')} />
            {errors.address && <p className="text-sm text-red-500">{errors.address.message}</p>}
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/brokers">
            <Button type="button" variant="outline">
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[140px]">
            {isPending && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
            {isEdit ? t('حفظ') : t('إنشاء')}
          </Button>
        </div>
      </form>
    </div>
  )
}
