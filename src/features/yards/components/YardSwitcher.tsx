import { useCurrentYard } from '../hooks/useCurrentYard'
import { YardSelect } from './YardSelect'
import { t } from '@/i18n/t'

/** Changes the current yard. Shows nothing while there is only one. */
export function YardSwitcher({ onChange }: { onChange?: (yardId: number) => void }) {
  const { yard, hasChoice, choose } = useCurrentYard()
  if (!hasChoice) return null

  return (
    <YardSelect
      label={t('الساحة')}
      value={yard?.id ?? null}
      onChange={(yardId) => {
        if (yardId === null) return
        choose(yardId)
        onChange?.(yardId)
      }}
      className="input h-10 w-full min-w-0 sm:w-auto"
    />
  )
}
