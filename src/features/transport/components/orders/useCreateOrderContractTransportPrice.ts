import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { contractKeys } from '@/lib/query-keys'
import { useAuthStore } from '@/store/authStore'
import { contractService } from '@/features/contracts/api/contractService'
import { useTransportRates } from '@/features/contracts/hooks/useTransportRates'
import type { CargoCategory, ContractTransportRate } from '@/features/contracts/types/contract.type'

const CONTRACT_LIST_PARAMS = {
  per_page: 200,
  sort_by: 'created_at',
  sort_dir: 'desc' as const,
}

export type CreateOrderContractPriceState =
  | { status: 'need-route' }
  | { status: 'loading' }
  | { status: 'matched'; price: number }
  | { status: 'none' }

/**
 * Maps shipment cargo shape to ContractTransportRate.cargo_category.
 * Same categories used by contract transport-rate forms: mixed_container | packages | bulk.
 */
export function cargoCategoryFromShipment(
  cargoForm?: string | null,
  isContainerCargo?: boolean
): CargoCategory {
  if (cargoForm === 'bulk') return 'bulk'
  if (cargoForm === 'container' || isContainerCargo) return 'mixed_container'
  return 'packages'
}

/** Existing contract transport-rate match: active + from/to cities + cargo category. */
function matchActiveTransportRate(
  rates: ContractTransportRate[],
  pickupCityId: number,
  deliveryCityId: number,
  cargoCategory: CargoCategory
): ContractTransportRate | null {
  return (
    rates.find(
      (rate) =>
        rate.is_active &&
        rate.from_city_id === pickupCityId &&
        rate.to_city_id === deliveryCityId &&
        rate.cargo_category === cargoCategory
    ) ?? null
  )
}

function parseRatePrice(value: number | string): number | null {
  const numeric = typeof value === 'number' ? value : Number.parseFloat(String(value))
  if (Number.isNaN(numeric) || numeric <= 0) return null
  return numeric
}

/**
 * Resolves matching Contract Transport Rate using existing contracts + transport-rates APIs.
 * Route-driven rematch is client-side over cached rates (no new endpoint).
 */
export function useCreateOrderContractTransportPrice(args: {
  clientId: number
  clientContractId: number | null | undefined
  pickupCityId: number
  deliveryCityId: number
  cargoForm?: string | null
  isContainerCargo?: boolean
}): CreateOrderContractPriceState {
  const canListContracts = useAuthStore((state) => state.hasPermission('contracts.index'))
  const linkedContractId =
    args.clientContractId && args.clientContractId > 0 ? args.clientContractId : 0
  const routeReady = args.pickupCityId > 0 && args.deliveryCityId > 0
  const cargoCategory = cargoCategoryFromShipment(args.cargoForm, args.isContainerCargo)

  const {
    data: contractsData,
    isLoading: isContractsLoading,
    isError: isContractsError,
  } = useQuery({
    queryKey: contractKeys.list(CONTRACT_LIST_PARAMS),
    queryFn: () => contractService.getAll(CONTRACT_LIST_PARAMS),
    enabled: linkedContractId <= 0 && canListContracts && args.clientId > 0,
  })

  const resolvedContractId = useMemo(() => {
    if (linkedContractId > 0) return linkedContractId
    if (isContractsError) return 0
    const contracts = getPaginatedItems(contractsData).filter(
      (contract) => contract.client_id === args.clientId && contract.status === 'active'
    )
    if (contracts.length === 0) return 0
    const withRates = contracts.find((contract) => (contract.transport_rates_count ?? 0) > 0)
    return (withRates ?? contracts[0]).id
  }, [linkedContractId, isContractsError, contractsData, args.clientId])

  const {
    data: ratesData,
    isLoading: isRatesLoading,
    isError: isRatesError,
    isFetching: isRatesFetching,
  } = useTransportRates(resolvedContractId > 0 ? resolvedContractId : undefined, {
    per_page: 100,
    status: 'active',
  })

  return useMemo(() => {
    if (!routeReady) return { status: 'need-route' }

    const waitingContracts =
      linkedContractId <= 0 && canListContracts && args.clientId > 0 && isContractsLoading
    if (waitingContracts) return { status: 'loading' }
    if (linkedContractId <= 0 && isContractsError) return { status: 'none' }
    if (resolvedContractId <= 0) return { status: 'none' }
    if (isRatesLoading || (isRatesFetching && !ratesData)) return { status: 'loading' }
    if (isRatesError) return { status: 'none' }

    const rates = getPaginatedItems(ratesData)
    const matched = matchActiveTransportRate(
      rates,
      args.pickupCityId,
      args.deliveryCityId,
      cargoCategory
    )
    const price = matched ? parseRatePrice(matched.price) : null
    if (price == null) return { status: 'none' }
    return { status: 'matched', price }
  }, [
    routeReady,
    linkedContractId,
    canListContracts,
    args.clientId,
    args.pickupCityId,
    args.deliveryCityId,
    cargoCategory,
    isContractsLoading,
    isContractsError,
    resolvedContractId,
    isRatesLoading,
    isRatesFetching,
    isRatesError,
    ratesData,
  ])
}
