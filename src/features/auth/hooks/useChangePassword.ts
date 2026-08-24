import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { changePassword, type ChangePasswordInput } from '../api/changePassword'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'

export function useChangePassword() {
  return useMutation({
    mutationFn: (data: ChangePasswordInput) => changePassword(data),
    onSuccess: () => {
      toast.success('تم تغيير كلمة المرور بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تغيير كلمة المرور'))
    },
  })
}
