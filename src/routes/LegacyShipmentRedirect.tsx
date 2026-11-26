import { Navigate, useParams } from 'react-router-dom'

/**
 * Customs shipment pages were removed (GLS Transport is transport-only).
 * Old links such as `/shipments/:id` — from notifications, finance or
 * bookmarks — open the transport shipment instead.
 */
export function LegacyShipmentRedirect() {
  const { id } = useParams()
  const shipmentId = Number.parseInt(id ?? '', 10)

  if (Number.isFinite(shipmentId) && shipmentId > 0) {
    return <Navigate to={`/transport/shipments/${shipmentId}/edit`} replace />
  }

  return <Navigate to="/transport/work-queue" replace />
}
