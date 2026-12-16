import { cn } from '@/lib/utils'
import { TRANSPORT_FILTER_CONTROL } from '@/features/transport/components/shared/TransportListFilters'

/** List filters sit on one line beside the search on wide screens; full width in the mobile panel. */
export const ACCOUNTING_FILTER_SELECT = cn(TRANSPORT_FILTER_CONTROL, 'lg:w-44')
export const ACCOUNTING_FILTER_DATE = cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[150px]')
