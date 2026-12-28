import { t } from '@/i18n/t'

/** Transport, the yards, or both. */
export function PartySideBadges({ party }: { party: { works_with_transport: boolean; works_with_yards: boolean } }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {party.works_with_transport && <span className="badge-info">{t('النقل')}</span>}
      {party.works_with_yards && <span className="badge-warning">{t('الساحات')}</span>}
    </span>
  )
}
