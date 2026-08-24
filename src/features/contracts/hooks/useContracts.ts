import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import { contractService } from '../api/contractService'
import { contractKeys } from '@/lib/query-keys'
import { getValidationErrors, getErrorMessage } from '@/lib/axios'
import type {
  ContractListParams,
  CreateContractInput,
  UpdateContractInput,
} from '../types/contract.type'

export function useContracts(params?: ContractListParams) {
  return useQuery({
    queryKey: contractKeys.list(params),
    queryFn: () => contractService.getAll(params),
    placeholderData: keepPreviousData,
  })
}

export function useContract(id: number | undefined) {
  return useQuery({
    queryKey: contractKeys.detail(id!),
    queryFn: () => contractService.getById(id!),
    enabled: id !== undefined && id > 0,
  })
}

export function useCreateContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateContractInput) => contractService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractKeys.lists() })
      toast.success('تم إنشاء العقد بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل إنشاء العقد'))
    },
  })
}

export function useUpdateContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateContractInput }) =>
      contractService.update(id, data),
    onSuccess: (contract) => {
      queryClient.invalidateQueries({ queryKey: contractKeys.lists() })
      queryClient.setQueryData(contractKeys.detail(contract.id), contract)
      toast.success('تم تحديث العقد بنجاح')
    },
    onError: (error: unknown) => {
      const fieldErrors = getValidationErrors(error)
      if (fieldErrors) {
        toast.error(Object.values(fieldErrors).flat()[0] ?? 'بيانات غير صالحة')
        return
      }
      toast.error(getErrorMessage(error, 'فشل تحديث العقد'))
    },
  })
}

export function useDeleteContract() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => contractService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contractKeys.lists() })
      toast.success('تم حذف العقد بنجاح')
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error, 'فشل حذف العقد'))
    },
  })
}
