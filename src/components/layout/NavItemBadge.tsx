import type { ModuleNavItem } from '@/config/moduleNavigation'
import { useExpiringContractsCount } from '@/features/hr/hooks/useEmployeeContracts'
import { t } from '@/i18n/t'

function NewMarker() {
  return (
    <span className="rounded-full bg-brand-red px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white" data-testid="nav-badge-new">
      {t('جديد')}
    </span>
  )
}

function ExpiringContractsBadge() {
  const { data: count } = useExpiringContractsCount()
  return count ? <NewMarker /> : null
}

/** «جديد» next to a sidebar link while there is something waiting there. */
export function NavItemBadge({ badge }: { badge: NonNullable<ModuleNavItem['badge']> }) {
  switch (badge) {
    case 'expiring-contracts':
      return <ExpiringContractsBadge />
  }
}
