import axios from 'axios'
import { getErrorMessage, getValidationErrors } from '@/lib/axios'
import {
  TRIP_ASSIGNMENT_EDITABLE_STATUSES,
  TRIP_TERMINAL_STATUSES,
} from '../constants/transportTrip.constants'
import type { TransportTrip, TransportTripStatus } from '../types/transportTrip.type'

export function isTripAssignmentEditable(status: TransportTripStatus | string): boolean {
  return TRIP_ASSIGNMENT_EDITABLE_STATUSES.includes(status as TransportTripStatus)
}

export function isTripCancellable(status: TransportTripStatus | string): boolean {
  return !TRIP_TERMINAL_STATUSES.includes(status as TransportTripStatus)
}

export function canAssignTrip(
  trip: Pick<TransportTrip, 'status' | 'is_assigned'>
): boolean {
  if (!isTripAssignmentEditable(trip.status)) return false
  return !trip.is_assigned
}

export function canCancelTrip(trip: Pick<TransportTrip, 'status'>): boolean {
  return isTripCancellable(trip.status)
}

export function extractTransportDoubleBookingError(error: unknown): {
  httpStatus: 409
  message: string
} | null {
  if (!axios.isAxiosError(error) || error.response?.status !== 409) return null
  return {
    httpStatus: 409,
    message: getErrorMessage(error, 'تعارض في توفر الموارد — السائق أو المركبة محجوزة لرحلة أخرى'),
  }
}

export function extractAssignmentFormError(error: unknown): string | null {
  const fieldErrors = getValidationErrors(error)
  if (!fieldErrors) return null
  return Object.values(fieldErrors).flat()[0] ?? null
}

export function formatDriverLabel(driver: {
  driver_code?: string | null
  name?: string | null
  phone?: string | null
}): string {
  const parts = [driver.driver_code, driver.name, driver.phone].filter(Boolean)
  return parts.join(' — ') || '—'
}

export function formatVehicleLabel(vehicle: {
  vehicle_code?: string | null
  plate_key?: string | null
  plate_number?: string | null
}): string {
  const plate = vehicle.plate_key ?? vehicle.plate_number
  const parts = [vehicle.vehicle_code, plate].filter(Boolean)
  return parts.join(' — ') || '—'
}
