import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { shipmentKeys, portKeys } from '@/lib/query-keys'
import { shipmentService } from '@/features/shipments/api/shipmentService'
import { shipmentDeliveryService } from '@/features/shipments/api/clearanceWorkflowServices'
import { portService } from '@/features/ports/api/portService'
import { useCities } from '@/features/cities/hooks/useCities'
import { useAuthStore } from '@/store/authStore'
import { shipmentArrivalPortName } from '@/features/shipments/utils/representativeQueue'
import { formatTransportCityName } from '../utils/transportOrder.helpers'
import {
  locationSearchFromPortName,
  matchCityFromPlaceName,
  matchCityFromPlaceNames,
  matchTransportLocationToPort,
  workQueuePortName,
} from '../utils/transportWorkQueue.helpers'
import type { TransportWorkQueueItem } from '../types/transportWorkQueue.type'
import type { TransportLocation } from '../types/transportLocation.type'
import { useTransportLocations } from './useTransportLocations'

export type PickupCitySource = 'delivery' | 'port' | 'location' | null

type CityFallback = { id: number; name: string } | null

function cityFallback(
  city?: { id: number; name?: string | null; name_ar?: string | null; name_en?: string | null } | null
): CityFallback {
  if (!city?.id) return null
  return {
    id: city.id,
    name: formatTransportCityName(city) ?? city.name?.trim() ?? `مدينة #${city.id}`,
  }
}

function firstCityId(...ids: Array<number | null | undefined>): number {
  for (const id of ids) {
    if (id && id > 0) return id
  }
  return 0
}

export function resolvePickupCityFromLocation(
  location: TransportLocation | null | undefined,
  cities: Array<{ id: number; name?: string | null; name_ar?: string | null; name_en?: string | null }>
): { id: number; fallback: CityFallback } {
  const matched = matchCityFromPlaceNames(
    cities,
    location?.city,
    location?.name_ar,
    location?.name,
    location?.name_en
  )
  if (!matched) return { id: 0, fallback: null }
  return { id: matched.id, fallback: cityFallback(matched) }
}

