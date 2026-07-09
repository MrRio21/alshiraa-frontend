interface StatusBadgeProps {
  label: string
  color?: string
}

/**
 * Renders a coloured badge for a shipment status.
 * Pass the `name_ar` and `color` from the eager-loaded `current_status` relation.
 */
export function ShipmentStatusBadge({ label, color }: StatusBadgeProps) {
  return (
    <span
      className="px-2 py-1 rounded-full text-xs font-medium text-white"
      style={{ backgroundColor: color ?? '#6b7280' }}
    >
      {label}
    </span>
  )
}
