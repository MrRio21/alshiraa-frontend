import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { t } from '@/i18n/t'
import { formatYardDate } from '../../utils/yardStay'
import { lastAgreedDay, type PricingMode, type StorageTerms } from '../../utils/storageTerms'
import { ChoiceGroup } from './ChoiceGroup'

export function PricingModePicker({ value, onChange }: { value: PricingMode; onChange: (mode: PricingMode) => void }) {
  return (
    <ChoiceGroup
      label={t('طريقة حساب التخزين')}
      value={value}
      onChange={onChange}
      options={[
        { value: 'agreement', label: t('سعر متفق عليه للمدة') },
        { value: 'tariff', label: t('حسب أسعار الساحة') },
      ]}
    />
  )
}

export function StorageTermsFields({
  terms,
  onChange,
  enteredAt,
  showErrors,
}: {
  terms: StorageTerms
  onChange: (terms: StorageTerms) => void
  enteredAt?: string
  showErrors: boolean
}) {
  const lastDay = lastAgreedDay(enteredAt, terms.days)
  const field = (key: keyof StorageTerms, id: string, label: string, unit: string, valid: boolean) => (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label} <span className="text-red-500" aria-hidden>*</span>
      </Label>
      <NumberInput
        id={id}
        value={terms[key]}
        allowDecimal={key !== 'days'}
        unit={unit}
        className="pr-14"
        aria-invalid={showErrors && !valid}
        onValueChange={(value) => onChange({ ...terms, [key]: value })}
      />
      {showErrors && !valid && <p className="text-sm text-red-500">{t('هذا الحقل مطلوب')}</p>}
    </div>
  )

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {field('days', 'terms-days', t('مدة الاتفاق'), t('يوم'), Number(terms.days) >= 1)}
        {field('price', 'terms-price', t('سعر المدة كلها'), t('ر.س'), terms.price !== '')}
        {field('extraRate', 'terms-extra', t('سعر اليوم الإضافي'), t('ر.س'), terms.extraRate !== '')}
      </div>
      <p className="text-sm text-slate-500">
        {lastDay
          ? t('آخر يوم في الاتفاق {{date}}، ويوم الدخول محسوب. الخروج قبل المدة بنفس السعر.', { date: formatYardDate(lastDay.toISOString()) })
          : t('لكل حاوية: سعر واحد للمدة كلها، ثم سعر لكل يوم إضافي.')}
      </p>
    </div>
  )
}
