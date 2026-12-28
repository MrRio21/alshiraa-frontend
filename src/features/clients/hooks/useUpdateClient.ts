import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { UpdateClientInput } from '../types/client.type'
import { t } from '@/i18n/t'

export function useUpdateClient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateClientInput }) =>
      clientService.update(id, data),
    onSuccess: (updatedClient) => {
      // a client may have joined the yards / transport pickers
      queryClient.invalidateQueries({ queryKey: ['resource-options', 'clients'] })
      queryClient.invalidateQueries({ queryKey: clientKeys.lists() })
      queryClient.setQueryData(clientKeys.detail(updatedClient.id), updatedClient)
      toast.success(t('تم تحديث العميل بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث العميل')))
    },
  })
}
