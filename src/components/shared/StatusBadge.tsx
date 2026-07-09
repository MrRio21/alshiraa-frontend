type BadgeVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'navy'

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: 'badge-success',
  danger: 'badge-danger',
  warning: 'badge-warning',
  info: 'badge-info',
  neutral: 'badge-neutral',
  navy: 'badge-navy',
}

interface StatusBadgeProps {
  variant: BadgeVariant
  label: string
}

export function StatusBadge({ variant, label }: StatusBadgeProps) {
  return <span className={VARIANT_CLASSES[variant]}>{label}</span>
}
