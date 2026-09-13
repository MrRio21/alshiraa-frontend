import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { updateProfile, type UpdateProfileInput } from '../api/updateProfile'
import { useAuthStore } from '@/store/authStore'
import { authKeys } from '@/lib/query-keys'
import { API_CONFIG } from '@/lib/apiConfig'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'

export function useUpdateProfile() {
  const setAuth = useAuthStore((state) => state.setAuth)
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateProfileInput) => updateProfile(data),
    onSuccess: async (user) => {
      const token = localStorage.getItem(API_CONFIG.storageKeys.token)
      if (token) {
        setAuth(user, token)
      }
      queryClient.setQueryData(authKeys.me, user)
      await queryClient.invalidateQueries({ queryKey: authKeys.me })
      await queryClient.refetchQueries({ queryKey: authKeys.me })
      toast.success(t('تم تحديث الملف الشخصي بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث الملف الشخصي')))
    },
  })
}
