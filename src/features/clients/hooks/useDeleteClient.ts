import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { clientService } from '../api/clientService'
import { clientKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

export function useDeleteClient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => clientService.remove(id),
    onSuccess: (_void, deletedId) => {
      queryClient.invalidateQueries({ queryKey: clientKeys.lists() })
      queryClient.removeQueries({ queryKey: clientKeys.detail(deletedId) })
      toast.success('تم حذف العميل بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف العميل'))
    },
  })
}
