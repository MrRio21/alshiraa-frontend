import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Anchor } from 'lucide-react'
import { toast } from 'sonner'
import { usePort, useCreatePort, useUpdatePort } from '../hooks/usePorts'
import { portSchema, type PortFormInput } from '../schemas/port.schema'
import type { CreatePortInput, UpdatePortInput } from '../types/port.type'
import { CountrySelect } from '@/features/countries/components/CountrySelect'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'

function localizePortFieldError(field: string, message: string): string {
  if (field === 'code' && /taken|unique|مستخدم|موجود/i.test(message)) {
    return t('هذا الكود مستخدم مسبقاً. اختر كوداً مختلفاً.')
  }
  return message
}

const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

const CREATE_DEFAULTS: PortFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  port_type: 'sea',
  country_id: 0,
  city_id: null,
  is_active: true,
}

export function PortFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const portId = id ? parseInt(id, 10) : 0
  const { data: port, isLoading } = usePort(isEdit ? portId : undefined)
  const { mutate: createPort, isPending: isCreating } = useCreatePort()
  const { mutate: updatePort, isPending: isUpdating } = useUpdatePort()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm<PortFormInput>({
    resolver: zodResolver(portSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  const countryId = watch('country_id')

  useEffect(() => {
    if (port) {
      reset({
        code: port.code,
        name_ar: port.name_ar,
        name_en: port.name_en ?? '',
        port_type: port.port_type ?? 'sea',
        country_id: port.country_id ?? 0,
        city_id: port.city_id ?? null,
        is_active: isEntityActive(port),
      })
    }
  }, [port, reset])

  const toPayload = (data: PortFormInput): CreatePortInput => ({
    code: data.code,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    port_type: data.port_type,
    country_id: data.country_id,
    city_id: data.city_id || null,
    is_active: data.is_active !== false,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof PortFormInput, {
        type: 'server',
        message: localizePortFieldError(field, messages[0]),
      })
    }
  }

  const onInvalid = () => {
    toast.error(t('أكمل الحقول المطلوبة (الكود، الاسم بالعربية، والدولة)'))
  }

  const onSubmit = (data: PortFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updatePort(
        { id: portId, data: payload as UpdatePortInput },
        { onSuccess: () => navigate('/ports'), onError: applyServerErrors }
      )
    } else {
      createPort(payload, {
        onSuccess: () => navigate('/ports', { state: { createdCode: payload.code } }),
        onError: applyServerErrors,
      })
    }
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
          <Link to="/ports" className="hover:text-navy-700">
            
            {t('الموانئ')}
          </Link>
          <ChevronLeft className="h-4 w-4" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${port?.name_ar}` : t('إضافة ميناء')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Anchor className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات الميناء')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>
              
              {t('الكود')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('code')} dir="ltr" className="font-mono" />
            <p className="text-xs text-slate-400">{t('يجب أن يكون فريداً — لا يمكن تكرار كود ميناء موجود')}</p>
            {errors.code && <p className="text-sm text-red-500">{errors.code.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              
              {t('النوع')} <span className="text-red-500">*</span>
            </Label>
            <select className={selectClassName} {...register('port_type')}>
              <option value="sea">{t('بحري')}</option>
              <option value="air">{t('جوي')}</option>
              <option value="land">{t('بري')}</option>
            </select>
            {errors.port_type && (
              <p className="text-sm text-red-500">{errors.port_type.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>
              
              {t('الاسم بالعربية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_ar')} />
            {errors.name_ar && (
              <p className="text-sm text-red-500">{errors.name_ar.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>
              
              {t('الاسم بالإنجليزية')}{' '}
              <span className="font-normal text-slate-400">{t('(اختياري)')}</span>
            </Label>
            <Input {...register('name_en')} dir="ltr" />
            <p className="text-xs text-slate-400">
              
              {t('غير مطلوب للحفظ — يفيد عند البحث بالإنجليزية لاحقاً')}
            </p>
          </div>
          <div className="space-y-2">
            <Label>
              
              {t('الدولة')} <span className="text-red-500">*</span>
            </Label>
            <Controller
              name="country_id"
              control={control}
              render={({ field }) => (
                <CountrySelect
                  value={field.value || null}
                  onChange={(id) => {
                    field.onChange(id ?? 0)
                    setValue('city_id', null)
                  }}
                  allowEmpty
                />
              )}
            />
            {errors.country_id && (
              <p className="text-sm text-red-500">{errors.country_id.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t('المدينة')}</Label>
            <Controller
              name="city_id"
              control={control}
              render={({ field }) => (
                <CitySelect
                  value={field.value ?? null}
                  onChange={field.onChange}
                  countryId={countryId || null}
                  allowEmpty
                  emptyLabel={t('— اختياري —')}
                />
              )}
            />
          </div>
          <div className="space-y-2">
            <Label>{t('الحالة')}</Label>
            <Controller
              name="is_active"
              control={control}
              render={({ field }) => (
                <select
                  className={selectClassName}
                  value={field.value ? 'true' : 'false'}
                  onChange={(e) => field.onChange(e.target.value === 'true')}
                >
                  <option value="true">{t('نشط')}</option>
                  <option value="false">{t('غير نشط')}</option>
                </select>
              )}
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/ports">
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
