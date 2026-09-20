import { useEffect, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, UserCog } from 'lucide-react'
import { useUser, useUpdateUser } from '../hooks/useUsers'
import { updateUserSchema, type UpdateUserFormData } from '../schemas/user.schema'
import type { User, UpdateUserInput } from '../types/user.types'
import { isEmployeeUser } from '../utils/userRoles'
import { ProfileImageField } from './ProfileImageField'
import { RepresentativeCoverageField } from './RepresentativeCoverageField'
import { DepartmentSelect } from '@/features/departments/components/DepartmentSelect'
import { useDepartments } from '@/features/departments/hooks/useDepartments'
import { getDepartmentDisplayName } from '@/features/departments/utils/departmentLabels'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import {
  coverageAreasForUser,
  coveragePayload,
  extractCoverageAreaIds,
  isRepresentativeDepartment,
  mapCoverageFieldError,
} from '../utils/representativeCoverage'
import { t } from '@/i18n/t'


function toFormValues(user: User): UpdateUserFormData {
  return {
    name: user.name,
    email: user.email,
    password: '',
    password_confirmation: '',
    status: user.status,
    department_id: user.department_id,
    representative_coverage_area_ids: extractCoverageAreaIds(user),
    requires_representative_coverage: isRepresentativeDepartment(
      user.department_id,
      [],
      user.department
    ),
  }
}

export function UserEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const userId = id ? parseInt(id, 10) : 0

  const { data: user, isLoading: isLoadingUser } = useUser(userId)
  const { mutate: updateUser, isPending } = useUpdateUser()
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [imageError, setImageError] = useState<string | undefined>()

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UpdateUserFormData>({
    resolver: zodResolver(updateUserSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      password_confirmation: '',
      status: 1,
      department_id: null,
      representative_coverage_area_ids: [],
      requires_representative_coverage: false,
    },
  })

  useEffect(() => {
    if (user) {
      reset(toFormValues(user))
      setImageFile(null)
      setRemoveImage(false)
      setImageError(undefined)
    }
  }, [user, reset])

  const name = watch('name')
  const departmentId = watch('department_id')
  const showDepartment = user ? isEmployeeUser(user) : false
  const { data: departmentsData } = useDepartments({ per_page: 200, status: 'active' })
  const isRepresentative = isRepresentativeDepartment(
    departmentId,
    getPaginatedItems(departmentsData),
    user?.department
  )

  useEffect(() => {
    setValue('requires_representative_coverage', isRepresentative)
  }, [isRepresentative, setValue])

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (field === 'profile_image' || field === 'remove_profile_image') {
        setImageError(messages[0])
        continue
      }
      const coverageField = mapCoverageFieldError(field)
      setError((coverageField ?? field) as keyof UpdateUserFormData, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (data: UpdateUserFormData) => {
    if (!user) return
    setImageError(undefined)
    const payload: UpdateUserInput = {
      name: data.name,
      email: data.email,
      status: data.status,
    }
    if (data.password && data.password.length > 0) {
      payload.password = data.password
      payload.password_confirmation = data.password_confirmation
    }
    if (showDepartment) {
      const nextDepartmentId = data.department_id ?? null
      const currentDepartmentId = user.department_id ?? null
      if (nextDepartmentId !== currentDepartmentId) {
        payload.department_id = nextDepartmentId
      }
    }
    Object.assign(payload, coveragePayload(isRepresentative, data.representative_coverage_area_ids))
    if (imageFile) {
      payload.profile_image = imageFile
    } else if (removeImage) {
      payload.remove_profile_image = true
    }
    updateUser(
      { id: userId, data: payload },
      { onSuccess: () => navigate(`/users/${userId}`), onError: applyServerErrors }
    )
  }

  if (isLoadingUser) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!user) {
    return <div className="p-8 text-center text-slate-500">{t('المستخدم غير موجود')}</div>
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/users" className="hover:text-navy-700 transition-colors">
              
              {t('المستخدمون')}
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>{t('تعديل مستخدم')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{t('تعديل:')} {user.name}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('تحديث بيانات المستخدم في النظام')}</p>
        </div>
        <Link to={`/users/${userId}`}>
          <Button variant="outline">{t('العودة للتفاصيل')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card">
          <div className="rounded-t-2xl bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <UserCog className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">{t('بيانات المستخدم')}</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <ProfileImageField
                name={name || user.name}
                currentUrl={user.profile_image_url}
                file={imageFile}
                removeCurrent={removeImage}
                onFileChange={(file) => {
                  setImageError(undefined)
                  setImageFile(file)
                  if (file) setRemoveImage(false)
                }}
                onRemoveCurrent={() => {
                  setImageError(undefined)
                  setImageFile(null)
                  setRemoveImage(true)
                }}
                error={imageError}
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('الاسم الكامل')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name')} />
              {errors.name && <p className="text-sm text-red-500">{t(errors.name.message)}</p>}
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('البريد الإلكتروني')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('email')} type="email" dir="ltr" />
              {errors.email && <p className="text-sm text-red-500">{t(errors.email.message)}</p>}
            </div>
            {showDepartment && (
              <div className="space-y-2 md:col-span-2">
                <Label>{t('القسم')}</Label>
                <Controller
                  name="department_id"
                  control={control}
                  render={({ field }) => (
                    <DepartmentSelect
                      value={field.value ?? null}
                      onChange={(id) => {
                        field.onChange(id)
                        const nextIsRep = isRepresentativeDepartment(
                          id,
                          getPaginatedItems(departmentsData),
                          user.department
                        )
                        setValue('requires_representative_coverage', nextIsRep)
                        if (!nextIsRep) {
                          setValue('representative_coverage_area_ids', [])
                        }
                      }}
                      allowEmpty
                      emptyLabel={t('بدون قسم')}
                      selectedLabel={getDepartmentDisplayName(user.department)}
                    />
                  )}
                />
                {errors.department_id && (
                  <p className="text-sm text-red-500">{t(errors.department_id.message)}</p>
                )}
              </div>
            )}
            {showDepartment && isRepresentative ? (
              <Controller
                name="representative_coverage_area_ids"
                control={control}
                render={({ field }) => (
                  <RepresentativeCoverageField
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.representative_coverage_area_ids?.message}
                    disabled={isPending}
                    selectedAreas={coverageAreasForUser(user)}
                  />
                )}
              />
            ) : null}
            <div className="space-y-2">
              <Label>{t('الحالة')}</Label>
              <select
                {...register('status', { setValueAs: (v) => Number(v) })}
                className="input h-10 w-full"
              >
                <option value={1}>{t('نشط')}</option>
                <option value={0}>{t('غير نشط')}</option>
              </select>
            </div>
            <div className="md:col-span-2 border-t border-slate-100 pt-4 mt-1">
              <p className="text-sm text-slate-500 mb-3">
                
                {t('اترك حقول كلمة المرور فارغة إذا لم ترغب في تغييرها')}
              </p>
            </div>
            <div className="space-y-2">
              <Label>{t('كلمة المرور الجديدة')}</Label>
              <Input {...register('password')} type="password" dir="ltr" autoComplete="new-password" />
              {errors.password && (
                <p className="text-sm text-red-500">{t(errors.password.message)}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('تأكيد كلمة المرور الجديدة')}</Label>
              <Input
                {...register('password_confirmation')}
                type="password"
                dir="ltr"
                autoComplete="new-password"
              />
              {errors.password_confirmation && (
                <p className="text-sm text-red-500">{t(errors.password_confirmation.message)}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to={`/users/${userId}`}>
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            
            {t('حفظ التعديلات')}
          </Button>
        </div>
      </form>
    </div>
  )
}
