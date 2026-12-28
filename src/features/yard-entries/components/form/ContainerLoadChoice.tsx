import { CONTAINER_LOAD_LABELS, type YardContainerLoad } from '@/features/yards/types/yardMap.type'
import { ChoiceGroup } from './ChoiceGroup'
import { t } from '@/i18n/t'

/** Full or empty; nothing is chosen until the user says which. */
export function ContainerLoadChoice({
  value,
  onChange,
}: {
  value: YardContainerLoad | null
  onChange: (value: YardContainerLoad) => void
}) {
  return (
    <ChoiceGroup<YardContainerLoad>
      label={t('ممتلئة أم فارغة')}
      value={value}
      onChange={onChange}
      options={(['full', 'empty'] as const).map((load) => ({ value: load, label: t(CONTAINER_LOAD_LABELS[load]) }))}
    />
  )
}
