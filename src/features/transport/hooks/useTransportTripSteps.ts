import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { transportTripStepKeys } from '@/lib/query-keys'
import { getErrorMessage, getValidationErrors, isGloballyHandledHttpError } from '@/lib/axios'
import { transportTripStepService } from '../api/transportTripStepService'
import type {
  TransportTripStep,
  TransportTripStepInput,
} from '../types/transportTripStep.type'
import { t } from '@/i18n/t'

const LIST_KEY = [...transportTripStepKeys.lists(), 'all'] as const
const ROLE_OPTIONS_KEY = [...transportTripStepKeys.all, 'role-options'] as const

function toastError(error: unknown, fallback: string) {
  if (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  ) {
    return
  }
  toast.error(getErrorMessage(error, fallback))
}

export function useTransportTripSteps() {
  return useQuery({
    queryKey: LIST_KEY,
    queryFn: () => transportTripStepService.getAll(),
  })
}

export function useTripStepRoleOptions() {
  return useQuery({
    queryKey: ROLE_OPTIONS_KEY,
    queryFn: () => transportTripStepService.roleOptions(),
    staleTime: 5 * 60 * 1000,
  })
}

/** Replace one step in the cached list (keeps the order the server sent). */
function useReplaceInList() {
  const queryClient = useQueryClient()
  return (step: TransportTripStep) => {
    queryClient.setQueryData<TransportTripStep[]>(LIST_KEY, (current) =>
      current?.map((item) => (item.id === step.id ? step : item))
    )
  }
}

export function useCreateTripStep() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: TransportTripStepInput) => transportTripStepService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transportTripStepKeys.lists() })
      toast.success(t('تمت إضافة الخطوة'))
    },
    onError: (error) => toastError(error, t('تعذر إضافة الخطوة')),
  })
}

export function useUpdateTripStep() {
  const replace = useReplaceInList()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<TransportTripStepInput> }) =>
      transportTripStepService.update(id, data),
    onSuccess: (step) => {
      replace(step)
      toast.success(t('تم حفظ الخطوة'))
    },
    onError: (error) => toastError(error, t('تعذر حفظ الخطوة')),
  })
}

export function useChangeTripStepStatus() {
  const replace = useReplaceInList()
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      transportTripStepService.changeStatus(id, isActive),
    onSuccess: (step) => {
      replace(step)
      toast.success(step.is_active ? t('تم تفعيل الخطوة') : t('تم إيقاف الخطوة'))
    },
    onError: (error) => toastError(error, t('تعذر تغيير حالة الخطوة')),
  })
}

/** Optimistic: the list moves at once and rolls back if the server refuses. */
export function useReorderTripSteps() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (ordered: TransportTripStep[]) =>
      transportTripStepService.reorder(ordered.map((step) => step.id)),
    onMutate: async (ordered) => {
      await queryClient.cancelQueries({ queryKey: LIST_KEY })
      const previous = queryClient.getQueryData<TransportTripStep[]>(LIST_KEY)
      queryClient.setQueryData<TransportTripStep[]>(
        LIST_KEY,
        ordered.map((step, index) => ({ ...step, sort_order: index + 1 }))
      )
      return { previous }
    },
    onSuccess: (steps) => {
      queryClient.setQueryData(LIST_KEY, steps)
    },
    onError: (error, _ordered, context) => {
      if (context?.previous) queryClient.setQueryData(LIST_KEY, context.previous)
      toast.error(getErrorMessage(error, t('تعذر حفظ الترتيب')))
    },
  })
}

export function useDeleteTripStep() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => transportTripStepService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transportTripStepKeys.lists() })
      toast.success(t('تم حذف الخطوة'))
    },
    onError: (error) => toastError(error, t('تعذر حذف الخطوة')),
  })
}
