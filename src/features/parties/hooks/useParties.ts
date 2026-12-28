import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { t } from '@/i18n/t'
import { getErrorMessage } from '@/lib/axios'
import { accountingKeys, clientKeys, supplierKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { partyService, type PartyLookupParams } from '../api/partyService'
import type { ExistingParty, PartyKind, PartySide } from '../types/party.type'
import type { IdentityFormValues } from '../utils/partyIdentity'

const NONE: ExistingParty[] = []

/**
 * Looks the record up while its number or name is typed, on both sides of the
 * business. `exceptId` is the record being edited, which is no duplicate.
 */
export function usePartyLookup(kind: PartyKind, identity: IdentityFormValues, name: string, exceptId?: number) {
  const params: PartyLookupParams = {}
  const fields = identity.legal_type === 'person' ? (['identity_number'] as const) : (['commercial_registration', 'tax_number'] as const)
  if (identity.legal_type) {
    for (const field of fields) if (identity[field].trim().length >= 4) params[field] = identity[field].trim()
  }
  if (!exceptId && name.trim().length >= 3) params.name = name.trim()

  const debounced = useDebouncedValue(JSON.stringify(params), 400)
  const settled = debounced === JSON.stringify(params)
  const { data, isFetching } = useQuery({
    queryKey: [kind, 'lookup', debounced],
    queryFn: () => partyService.lookup(kind, JSON.parse(debounced) as PartyLookupParams),
    enabled: debounced !== '{}',
    staleTime: 30 * 1000,
  })
  const current = settled && debounced !== '{}' ? data : undefined
  const match = current?.match && current.match.id !== exceptId ? current.match : null
  const hasNumber = Object.keys(params).some((key) => key !== 'name')

  return {
    match,
    similar: current?.similar ?? NONE,
    checking: hasNumber && (!settled || isFetching),
    /** The number typed was checked and nobody has it. */
    free: hasNumber && current !== undefined && !match && !isFetching,
  }
}

export type PartyLookup = ReturnType<typeof usePartyLookup>

export function useAddPartyToSide(kind: PartyKind, side: PartySide) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => partyService.addToSide(kind, id, side),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: (kind === 'clients' ? clientKeys : supplierKeys).all })
      queryClient.invalidateQueries({ queryKey: ['resource-options', kind] })
      queryClient.invalidateQueries({ queryKey: accountingKeys.all })
      toast.success(side === 'yards' ? t('تمت الإضافة للساحات') : t('تمت الإضافة للنقل'))
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, t('تعذرت الإضافة'))),
  })
}

/** Whoever reads the statement, and yard accounting staff for their own yards. */
const BALANCE_PERMISSIONS: Record<PartyKind, string[]> = {
  clients: ['financial-reports.client-statement', 'yard-invoices.index', 'yard-receipts.index', 'yard-deposits.index'],
  suppliers: ['financial-reports.supplier-statement', 'yard-purchases.index', 'yard-vouchers.index'],
}

export function usePartyBalance(kind: PartyKind, id: number) {
  const allowed = useAuthStore((state) => state.hasAnyPermission)(BALANCE_PERMISSIONS[kind])
  return useQuery({
    queryKey: [...accountingKeys.all, 'party-balance', kind, id],
    queryFn: () => partyService.balance(kind, id),
    enabled: allowed && id > 0,
  })
}
