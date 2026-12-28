import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { accountingKeys } from '@/lib/query-keys'
import { yardAccountingService } from '../api/yardAccountingService'

/** The user's yards, and the accounts and suppliers the yards may use. */
export function useYardAccountingOptions(enabled = true) {
  return useQuery({ queryKey: [...accountingKeys.all, 'yard-accounting-options'], queryFn: yardAccountingService.options, enabled })
}

/** The yard of a new document: the picked one, or the user's only yard. Null for transport. */
export function useYardChoice(enabled: boolean, initial: number | null = null) {
  const { data } = useYardAccountingOptions(enabled)
  const [picked, setPicked] = useState<number | null>(initial)
  const yards = data?.yards ?? []

  return [enabled ? (picked ?? (yards.length === 1 ? yards[0].id : null)) : null, setPicked] as const
}
