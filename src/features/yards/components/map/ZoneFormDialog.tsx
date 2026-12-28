import { useState } from 'react'
import { Loader2, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { getValidationErrors } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'
import { useDeleteYardZone, useSaveYardZone } from '../../hooks/useYardMap'
import { MAX_ZONE_LEVELS, type YardZone } from '../../types/yardMap.type'
import { RefusalNote } from './RefusalNote'

const FIELDS = ['code', 'name_ar', 'name_en', 'slots_count', 'max_levels', 'is_active', 'notes']

export function ZoneFormDialog({ yardId, zone, onClose }: { yardId: number; zone: YardZone | null; onClose: () => void }) {
  const [nameAr, setNameAr] = useState(zone?.name_ar ?? '')
  const [nameEn, setNameEn] = useState(zone?.name_en ?? '')
  const [code, setCode] = useState(zone?.code ?? '')
  const [slots, setSlots] = useState(String(zone?.slots_count ?? ''))
  const [levels, setLevels] = useState(zone?.max_levels ?? 1)
  const [active, setActive] = useState(zone?.is_active ?? true)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const save = useSaveYardZone(yardId)
  const remove = useDeleteYardZone(yardId)

  const busy = save.isPending || remove.isPending
  const count = Number(slots)
  const ready = nameAr.trim() !== '' && code !== '' && count >= 1
  const failure = save.error ?? remove.error
  const invalid = getValidationErrors(failure)
  // A field error is shown under its field; anything else goes in the note.
  const onFields = invalid !== null && Object.keys(invalid).every((key) => FIELDS.includes(key))
  const message = (field: string) => (onFields ? invalid?.[field]?.[0] : undefined)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!ready || busy) return
    remove.reset()
    save.mutate(
      {
        id: zone?.id,
        data: {
          code,
          name_ar: nameAr.trim(),
          name_en: nameEn.trim() || null,
          slots_count: count,
          max_levels: levels,
          is_active: active,
        },
      },
      { onSuccess: onClose }
    )
  }

  const deleteZone = () => {
    if (!zone) return
    save.reset()
    remove.mutate(zone.id, { onSuccess: onClose, onError: () => setConfirmDelete(false) })
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader className="px-6 sm:pe-0">
          <DialogTitle>{zone ? t('تعديل المنطقة') : t('إضافة منطقة')}</DialogTitle>
          <DialogDescription>
            {zone
              ? t('عند تقليل المواقع أو الأدوار تُزال الأماكن الفارغة فقط.')
              : t('تُنشأ مواقع المنطقة تلقائيًا بعد الحفظ.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="zone-name-ar" label={t('اسم المنطقة')} required error={message('name_ar')}>
              <Input id="zone-name-ar" value={nameAr} maxLength={255} onChange={(e) => setNameAr(e.target.value)} />
            </Field>
            <Field id="zone-name-en" label={t('الاسم بالإنجليزية')} error={message('name_en')}>
              <Input id="zone-name-en" value={nameEn} maxLength={255} dir="ltr" onChange={(e) => setNameEn(e.target.value)} />
            </Field>
            <Field id="zone-code" label={t('كود المنطقة')} required error={message('code')} hint={t('حروف إنجليزية فقط، مثل A')}>
              <Input
                id="zone-code"
                value={code}
                maxLength={10}
                dir="ltr"
                className="font-mono"
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
              />
            </Field>
            <Field id="zone-slots" label={t('عدد المواقع')} required error={message('slots_count')}>
              <NumberInput id="zone-slots" value={slots} allowDecimal={false} onValueChange={setSlots} />
            </Field>
          </div>

          <div className="space-y-2">
            <Label id="zone-levels">{t('أقصى عدد أدوار فوق بعض')}</Label>
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-labelledby="zone-levels">
              {Array.from({ length: MAX_ZONE_LEVELS }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={levels === n}
                  onClick={() => setLevels(n)}
                  className={cn(
                    'h-10 rounded-lg border text-sm font-semibold transition-colors',
                    levels === n
                      ? 'border-navy-700 bg-navy-700 text-white'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
            {message('max_levels') && <p className="text-sm text-red-500">{message('max_levels')}</p>}
          </div>

          {ready && (
            <p className="rounded-lg bg-navy-50 px-3 py-2 text-sm text-slate-700">
              {t('المواقع')}{' '}
              <bdi dir="ltr" className="font-mono">{count === 1 ? `${code}1` : `${code}1 … ${code}${count}`}</bdi>
              {' · '}
              {t('تتسع إلى {{total}} مكان', { total: count * levels })}
            </p>
          )}

          {zone && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" className="h-4 w-4 accent-navy-700" checked={active} onChange={(e) => setActive(e.target.checked)} />
              {t('المنطقة مفعلة وتستقبل دخول جديد')}
            </label>
          )}

          {!onFields && <RefusalNote error={failure} />}

          {confirmDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-sm">
              <span>{t('حذف المنطقة وكل مواقعها؟')}</span>
              <span className="flex gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>{t('تراجع')}</Button>
                <Button type="button" size="sm" variant="destructive" disabled={busy} onClick={deleteZone}>
                  {remove.isPending && <Loader2 className="animate-spin" />}
                  {t('تأكيد الحذف')}
                </Button>
              </span>
            </div>
          ) : (
            <DialogFooter className="sm:justify-between">
              {zone ? (
                <Can permission="yard-slots.destroy">
                  <Button type="button" variant="ghost" className="text-brand-red" onClick={() => setConfirmDelete(true)}>
                    <Trash2 />
                    {t('حذف المنطقة')}
                  </Button>
                </Can>
              ) : null}
              <div className="flex flex-col-reverse gap-2 sm:ms-auto sm:flex-row">
                <Button type="button" variant="outline" onClick={onClose}>{t('إلغاء')}</Button>
                <Button type="submit" disabled={!ready || busy}>
                  {save.isPending && <Loader2 className="animate-spin" />}
                  {t('حفظ')}
                </Button>
              </div>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}
        {required && <span className="ms-1 text-red-500" aria-hidden>*</span>}
      </Label>
      {children}
      {error ? <p className="text-sm text-red-500">{error}</p> : hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}
