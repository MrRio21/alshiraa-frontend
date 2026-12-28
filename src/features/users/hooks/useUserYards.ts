import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import { userKeys } from '@/lib/query-keys'
import { t } from '@/i18n/t'
import { userYardsApi } from '../api/userYards.api'

export function useUserYards(userId: number) {
  return useQuery({
    queryKey: userKeys.yards(userId),
    queryFn: () => userYardsApi.get(userId),
    enabled: userId > 0,
  })
}

export function useUpdateUserYards(userId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (yardIds: number[]) => userYardsApi.update(userId, yardIds),
    onSuccess: (data) => {
      queryClient.setQueryData(userKeys.yards(userId), data)
      toast.success(t('تم حفظ ساحات المستخدم'))
    },
    onError: (error) => {
      if (!isGloballyHandledHttpError(error, 403)) toast.error(getErrorMessage(error, t('تعذر حفظ ساحات المستخدم')))
    },
  })
}
