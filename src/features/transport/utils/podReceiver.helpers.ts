import type { TransportPod } from '../types/transportPod.type'
import type { TransportTrip } from '../types/transportTrip.type'

function firstNonEmpty(...values: Array<string | null | undefined>): string | null {
  for (const value of values) {
    const trimmed = value?.trim()
    if (trimmed) return trimmed
  }
  return null
}

export interface ReceiverDisplayValues {
  name: string | null
  phone: string | null
  jobTitle: string | null
}

/** Resolve receiver for display from POD → document → trip delivery. */
export function resolveReceiverDisplay(
  trip: TransportTrip,
  pod?: TransportPod | null
): ReceiverDisplayValues {
  return {
    name: firstNonEmpty(
      pod?.receiver_name,
      pod?.document?.receiver_name,
      trip.delivery?.receiver_name
    ),
    phone: firstNonEmpty(
      pod?.receiver_phone,
      pod?.document?.receiver_phone,
      trip.delivery?.receiver_phone
    ),
    jobTitle: firstNonEmpty(pod?.receiver_job_title),
  }
}
