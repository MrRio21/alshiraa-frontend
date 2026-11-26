import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import type { ResourceOption } from '@/lib/resourceOptions'
import type { OrderPlaceValue, PortPlaceOption } from '../../hooks/useOrderPlaceOptions'

interface Props {
  value: OrderPlaceValue
  onChange: (value: OrderPlaceValue) => void
  ports: PortPlaceOption[]
  cities: ResourceOption[]
  disabled?: boolean
  invalid?: boolean
  id?: string
}

/**
 * One picker for "where": a port (its city is taken automatically) or, when
 * the place is not a port, a city. Ports with no city are shown but disabled.
 */
export function OrderPlaceSelect({ value, onChange, ports, cities, disabled, invalid, id }: Props) {
  const encoded = value.portId ? `port:${value.portId}` : value.cityId > 0 ? `city:${value.cityId}` : ''

  return (
    <select
      id={id}
      className={cn('input h-10 w-full', invalid && 'input-error')}
      value={encoded}
      disabled={disabled}
      onChange={(event) => {
        const [kind, raw] = event.target.value.split(':')
        const numeric = Number(raw)
        if (kind === 'port') {
          const port = ports.find((entry) => entry.id === numeric)
          onChange({ portId: numeric, cityId: port?.city_id ?? 0 })
        } else if (kind === 'city') {
          onChange({ portId: null, cityId: numeric })
        } else {
          onChange({ portId: null, cityId: 0 })
        }
      }}
    >
      <option value="">{t('— اختر الموقع —')}</option>
      {ports.length > 0 ? (
        <optgroup label={t('الموانئ')}>
          {ports.map((port) => (
            <option key={`port-${port.id}`} value={`port:${port.id}`} disabled={!port.city_id}>
              {port.name}
              {port.city_id ? '' : ` (${t('غير مرتبط بمدينة')})`}
            </option>
          ))}
        </optgroup>
      ) : null}
      <optgroup label={t('المدن')}>
        {cities.map((city) => (
          <option key={`city-${city.id}`} value={`city:${city.id}`}>
            {city.name}
          </option>
        ))}
      </optgroup>
    </select>
  )
}
