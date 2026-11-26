import { useQuery } from '@tanstack/react-query'
import { axiosInstance } from '@/lib/axios'
import { useResourceOptions, type ResourceOption } from '@/lib/resourceOptions'

export interface PortPlaceOption {
  id: number
  name: string
  code?: string
  /** Null when the port is not linked to a city — it cannot be used as a place. */
  city_id: number | null
}

function normalizePorts(raw: unknown): PortPlaceOption[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)
      ? (raw as { items: unknown[] }).items
      : []
  return list.flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const row = item as { id?: unknown; name?: unknown; code?: unknown; city_id?: unknown }
    const id = Number(row.id)
    if (!Number.isFinite(id) || id < 1) return []
    const cityId = row.city_id == null ? null : Number(row.city_id)
    return [
      {
        id,
        name: String(row.name ?? '').trim() || `#${id}`,
        ...(row.code ? { code: String(row.code) } : {}),
        city_id: cityId && cityId > 0 ? cityId : null,
      },
    ]
  })
}

/**
 * Places a transport order can start or end at: master-data ports (each with
 * its city) and cities. Both come from the lightweight `/options` endpoints.
 */
export function useOrderPlaceOptions(enabled = true) {
  const ports = useQuery({
    queryKey: ['resource-options', 'ports', 'with-city'],
    queryFn: async () => {
      const res = await axiosInstance.get<unknown>('/ports/options', { skipGlobalErrorHandler: true })
      return normalizePorts(res.data)
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  })
  const cities = useResourceOptions('cities', undefined, { enabled, skipGlobalErrorHandler: true })

  return {
    ports: ports.data ?? [],
    cities: cities.data ?? [],
    isLoading: ports.isLoading || cities.isLoading,
  }
}

/** A place on the order: a port (with its city) or just a city. */
export interface OrderPlaceValue {
  portId: number | null
  cityId: number
}

export function placeLabel(
  value: OrderPlaceValue,
  ports: PortPlaceOption[],
  cities: ResourceOption[]
): string | null {
  if (value.portId) return ports.find((port) => port.id === value.portId)?.name ?? null
  if (value.cityId > 0) return cities.find((city) => city.id === value.cityId)?.name ?? null
  return null
}
