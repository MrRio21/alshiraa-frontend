import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { deleteShipment } from '../api/deleteShipment'
import { queryClient } from '@/lib/queryClient'
import { shipmentKeys } from '@/lib/query-keys'
import { getErrorMessage } from '@/lib/axios'

export function useDeleteShipment() {
  return useMutation({
    mutationFn: (id: number) => deleteShipment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.lists() })
      toast.success('تم حذف الشحنة بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف الشحنة'))
    },
  })
}
