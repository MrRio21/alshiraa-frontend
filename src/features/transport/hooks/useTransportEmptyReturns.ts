import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getErrorMessage, isGloballyHandledHttpError } from '@/lib/axios'
import {
  transportEmptyReturnKeys,
  transportOrderKeys,
  transportTripKeys,
} from '@/lib/query-keys'
import { transportEmptyReturnService } from '../api/transportEmptyReturnService'
import type {
  ConfirmTransportEmptyReturnPayload,
  CreateTransportEmptyReturnTripPayload,
  TransportEmptyReturnListParams,
  UpdateTransportEmptyReturnPayload,
} from '../types/transportEmptyReturn.type'
import { t } from '@/i18n/t'

export const TRANSPORT_EMPTY_RETURN_PERMISSIONS = {
  index: 'transport-empty-returns.index',
  confirm: 'transport-empty-returns.confirm',
  undo: 'transport-empty-returns.undo',
} as const

export function useTransportEmptyReturns(params: TransportEmptyReturnListParams) {
  return useQuery({
    queryKey: transportEmptyReturnKeys.list(params as never),
    queryFn: () => transportEmptyReturnService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

function useInvalidateEmptyReturns() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: transportEmptyReturnKeys.all })
    // Container progress and trip lists show the empty's state too.
    queryClient.invalidateQueries({ queryKey: transportOrderKeys.all })
    queryClient.invalidateQueries({ queryKey: transportTripKeys.lists() })
  }
}

/** 403 / 409 already raise a global toast. */
function toastError(error: unknown, fallback: string) {
  if (isGloballyHandledHttpError(error, 403) || isGloballyHandledHttpError(error, 409)) return
  toast.error(getErrorMessage(error, fallback))
}

export function useConfirmEmptyReturn() {
  const invalidate = useInvalidateEmptyReturns()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ConfirmTransportEmptyReturnPayload }) =>
      transportEmptyReturnService.confirm(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تأكيد إرجاع الفارغ'))
    },
    onError: (error) => toastError(error, t('تعذّر تأكيد الإرجاع')),
  })
}

export function useUpdateEmptyReturn() {
  const invalidate = useInvalidateEmptyReturns()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateTransportEmptyReturnPayload }) =>
      transportEmptyReturnService.update(id, data),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم تعديل بيانات الإرجاع'))
    },
    onError: (error) => toastError(error, t('تعذّر تعديل بيانات الإرجاع')),
  })
}

export function useUndoEmptyReturn() {
  const invalidate = useInvalidateEmptyReturns()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string | null }) =>
      transportEmptyReturnService.undo(id, reason),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم إلغاء تأكيد الإرجاع'))
    },
    onError: (error) => toastError(error, t('تعذّر إلغاء التأكيد')),
  })
}

export function useUploadEmptyReturnProof() {
  const invalidate = useInvalidateEmptyReturns()
  return useMutation({
    mutationFn: ({ id, file }: { id: number; file: File }) =>
      transportEmptyReturnService.uploadProof(id, file),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم رفع إثبات الإرجاع'))
    },
    onError: (error) => toastError(error, t('تعذّر رفع الإثبات')),
  })
}

export function useDeleteEmptyReturnProof() {
  const invalidate = useInvalidateEmptyReturns()
  return useMutation({
    mutationFn: (id: number) => transportEmptyReturnService.deleteProof(id),
    onSuccess: () => {
      invalidate()
      toast.success(t('تم حذف إثبات الإرجاع'))
    },
    onError: (error) => toastError(error, t('تعذّر حذف الإثبات')),
  })
}

export function useCreateEmptyReturnTrip() {
  const invalidate = useInvalidateEmptyReturns()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CreateTransportEmptyReturnTripPayload }) =>
      transportEmptyReturnService.createTrip(id, data),
    onSuccess: (result) => {
      invalidate()
      toast.success(`${t('تم إنشاء رحلة الفارغ')} ${result.trip.trip_number}`)
    },
    onError: (error) => toastError(error, t('تعذّر إنشاء رحلة الفارغ')),
  })
}

/** Downloads the return proof with the stored file name. */
export async function downloadEmptyReturnProof(containerId: number): Promise<void> {
  try {
    const { blob, filename } = await transportEmptyReturnService.downloadProof(containerId)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  } catch (error) {
    toast.error(getErrorMessage(error, t('تعذّر تحميل الإثبات')))
  }
}
