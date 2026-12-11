import { useMemo } from 'react'
import { useResourceOptions, type ResourceOptionParams } from '@/lib/resourceOptions'
import { SearchableOptionSelect, type SearchableOptionSelectProps } from './SearchableOptionSelect'

interface SearchableResourceSelectProps extends Omit<SearchableOptionSelectProps, 'options' | 'isLoading' | 'hasError'> {
  resourcePath: string
  params?: ResourceOptionParams
}

/** SearchableOptionSelect fed by a resource's options endpoint. */
export function SearchableResourceSelect({ resourcePath, params, ...props }: SearchableResourceSelectProps) {
  const { data, isLoading, error } = useResourceOptions(resourcePath, params)
  const options = useMemo(() => data ?? [], [data])

  return <SearchableOptionSelect {...props} options={options} isLoading={isLoading} hasError={Boolean(error)} />
}
