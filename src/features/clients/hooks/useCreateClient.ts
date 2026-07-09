import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type { CreateClientInput } from '../types/client.type'

export function useCreateClient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateClientInput) => clientService.create(data),
    onSuccess: (newClient) => {
      queryClient.invalidateQueries({ queryKey: clientKeys.lists() })
      queryClient.setQueryData(clientKeys.detail(newClient.id), newClient)
      toast.success('تم إضافة العميل بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إضافة العميل'))
    },
  })
}
