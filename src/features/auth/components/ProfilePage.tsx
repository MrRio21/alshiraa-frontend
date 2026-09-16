import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, User, Lock } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useUpdateProfile } from '../hooks/useUpdateProfile'
import { useChangePassword } from '../hooks/useChangePassword'
import {
  updateProfileSchema,
  type UpdateProfileFormData,
} from '../schemas/updateProfile.schema'
import {
  changePasswordSchema,
  type ChangePasswordFormData,
} from '../schemas/changePassword.schema'
import { ProfileImageField } from '@/features/users/components/ProfileImageField'
import { getDepartmentDisplayName } from '@/features/departments/utils/departmentLabels'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { getUserAccountStatusLabel, isUserActive } from '@/features/users/utils/userStatus'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'

export function ProfilePage() {
  const { user } = useAuth()
  const { mutate: saveProfile, isPending: isSavingProfile } = useUpdateProfile()
  const { mutate: savePassword, isPending: isSavingPassword } = useChangePassword()
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [imageError, setImageError] = useState<string | undefined>()

  const profileForm = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: '', email: '' },
  })

  const passwordForm = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      current_password: '',
      password: '',
      password_confirmation: '',
    },
  })

  useEffect(() => {
    if (user) {
      profileForm.reset({ name: user.name, email: user.email })
    }
  }, [user, profileForm])

  useEffect(() => {
    setImageFile(null)
    setRemoveImage(false)
    setImageError(undefined)
  }, [user?.profile_image_url])

  if (!user) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-slide-up">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('الملف الشخصي')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">{t('إدارة بيانات حسابك وكلمة المرور')}</p>
      </div>

      <div className="card p-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <ProfileImageField
            name={user.name}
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
            disabled={isSavingProfile}
          />
        </div>
        {(imageFile || removeImage) && (
          <div className="mb-4 flex justify-end">
            <Button
              type="button"
              disabled={isSavingProfile}
              className="min-w-[140px]"
              onClick={() => {
                setImageError(undefined)
                saveProfile(
                  imageFile
                    ? { profile_image: imageFile }
                    : { remove_profile_image: true },
                  {
                    onSuccess: () => {
                      setImageFile(null)
                      setRemoveImage(false)
                    },
                    onError: (error) => {
                      const fieldErrors = getValidationErrors(error)
                      const message =
                        fieldErrors?.profile_image?.[0] ??
                        fieldErrors?.remove_profile_image?.[0]
                      if (message) setImageError(message)
                    },
                  }
                )
              }}
            >
              {isSavingProfile && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
              
              {t('حفظ الصورة')}
            </Button>
          </div>
        )}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div>
            <p className="font-semibold text-slate-800">{user.name}</p>
            <p className="text-sm text-slate-500" dir="ltr">
              {user.email}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              
              {t('القسم:')} {getDepartmentDisplayName(user.department)}
            </p>
          </div>
          <StatusBadge
            variant={isUserActive(user) ? 'success' : 'danger'}
            label={getUserAccountStatusLabel(user)}
          />
        </div>
        {user.roles.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {user.roles.map((role) => (
              <span
                key={role}
                className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
              >
                {role}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-4">
          <User className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('تحديث البيانات')}</h2>
        </div>
        <form
          className="space-y-4 p-6"
          onSubmit={profileForm.handleSubmit((data) => saveProfile(data))}
        >
          <div className="space-y-2">
            <Label htmlFor="profile-name">{t('الاسم')}</Label>
            <Input id="profile-name" {...profileForm.register('name')} />
            {profileForm.formState.errors.name && (
              <p className="text-sm text-red-500">{profileForm.formState.errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-email">{t('البريد الإلكتروني')}</Label>
            <Input id="profile-email" type="email" dir="ltr" {...profileForm.register('email')} />
            {profileForm.formState.errors.email && (
              <p className="text-sm text-red-500">{profileForm.formState.errors.email.message}</p>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={isSavingProfile} className="min-w-[140px]">
              {isSavingProfile && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
              
              {t('حفظ التغييرات')}
            </Button>
          </div>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-4">
          <Lock className="h-5 w-5 text-navy-700" />
          <h2 className="font-semibold text-slate-800">{t('تغيير كلمة المرور')}</h2>
        </div>
        <form
          className="space-y-4 p-6"
          onSubmit={passwordForm.handleSubmit((data) =>
            savePassword(data, {
              onSuccess: () => passwordForm.reset(),
            })
          )}
        >
          <div className="space-y-2">
            <Label htmlFor="current-password">{t('كلمة المرور الحالية')}</Label>
            <Input
              id="current-password"
              type="password"
              dir="ltr"
              {...passwordForm.register('current_password')}
            />
            {passwordForm.formState.errors.current_password && (
              <p className="text-sm text-red-500">
                {passwordForm.formState.errors.current_password.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">{t('كلمة المرور الجديدة')}</Label>
            <Input
              id="new-password"
              type="password"
              dir="ltr"
              {...passwordForm.register('password')}
            />
            {passwordForm.formState.errors.password && (
              <p className="text-sm text-red-500">
                {passwordForm.formState.errors.password.message}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">{t('تأكيد كلمة المرور')}</Label>
            <Input
              id="confirm-password"
              type="password"
              dir="ltr"
              {...passwordForm.register('password_confirmation')}
            />
            {passwordForm.formState.errors.password_confirmation && (
              <p className="text-sm text-red-500">
                {passwordForm.formState.errors.password_confirmation.message}
              </p>
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={isSavingPassword} className="min-w-[140px]">
              {isSavingPassword && <Loader2 className="ms-2 h-4 w-4 animate-spin" />}
              
              {t('تغيير كلمة المرور')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
