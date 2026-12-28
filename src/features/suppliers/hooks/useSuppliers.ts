import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { supplierService } from '../api/supplierService'
import { accountingKeys, supplierKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  SupplierListParams,
  CreateSupplierInput,
  UpdateSupplierInput,
} from '../types/supplier.type'
import { t } from '@/i18n/t'

export function useSuppliers(params?: SupplierListParams) {
  return useQuery({
    queryKey: supplierKeys.list(params),
    queryFn: () => supplierService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useSupplier(id: number | undefined) {
  return useQuery({
    queryKey: supplierKeys.detail(id!),
    queryFn: () => supplierService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

/** The code suggested on the create form. */
export function useNextSupplierCode(enabled: boolean) {
  return useQuery({
    queryKey: [...supplierKeys.all, 'next-code'],
    queryFn: supplierService.getNextCode,
    enabled,
    staleTime: 0,
  })
}

export function useCreateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateSupplierInput) => supplierService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
      // the yards' purchase and voucher forms pick from it
      queryClient.invalidateQueries({ queryKey: accountingKeys.all })
      toast.success(t('تم إضافة المورد بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل إضافة المورد')))
    },
  })
}

export function useUpdateSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateSupplierInput }) =>
      supplierService.update(id, data),
    onSuccess: (record) => {
      queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
      queryClient.setQueryData(supplierKeys.detail(record.id), record)
      toast.success(t('تم تحديث المورد بنجاح'))
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? t('بيانات غير صالحة'))
        return
      }
      toast.error(getErrorMessage(error, t('فشل تحديث المورد')))
    },
  })
}

export function useDeleteSupplier() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => supplierService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: supplierKeys.lists() })
      toast.success(t('تم حذف المورد بنجاح'))
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, t('فشل حذف المورد')))
    },
  })
}
