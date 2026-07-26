import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { QueryKeys } from '@/lib/genericCrudService'
import { getValidationErrors, getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import type { TransportService } from '../api/createTransportService'
import type { BaseEntity } from '@/types/api.type'
import type { PaginationParams } from '@/types/api.type'

function shouldSkipMutationToast(error: unknown): boolean {
  return (
    isGloballyHandledHttpError(error, 403) ||
    isGloballyHandledHttpError(error, 409) ||
    getValidationErrors(error) !== null
  )
}

interface CreateTransportHooksOptions<
  T extends BaseEntity,
  TCreate,
  TUpdate,
  TListParams = Record<string, unknown>,
> {
  keys: QueryKeys
  service: TransportService<T, TCreate, TUpdate, TListParams>
  labels: {
    createSuccess: string
    updateSuccess: string
    statusSuccess: string
    deleteSuccess: string
    createError: string
    updateError: string
    statusError: string
    deleteError: string
  }
  supportsDelete?: boolean
}

export function createTransportHooks<
  T extends BaseEntity,
  TCreate,
  TUpdate,
  TListParams = Record<string, unknown>,
>({
  keys,
  service,
  labels,
  supportsDelete = true,
}: CreateTransportHooksOptions<T, TCreate, TUpdate, TListParams>) {
  function useList(params?: TListParams) {
    return useQuery({
      queryKey: keys.list(params as PaginationParams | undefined),
      queryFn: () => service.getAll(params),
      placeholderData: keepPreviousData,
    })
  }

  function useDetail(id: number | undefined) {
    return useQuery({
      queryKey: keys.detail(id!),
      queryFn: () => service.getById(id!),
      enabled: id !== undefined && id > 0,
    })
  }

  function useCreate() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: (data: TCreate) => service.create(data),
      onSuccess: (created) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() })
        queryClient.setQueryData(keys.detail(created.id), created)
        toast.success(labels.createSuccess)
      },
      onError: (error: unknown) => {
        if (shouldSkipMutationToast(error)) return
        toast.error(getErrorMessage(error, labels.createError))
      },
    })
  }

  function useUpdate() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: ({ id, data }: { id: number; data: TUpdate }) => service.update(id, data),
      onSuccess: (updated) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() })
        queryClient.setQueryData(keys.detail(updated.id), updated)
        toast.success(labels.updateSuccess)
      },
      onError: (error: unknown) => {
        if (shouldSkipMutationToast(error)) return
        toast.error(getErrorMessage(error, labels.updateError))
      },
    })
  }

  function useChangeStatus() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: ({ id, status }: { id: number; status: number }) =>
        service.changeStatus(id, { status }),
      onSuccess: (updated) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() })
        queryClient.setQueryData(keys.detail(updated.id), updated)
        toast.success(labels.statusSuccess)
      },
      onError: (error: unknown) => {
        if (shouldSkipMutationToast(error)) return
        toast.error(getErrorMessage(error, labels.statusError))
      },
    })
  }

  function useDelete() {
    const queryClient = useQueryClient()
    return useMutation({
      mutationFn: (id: number) => service.remove(id),
      onSuccess: (_void, deletedId) => {
        queryClient.invalidateQueries({ queryKey: keys.lists() })
        queryClient.removeQueries({ queryKey: keys.detail(deletedId) })
        toast.success(labels.deleteSuccess)
      },
      onError: (error: unknown) => {
        if (shouldSkipMutationToast(error)) return
        toast.error(getErrorMessage(error, labels.deleteError))
      },
    })
  }

  return {
    useList,
    useDetail,
    useCreate,
    useUpdate,
    useChangeStatus,
    useDelete: supportsDelete ? useDelete : undefined,
  }
}
