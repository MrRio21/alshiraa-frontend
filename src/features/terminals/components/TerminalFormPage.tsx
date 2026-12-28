import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Warehouse } from 'lucide-react'
import {
  useTerminal,
  useCreateTerminal,
  useUpdateTerminal,
} from '../hooks/useTerminals'
import { terminalSchema, type TerminalFormInput } from '../schemas/terminal.schema'
import type { CreateTerminalInput, UpdateTerminalInput } from '../types/terminal.type'
import { PortSelect } from '@/features/ports/components/PortSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { isEntityActive } from '@/features/master-data/utils/entityActive'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: TerminalFormInput = {
  port_id: 0,
  code: '',
  name_ar: '',
  name_en: '',
  is_active: true,
}

export function TerminalFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const terminalId = id ? parseInt(id, 10) : 0
  const { data: terminal, isLoading } = useTerminal(isEdit ? terminalId : undefined)
  const { mutate: createTerminal, isPending: isCreating } = useCreateTerminal()
  const { mutate: updateTerminal, isPending: isUpdating } = useUpdateTerminal()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<TerminalFormInput>({
    resolver: zodResolver(terminalSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (terminal) {
      reset({
        port_id: terminal.port_id,
        code: terminal.code ?? '',
        name_ar: terminal.name_ar,
        name_en: terminal.name_en ?? '',
        is_active: isEntityActive(terminal),
      })
    }
  }, [terminal, reset])

  const toPayload = (data: TerminalFormInput): CreateTerminalInput => ({
    port_id: data.port_id,
    code: data.code || null,
    name_ar: data.name_ar,
    name_en: data.name_en || null,
    is_active: data.is_active,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof TerminalFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: TerminalFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateTerminal(
        { id: terminalId, data: payload as UpdateTerminalInput },
        { onSuccess: () => navigate('/terminals'), onError: applyServerErrors }
      )
    } else {
      createTerminal(payload, {
        onSuccess: () => navigate('/terminals'),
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
          <Link to="/terminals" className="hover:text-navy-700">
            
            {t('المحطات')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${terminal?.name_ar}` : t('إضافة محطة')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Warehouse className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات المحطة')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label>
              
              {t('الميناء')} <span className="text-red-500">*</span>
            </Label>
            <Controller
              name="port_id"
              control={control}
              render={({ field }) => (
                <PortSelect
                  value={field.value || null}
                  onChange={(id) => field.onChange(id ?? 0)}
                  allowEmpty
                />
              )}
            />
            {errors.port_id && (
              <p className="text-sm text-red-500">{errors.port_id.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label>{t('الكود')}</Label>
            <Input {...register('code')} dir="ltr" className="font-mono" />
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
            <Label>{t('الاسم بالإنجليزية')}</Label>
            <Input {...register('name_en')} dir="ltr" />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/terminals">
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