export function useCreateTransportOrderDefaults(
  shipmentId: number,
  item: TransportWorkQueueItem | undefined
) {
  const { data: shipment, isLoading: isShipmentLoading } = useQuery({
    queryKey: shipmentKeys.detail(shipmentId),
    queryFn: () => shipmentService.getById(shipmentId, { skipGlobalErrorHandler: true }),
    enabled: shipmentId > 0,
    retry: false,
  })

  const { data: deliveryDetails, isLoading: isDeliveryLoading } = useQuery({
    queryKey: shipmentKeys.deliveryDetails(shipmentId),
    queryFn: async () => {
      try {
        return await shipmentDeliveryService.getDetails(shipmentId)
      } catch {
        return null
      }
    },
    enabled: shipmentId > 0,
    retry: false,
  })

  const portId = shipment?.port_of_entry_id ?? item?.port_of_entry_id ?? 0
  const { data: port, isLoading: isPortLoading } = useQuery({
    queryKey: portKeys.detail(portId),
    queryFn: () => portService.getById(portId, { skipGlobalErrorHandler: true }),
    enabled: portId > 0,
    retry: false,
  })

  const arrivalPortName =
    (port ? workQueuePortName(port) : null) ||
    (shipment ? shipmentArrivalPortName(shipment) : null) ||
    workQueuePortName(item?.port_of_entry)

  const locationSearch = locationSearchFromPortName(arrivalPortName)
  const { data: locationsData, isLoading: isLocationSearchLoading } = useTransportLocations(
    {
      per_page: 50,
      search: locationSearch || undefined,
      status: 'active',
    },
    Boolean(locationSearch)
  )

  const matchedPickupLocation = useMemo(
    () => matchTransportLocationToPort(getPaginatedItems(locationsData), arrivalPortName),
    [arrivalPortName, locationsData]
  )

  const canListCities = useAuthStore((state) => state.hasPermission('cities.index'))
  const pickupFromPortId = firstCityId(
    port?.city_id,
    port?.city?.id,
    item?.port_of_entry?.city_id,
    item?.port_of_entry?.city?.id
  )
  const needsCityNameMatch = !pickupFromPortId && Boolean(arrivalPortName || matchedPickupLocation)
  const { data: citiesData, isLoading: isCitiesLoading } = useCities(
    { per_page: 200, status: 'active' },
    shipmentId > 0 && canListCities
  )
  const cities = getPaginatedItems(citiesData)

  const pickupFromDeliveryId = firstCityId(
    deliveryDetails?.pickup_city_id,
    deliveryDetails?.pickup_city?.id,
    shipment?.delivery_detail?.pickup_city_id,
    shipment?.delivery_detail?.pickup_city?.id
  )
  const pickupFromPortName = matchCityFromPlaceName(cities, arrivalPortName)
  const pickupFromLocation = resolvePickupCityFromLocation(matchedPickupLocation, cities)

  // The port's city, however it could be resolved.
  const portCityId = firstCityId(pickupFromPortId, pickupFromPortName?.id, pickupFromLocation.id)
  const portCityFallback =
    (pickupFromPortId ? cityFallback(port?.city ?? item?.port_of_entry?.city) : null) ??
    cityFallback(pickupFromPortName) ??
    pickupFromLocation.fallback

  // Export runs the other way: the customer is the pickup, the port the delivery.
  const isExport = item?.operation_type === 'export'

  // The pickup city the planner chose at intake always wins; the port is only
  // a fallback when the shipment has none (and never the pickup on export).
  const intakePickupId = firstCityId(
    item?.delivery.pickup_city_id,
    item?.delivery.pickup_city?.id,
    pickupFromDeliveryId
  )
  const pickupCityId = intakePickupId || (isExport ? 0 : portCityId)
  const pickupCitySource: PickupCitySource = intakePickupId
    ? 'delivery'
    : pickupCityId
      ? pickupFromPortId || pickupFromPortName
        ? 'port'
        : 'location'
      : null

  const pickupCityFallback = intakePickupId
    ? cityFallback(
        item?.delivery.pickup_city ?? deliveryDetails?.pickup_city ?? shipment?.delivery_detail?.pickup_city
      )
    : isExport
      ? null
      : portCityFallback

  const portLocationFallback = matchedPickupLocation
    ? {
        id: matchedPickupLocation.id,
        name:
          matchedPickupLocation.name_ar?.trim() ||
          matchedPickupLocation.name?.trim() ||
          matchedPickupLocation.name_en?.trim() ||
          arrivalPortName ||
          `موقع #${matchedPickupLocation.id}`,
      }
    : null

  // Suggest the port's saved location only on the side the port is on, and
  // only when that side's city is the port city.
  const portLocationFitsPickup =
    !isExport && Boolean(matchedPickupLocation) && (!intakePickupId || intakePickupId === portCityId)
  const pickupLocationFallback = portLocationFitsPickup ? portLocationFallback : null

  const intakeDeliveryId = firstCityId(item?.delivery.delivery_city_id, item?.delivery.delivery_city?.id)
  const deliveryCityId = intakeDeliveryId || (isExport ? portCityId : 0)
  const deliveryCitySource: 'shipment' | 'port' | null = intakeDeliveryId
    ? 'shipment'
    : deliveryCityId
      ? 'port'
      : null
  const deliveryCityFallback = intakeDeliveryId
    ? cityFallback(item?.delivery.delivery_city)
    : deliveryCityId
      ? portCityFallback
      : null
  const portLocationFitsDelivery =
    isExport && Boolean(matchedPickupLocation) && (!intakeDeliveryId || intakeDeliveryId === portCityId)
  const deliveryLocationFallback = portLocationFitsDelivery ? portLocationFallback : null

  const waitingShipment = shipmentId > 0 && isShipmentLoading
  const waitingDelivery = shipmentId > 0 && isDeliveryLoading
  const waitingPort = portId > 0 && isPortLoading
  const waitingLocations = Boolean(arrivalPortName) && isLocationSearchLoading
  const waitingCities = needsCityNameMatch && canListCities && isCitiesLoading
  const isReady =
    Boolean(item) && !waitingShipment && !waitingDelivery && !waitingPort && !waitingLocations && !waitingCities

  return {
    isReady,
    shipment,
    arrivalPortName,
    pickupCityId,
    pickupCityFallback,
    pickupCitySource,
    pickupLocationId: pickupLocationFallback?.id ?? null,
    pickupLocationFallback,
    deliveryCityId,
    deliveryCitySource,
    deliveryCityFallback,
    deliveryLocationId: deliveryLocationFallback?.id ?? null,
    deliveryLocationFallback,
    isExport,
    cities,
  }
}
