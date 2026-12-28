import { Building2, Check, Loader2, User, type LucideIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Field } from '@/features/yard-entries/components/form/Field'
import { t } from '@/i18n/t'
import { cn } from '@/lib/utils'
import type { PartyLookup } from '../hooks/useParties'
import type { LegalType, PartyNumberField } from '../types/party.type'
import type { IdentityFormValues } from '../utils/partyIdentity'

const TYPES: { value: LegalType; label: string; hint: string; icon: LucideIcon }[] = [
  { value: 'person', label: 'شخص', hint: 'برقم الهوية أو الإقامة', icon: User },
  { value: 'company', label: 'شركة', hint: 'بالسجل التجاري أو الرقم الضريبي', icon: Building2 },
]

interface PartyIdentitySectionProps {
  values: IdentityFormValues
  errors: Partial<Record<keyof IdentityFormValues, string>>
  onChange: (field: keyof IdentityFormValues, value: string) => void
  lookup: PartyLookup
}

/** First step of a client or supplier: person or company, then the number that tells it from any other. */
export function PartyIdentitySection({ values, errors, onChange, lookup }: PartyIdentitySectionProps) {
  const number = (field: PartyNumberField, label: string, required: boolean) => (
    <Field label={label} htmlFor={`party-${field}`} required={required} error={errors[field] && t(errors[field])}>
      <Input
        id={`party-${field}`}
        dir="ltr"
        inputMode={field === 'identity_number' ? undefined : 'numeric'}
        autoComplete="off"
        value={values[field]}
        aria-invalid={Boolean(errors[field])}
        onChange={(event) => onChange(field, event.target.value)}
      />
    </Field>
  )

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label={t('النوع')} className="grid grid-cols-2 gap-3">
        {TYPES.map(({ value, label, hint, icon: Icon }) => {
          const chosen = values.legal_type === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={chosen}
              aria-label={t(label)}
              onClick={() => onChange('legal_type', value)}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-3 text-start transition-colors sm:p-4',
                chosen ? 'border-navy-700 bg-navy-50 ring-1 ring-navy-700' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50',
              )}
            >
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-lg', chosen ? 'bg-navy-700 text-white' : 'bg-slate-100 text-slate-500')}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-slate-800">{t(label)}</span>
                <span className="hidden text-xs text-slate-500 sm:block">{t(hint)}</span>
              </span>
            </button>
          )
        })}
      </div>
      {errors.legal_type && <p className="text-sm text-red-500">{t(errors.legal_type)}</p>}

      {values.legal_type && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {values.legal_type === 'person' ? (
            number('identity_number', t('رقم الهوية / الإقامة'), true)
          ) : (
            <>
              {number('commercial_registration', t('السجل التجاري'), false)}
              {number('tax_number', t('الرقم الضريبي'), false)}
            </>
          )}
        </div>
      )}
      <p className="min-h-4 text-xs text-slate-500" aria-live="polite">
        {lookup.checking ? (
          <span className="inline-flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />{t('جارٍ البحث عن الرقم...')}</span>
        ) : lookup.free ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-700"><Check className="h-3.5 w-3.5" aria-hidden />{t('الرقم غير مسجل من قبل')}</span>
        ) : values.legal_type === 'company' && !values.commercial_registration && !values.tax_number ? (
          t('يكفي أحد الرقمين')
        ) : null}
      </p>
    </div>
  )
}
