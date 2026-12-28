import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Building2 } from 'lucide-react'
import {
  useCreateDepartment,
  useDepartment,
  useUpdateDepartment,
} from '../hooks/useDepartments'
import { departmentSchema, type DepartmentFormInput } from '../schemas/department.schema'
import type { CreateDepartmentInput, UpdateDepartmentInput } from '../types/department.type'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { selectBoolean } from '@/lib/formBoolean'

const selectClassName = 'input w-full'

const CREATE_DEFAULTS: DepartmentFormInput = {
  code: '',
  name_ar: '',
  name_en: '',
  is_active: true,
}

export function DepartmentFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const departmentId = id ? parseInt(id, 10) : 0
  const { data: department, isLoading } = useDepartment(isEdit ? departmentId : undefined)
  const { mutate: createDepartment, isPending: isCreating } = useCreateDepartment()
  const { mutate: updateDepartment, isPending: isUpdating } = useUpdateDepartment()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<DepartmentFormInput>({
    resolver: zodResolver(departmentSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (department) {
      reset({
        code: department.code,
        name_ar: department.name_ar,
        name_en: department.name_en,
        is_active: department.is_active,
      })
    }
  }, [department, reset])

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof DepartmentFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: DepartmentFormInput) => {
    const payload: CreateDepartmentInput = {
      code: data.code,
      name_ar: data.name_ar,
      name_en: data.name_en,
      is_active: data.is_active,
    }
    if (isEdit) {
      updateDepartment(
        { id: departmentId, data: payload as UpdateDepartmentInput },
        { onSuccess: () => navigate('/departments'), onError: applyServerErrors }
      )
    } else {
      createDepartment(payload, {
        onSuccess: () => navigate('/departments'),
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
          <Link to="/admin" className="hover:text-navy-700">
            
            {t('الإدارة')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <Link to="/departments" className="hover:text-navy-700">
            
            {t('الأقسام')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${department?.name_ar}` : t('إضافة قسم جديد')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <Building2 className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات القسم')}</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>
              
              {t('الكود')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('code')} dir="ltr" placeholder="quality" />
            {errors.code && <p className="text-sm text-red-500">{errors.code.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              
              {t('الحالة')} <span className="text-red-500">*</span>
            </Label>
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
            {errors.name_ar && <p className="text-sm text-red-500">{errors.name_ar.message}</p>}
          </div>
          <div className="space-y-2">
            <Label>
              
              {t('الاسم بالإنجليزية')} <span className="text-red-500">*</span>
            </Label>
            <Input {...register('name_en')} dir="ltr" />
            {errors.name_en && <p className="text-sm text-red-500">{errors.name_en.message}</p>}
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <Link to="/departments">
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
