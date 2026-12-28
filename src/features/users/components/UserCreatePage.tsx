import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, ChevronLeft, UserCog, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useCreateUser } from '../hooks/useUsers'
import { createUserSchema, type CreateUserFormData } from '../schemas/user.schema'
import type { CreateUserInput } from '../types/user.types'
import { ProfileImageField } from './ProfileImageField'
import { EmployeeAccountCreateForm } from './EmployeeAccountCreateForm'
import { useAuthStore } from '@/store/authStore'
import { DepartmentSelect } from '@/features/departments/components/DepartmentSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'


const DEFAULTS: CreateUserFormData = {
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  department_id: null,
  role: 'super-admin',
}

const ACCOUNT_ROLES: { value: CreateUserFormData['role']; label: string; hint: string }[] = [
  { value: 'super-admin', label: 'سوبر أدمن', hint: 'كل الصلاحيات ما عدا صلاحيات المطوّر' },
  { value: 'developer', label: 'مطوّر', hint: 'كل الصلاحيات، وإدارة حسابات المطوّرين' },
]

export function UserCreatePage() {
  const navigate = useNavigate()
  const { mutate: createUser, isPending } = useCreateUser()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canCreateEmployeeAccount = hasPermission('employees.create-account')
  const canCreatePrivileged = hasPermission('auth.register')
  // Staff accounts belong to an HR employee; super-admin / developer accounts are dev-only.
  const [accountKind, setAccountKind] = useState<'employee' | 'privileged'>(
    canCreateEmployeeAccount ? 'employee' : 'privileged'
  )
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imageError, setImageError] = useState<string | undefined>()
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    setError,
    watch,
    formState: { errors },
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: DEFAULTS,
  })

  const name = watch('name')

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (field === 'profile_image') {
        setImageError(messages[0])
        continue
      }
      if (field.startsWith('roles')) {
        setError('role', { type: 'server', message: messages[0] })
        continue
      }
      setError(field as keyof CreateUserFormData, {
        type: 'server',
        message: messages[0],
      })
    }
  }

  const onSubmit = (data: CreateUserFormData) => {
    setImageError(undefined)
    const payload: CreateUserInput = {
      name: data.name,
      email: data.email,
      password: data.password,
      password_confirmation: data.password_confirmation,
      roles: [data.role],
    }
    if (data.department_id) payload.department_id = data.department_id
    if (imageFile) payload.profile_image = imageFile
    createUser(payload, { onSuccess: () => navigate('/users'), onError: applyServerErrors })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/users" className="hover:text-navy-700 transition-colors">
              
              {t('المستخدمون')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{t('إضافة مستخدم')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{t('إضافة مستخدم جديد')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            
            {accountKind === 'employee'
              ? t('حساب الدخول يُربط بموظف من الموارد البشرية.')
              : t('حساب سوبر أدمن أو مطوّر بدون موظف — للمطوّر فقط.')}
          </p>
        </div>
        <Link to="/users">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      {canCreateEmployeeAccount && canCreatePrivileged && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('نوع الحساب')}>
          {([
            { value: 'employee', label: 'حساب موظف' },
            { value: 'privileged', label: 'سوبر أدمن / مطوّر' },
          ] as const).map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={accountKind === option.value}
              onClick={() => setAccountKind(option.value)}
              className={`rounded-lg border px-4 py-2 text-sm transition-colors ${
                accountKind === option.value
                  ? 'border-navy-700 bg-navy-50 font-semibold text-navy-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t(option.label)}
            </button>
          ))}
        </div>
      )}

      {accountKind === 'employee' ? (
        <EmployeeAccountCreateForm />
      ) : (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card">
          <div className="rounded-t-2xl bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <UserCog className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">{t('بيانات المستخدم')}</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>
                
                {t('الاسم الكامل')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name')} placeholder={t('محمد أحمد')} />
              {errors.name && <p className="text-sm text-red-500">{t(errors.name.message)}</p>}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>
                
                {t('البريد الإلكتروني')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('email')} type="email" placeholder="user@example.com" dir="ltr" />
              {errors.email && <p className="text-sm text-red-500">{t(errors.email.message)}</p>}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>
                {t('نوع الحساب')} <span className="text-red-500">*</span>
              </Label>
              <Controller
                name="role"
                control={control}
                render={({ field }) => (
                  <div role="radiogroup" aria-label={t('نوع الحساب')} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {ACCOUNT_ROLES.map((option) => {
                      const selected = field.value === option.value
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => field.onChange(option.value)}
                          className={`rounded-xl border px-4 py-3 text-start transition-colors ${
                            selected
                              ? 'border-navy-600 bg-navy-50 ring-1 ring-navy-600'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2 font-semibold text-slate-800">
                            <ShieldCheck className="h-4 w-4 text-navy-700" />
                            {t(option.label)}
                          </span>
                          <span className="mt-1 block text-xs text-slate-500">{t(option.hint)}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              />
              {errors.role && <p className="text-sm text-red-500">{t(errors.role.message)}</p>}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>{t('القسم')}</Label>
              <Controller
                name="department_id"
                control={control}
                render={({ field }) => (
                  <DepartmentSelect
                    value={field.value ?? null}
                    onChange={(id) => field.onChange(id)}
                    allowEmpty
                    emptyLabel={t('بدون قسم')}
                  />
                )}
              />
              <p className="text-xs text-slate-500">
                
                {t('اختياري. يمكن تركه فارغًا لحسابات الإدارة مثل المدير والسوبر أدمن.')}
              </p>
              {errors.department_id && (
                <p className="text-sm text-red-500">{t(errors.department_id.message)}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('كلمة المرور')} <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="new-password"
                  className="pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? t('إخفاء كلمة المرور') : t('إظهار كلمة المرور')}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-sm text-red-500">{t(errors.password.message)}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                
                {t('تأكيد كلمة المرور')} <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  {...register('password_confirmation')}
                  type={showPasswordConfirmation ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="new-password"
                  className="pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordConfirmation((visible) => !visible)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={
                    showPasswordConfirmation ? t('إخفاء تأكيد كلمة المرور') : t('إظهار تأكيد كلمة المرور')
                  }
                >
                  {showPasswordConfirmation ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password_confirmation && (
                <p className="text-sm text-red-500">{t(errors.password_confirmation.message)}</p>
              )}
            </div>
            <div className="md:col-span-2">
              <ProfileImageField
                name={name}
                file={imageFile}
                removeCurrent={false}
                onFileChange={(file) => {
                  setImageError(undefined)
                  setImageFile(file)
                }}
                onRemoveCurrent={() => setImageFile(null)}
                error={imageError}
                disabled={isPending}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/users">
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            
            {t('إنشاء مستخدم')}
          </Button>
        </div>
      </form>
      )}
    </div>
  )
}
