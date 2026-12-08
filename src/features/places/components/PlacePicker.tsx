import { ResourceOptionSelect } from '@/components/shared/ResourceOptionSelect'
import { t } from '@/i18n/t'
import { PLACE_TYPE_LABELS, type PlaceType, type PlaceValue } from '../types/place.type'

const TYPES: PlaceType[] = ['city', 'port', 'yard']

/** A route end: choose city / port / yard, then the place (GET /places/options?type=). */
export function PlacePicker({ value, onChange }: { value: PlaceValue; onChange: (v: PlaceValue) => void }) {
  return (
    <div className="space-y-2">
      <div className="flex gap-3 text-sm">
        {TYPES.map((type) => (
          <label key={type} className="flex items-center gap-1.5">
            <input type="radio" checked={value.type === type} onChange={() => onChange({ type, id: 0 })} />
            {t(PLACE_TYPE_LABELS[type])}
          </label>
        ))}
      </div>
      <ResourceOptionSelect
        resourcePath="places"
        params={{ type: value.type }}
        value={value.id || null}
        onChange={(id) => onChange({ type: value.type, id: id ?? 0 })}
        allowEmpty
        skipGlobalErrorHandler
        errorMessage={t('تعذر تحميل الأماكن')}
      />
    </div>
  )
}
