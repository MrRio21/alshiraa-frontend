import { Controller, useFieldArray, useWatch, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form'
import { Anchor, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PaperCard } from '@/components/shared/PaperCard'
import { PortSelect } from '@/features/ports/components/PortSelect'
import type { PapersFormFields } from '../../../schemas/paper.schema'
import { ExpiryBadge } from '../TransportRegisterTable'
import { FieldError } from './paperUi'
import { t } from '@/i18n/t'

interface Props<T extends PapersFormFields> {
  register: UseFormRegister<T>
  control: Control<T>
  errors: FieldErrors<T>
  open: boolean
  onToggle: () => void
}

/** One permit per port (drivers and vehicles), as a paper card. */
export function PortPermitsCard<T extends PapersFormFields>({ register: registerProp, control: controlProp, errors: errorsProp, open, onToggle }: Props<T>) {
  const register = registerProp as unknown as UseFormRegister<PapersFormFields>
  const control = controlProp as unknown as Control<PapersFormFields>
  const errors = errorsProp as FieldErrors<PapersFormFields>

  const { fields, append, remove } = useFieldArray({ control, name: 'port_permits' })
  const permits = useWatch({ control, name: 'port_permits' })
  const count = permits?.length ?? 0

  return (
    <PaperCard
      id="port_permits"
      icon={<Anchor className="h-5 w-5" />}
      title={t('تصاريح الموانئ')}
      summary={count ? `${count} ${t('تصريح')}` : undefined}
      hasFile={false}
      hasError={errors.port_permits !== undefined}
      open={open}
      onToggle={onToggle}
    >
      <div className="space-y-3 md:col-span-2">
        <p className="text-sm text-slate-500">{t('كل ميناء له تصريح خاص؛ أضف صفاً لكل ميناء.')}</p>
        {fields.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            {t('لا توجد تصاريح موانئ')}
          </div>
        ) : (
          fields.map((row, index) => {
            const rowErrors = errors.port_permits?.[index]
            return (
              <div
                key={row.id}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-100 p-3 md:grid-cols-[1.4fr_1fr_1fr_1fr_auto] md:items-start"
              >
                <div className="space-y-1">
                  <Label className="text-xs">{t('الميناء')}</Label>
                  <Controller
                    name={`port_permits.${index}.port_id`}
                    control={control}
                    render={({ field }) => <PortSelect value={field.value} onChange={field.onChange} />}
                  />
                  <FieldError message={rowErrors?.port_id?.message} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t('رقم التصريح')}</Label>
                  <Input {...register(`port_permits.${index}.permit_number`)} dir="ltr" />
                  <FieldError message={rowErrors?.permit_number?.message} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t('تاريخ الإصدار')}</Label>
                  <Input type="date" {...register(`port_permits.${index}.issue_date`)} />
                  <FieldError message={rowErrors?.issue_date?.message} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t('تاريخ الانتهاء')}</Label>
                  <Input type="date" {...register(`port_permits.${index}.expiry_date`)} />
                  <FieldError message={rowErrors?.expiry_date?.message} />
                  {permits?.[index]?.expiry_date ? <ExpiryBadge date={permits[index].expiry_date} /> : null}
                </div>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="mt-5 inline-flex h-9 w-9 items-center justify-center rounded-md text-brand-steel hover:bg-red-50 hover:text-red-600"
                  title={t('حذف')}
                  aria-label={t('حذف')}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )
          })
        )}
        <Button type="button" variant="outline" onClick={() => append({ port_id: null, permit_number: '', issue_date: '', expiry_date: '' })}>
          <Plus className="h-4 w-4" />
          {t('إضافة تصريح ميناء')}
        </Button>
      </div>
    </PaperCard>
  )
}
