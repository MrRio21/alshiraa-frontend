import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useYardChoice as useChosenYard } from '@/features/yards/hooks/useCurrentYard'
import { accountingKeys } from '@/lib/query-keys'
import { yardAccountingService } from '../api/yardAccountingService'
import type { InvoiceSide } from '../constants/invoiceSides'
import type { YardRef } from '../types/yardInvoice.type'

const NO_YARDS: YardRef[] = []

/** The user's yards, and the accounts and suppliers the yards may use. */
export function useYardAccountingOptions(enabled = true) {
  return useQuery({ queryKey: [...accountingKeys.all, 'yard-accounting-options'], queryFn: yardAccountingService.options, enabled })
}

/** Of these yards, the one every yard screen works on: last chosen on this device, or the first registered. */
export function useCurrentYardOf(yards: YardRef[] = NO_YARDS) {
  const chosenId = useChosenYard((state) => state.yardId)
  const choose = useChosenYard((state) => state.choose)
  const ids = yards.map((yard) => yard.id)

  return { yardId: chosenId !== null && ids.includes(chosenId) ? chosenId : ids.length > 0 ? Math.min(...ids) : null, choose }
}

/**
 * A list's yard filter: the current yard, or all of them. With a single yard
 * there is nothing to filter. The list waits for `ready`.
 */
export function useYardListFilter(yards: YardRef[] | undefined, loading: boolean) {
  const current = useCurrentYardOf(yards)
  const [all, setAll] = useState(false)

  return {
    yards: yards ?? NO_YARDS,
    yardId: all || (yards?.length ?? 0) < 2 ? undefined : (current.yardId ?? undefined),
    ready: !loading,
    choose: (yardId: number | undefined) => {
      setAll(yardId === undefined)
      if (yardId !== undefined) current.choose(yardId)
    },
  }
}

export type YardListFilter = ReturnType<typeof useYardListFilter>

/** The filter of a list both sides share; transport has none. */
export function useSideYardFilter(side: InvoiceSide): YardListFilter {
  const { data, isLoading } = useYardAccountingOptions(side === 'yards')
  return useYardListFilter(data?.yards, isLoading)
}

/** The yard of a new document: the picked one, else the current yard. Null for transport. */
export function useYardChoice(enabled: boolean, initial: number | null = null) {
  const { data } = useYardAccountingOptions(enabled)
  const current = useCurrentYardOf(data?.yards)
  const [picked, setPicked] = useState<number | null>(initial)

  const pick = (yardId: number | null) => {
    setPicked(yardId)
    if (yardId !== null) current.choose(yardId)
  }

  return [enabled ? (picked ?? current.yardId) : null, pick] as const
}
