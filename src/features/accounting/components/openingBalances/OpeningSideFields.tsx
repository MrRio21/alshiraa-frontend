import { Label } from '@/components/ui/label'
import { SelectField } from '@/components/ui/select-field'
import { t } from '@/i18n/t'
import { useOpeningPartyOptions } from '../../hooks/useOpeningBalances'
import type { OpeningBalancesOverview } from '../../types/openingBalance.type'
import type { OpeningSide, OpeningSideFilter } from './openingSide'

export function OpeningSideField({ id, value, onChange }: { id: string; value: OpeningSide | null; onChange: (side: OpeningSide | null) => void }) {
  const { data } = useOpeningPartyOptions(true)
  if (!data || data.yards.length === 0) return null
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{t('النقل أو الساحة')}</Label>
      <SelectField<OpeningSide>
        id={id}
        placeholder={t('— اختر —')}
        options={[{ value: 'transport', label: t('النقل') }, ...data.yards.map((yard) => ({ value: yard.id, label: yard.name_ar }))]}
        value={value}
        onChange={onChange}
      />
    </div>
  )
}

/** Clients', suppliers' and deposits' balances of one side; hidden while no yard has any. */
export function OpeningSideFilterField({ data, value, onChange }: {
  data: OpeningBalancesOverview
  value: OpeningSideFilter
  onChange: (filter: OpeningSideFilter) => void
}) {
  const yards = new Map<number, string>()
  for (const { yard } of [...data.client_invoices, ...data.party_invoices, ...data.deposits]) {
    if (yard) yards.set(yard.id, yard.name_ar)
  }
  if (yards.size === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="opening-side-filter">
      <Label htmlFor="opening-side-filter">{t('عرض أرصدة العملاء والموردين والأمانات الخاصة بـ')}</Label>
      <SelectField<OpeningSideFilter>
        id="opening-side-filter"
        className="w-56"
        allowEmpty={false}
        options={[
          { value: 'all', label: t('النقل وجميع الساحات') },
          { value: 'transport', label: t('النقل') },
          ...[...yards].map(([id, name]) => ({ value: id, label: name })),
        ]}
        value={value}
        onChange={(next) => next !== null && onChange(next)}
      />
    </div>
  )
}
