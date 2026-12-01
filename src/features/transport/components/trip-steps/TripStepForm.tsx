import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { ListPlus, Loader2, Pencil, Plus } from 'lucide-react'
import { getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormSectionCard } from '../shared/FormSectionCard'
import { applyServerValidationErrors } from '../../utils/applyServerValidationErrors'
import {
  useCreateTripStep,
  useTripStepRoleOptions,
  useUpdateTripStep,
} from '../../hooks/useTransportTripSteps'
import type { TransportTripStep } from '../../types/transportTripStep.type'
import { t } from '@/i18n/t'

interface TripStepFormValues {
  name_ar: string
  name_en: string
  description: string
  role_ids: number[]
}

const EMPTY: TripStepFormValues = { name_ar: '', name_en: '', description: '', role_ids: [] }

function toValues(step: TransportTripStep | null): TripStepFormValues {
  if (!step) return EMPTY
  return {
    name_ar: step.name_ar,
    name_en: step.name_en ?? '',
    description: step.description ?? '',
    role_ids: step.roles.map((role) => role.id),
  }
}

interface TripStepFormProps {
  editing: TransportTripStep | null
  onDone: () => void
}

/** Add a step, or edit the one picked from the list. */
export function TripStepForm({ editing, onDone }: TripStepFormProps) {
  const { data: roles = [], isLoading: rolesLoading } = useTripStepRoleOptions()
  const { mutate: createStep, isPending: isCreating } = useCreateTripStep()
  const { mutate: updateStep, isPending: isUpdating } = useUpdateTripStep()
  const isSaving = isCreating || isUpdating

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<TripStepFormValues>({ defaultValues: toValues(editing) })

  useEffect(() => {
    reset(toValues(editing))
  }, [editing, reset])

  const onSubmit = (values: TripStepFormValues) => {
    const payload = {
      name_ar: values.name_ar.trim(),
      name_en: values.name_en.trim() || null,
      description: values.description.trim() || null,
      role_ids: values.role_ids,
    }
    const onError = (error: unknown) => {
      const validation = getValidationErrors(error)
      if (!validation) return
      // `role_ids.0` style keys belong to the roles group.
      const mapped = Object.fromEntries(
        Object.entries(validation).map(([key, messages]) => [
          key.startsWith('role_ids') ? 'role_ids' : key,
          messages,
        ])
      )
      applyServerValidationErrors(mapped, setError)
    }

    if (editing) {
      updateStep({ id: editing.id, data: payload }, { onSuccess: onDone, onError })
    } else {
      createStep(payload, { onSuccess: () => reset(EMPTY), onError })
    }
  }

  return (
    <FormSectionCard
      icon={editing ? <Pencil className="h-5 w-5" /> : <ListPlus className="h-5 w-5" />}
      title={editing ? `${t('تعديل')}: ${editing.name_ar}` : t('إضافة خطوة')}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="trip-step-name-ar">
            {t('اسم الخطوة بالعربية')} <span className="text-brand-red">*</span>
          </Label>
          <Input
            id="trip-step-name-ar"
            placeholder={t('مثال: تم قبول الشحنة')}
            {...register('name_ar', { required: t('مطلوب') })}
          />
          {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="trip-step-name-en">{t('اسم الخطوة بالإنجليزية')}</Label>
          <Input id="trip-step-name-en" dir="ltr" {...register('name_en')} />
          {errors.name_en && <p className="text-sm text-red-500">{errors.name_en.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="trip-step-description">{t('الوصف')}</Label>
          <textarea
            id="trip-step-description"
            className="input w-full min-h-[72px]"
            placeholder={t('ما الذي يحدث في هذه الخطوة؟ (اختياري)')}
            {...register('description')}
          />
          {errors.description && (
            <p className="text-sm text-red-500">{errors.description.message}</p>
          )}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-navy-900">
            {t('تظهر لـ')} <span className="text-brand-red">*</span>
          </legend>
          <p className="text-xs text-brand-steel">{t('اختر الأدوار التي ترى هذه الخطوة.')}</p>
          <Controller
            control={control}
            name="role_ids"
            rules={{ validate: (ids) => ids.length > 0 || t('اختر دوراً واحداً على الأقل') }}
            render={({ field }) => (
              <div className="flex flex-wrap gap-2 pt-1">
                {rolesLoading && <Loader2 className="h-4 w-4 animate-spin text-brand-steel" />}
                {roles.map((role) => {
                  const checked = field.value.includes(role.id)
                  return (
                    <button
                      key={role.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() =>
                        field.onChange(
                          checked
                            ? field.value.filter((id) => id !== role.id)
                            : [...field.value, role.id]
                        )
                      }
                      className={cn(
                        'rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ring-inset transition-colors',
                        checked
                          ? 'bg-navy-700 text-white ring-navy-700'
                          : 'bg-white text-navy-600 ring-navy-100 hover:bg-navy-50'
                      )}
                    >
                      {role.label}
                    </button>
                  )
                })}
              </div>
            )}
          />
          {errors.role_ids && <p className="text-sm text-red-500">{errors.role_ids.message}</p>}
        </fieldset>

        <div className="flex gap-2 pt-1">
          <Button type="submit" disabled={isSaving} className="flex-1">
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : editing ? null : (
              <Plus className="h-4 w-4" />
            )}
            {editing ? t('حفظ التعديل') : t('إضافة الخطوة')}
          </Button>
          {editing && (
            <Button type="button" variant="outline" onClick={onDone}>
              {t('إلغاء')}
            </Button>
          )}
        </div>
      </form>
    </FormSectionCard>
  )
}
