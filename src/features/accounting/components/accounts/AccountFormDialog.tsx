import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Landmark, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useBankLogo, useCreateAccount, useSaveBankDetails, useUpdateAccount } from '../../hooks/useAccounts'
import { YARD_ACCOUNTS_BANK } from '../../constants/permissions'
import { useYardAccountingOptions } from '../../hooks/useYardAccounting'
import { accountSchema, normalizeIban, type AccountFormInput } from '../../schemas/account.schema'
import type { ChartOf } from '../../api/accountsService'
import { ONE_SIDED_KINDS, PAYMENT_SOURCE_KINDS, type Account } from '../../types/account.type'

/** Add a sub-account under `parent`, or edit `account`. */
export type AccountDialogState = { mode: 'create'; parent: Account } | { mode: 'edit'; account: Account } | null

interface AccountFormDialogProps {
  /** The yards' chart adds yard accounts only, so it asks for no side. */
  of?: ChartOf
  state: AccountDialogState
  onClose: () => void
}

export function AccountFormDialog({ of = 'company', state, onClose }: AccountFormDialogProps) {
  const create = useCreateAccount(of)
  const update = useUpdateAccount(of)
  const editing = state?.mode === 'edit' ? state.account : null
  const parent = state?.mode === 'create' ? state.parent : null
  const saveBank = useSaveBankDetails(of)
  const isPending = create.isPending || update.isPending || saveBank.isPending
  // a bank account that holds money (no sub-accounts) carries IBAN and logo
  const isBank = editing ? editing.kind === 'bank' && !editing.children?.length : parent?.kind === 'bank'
  // clients pay into it: the yards' accountant sees it and the manager changes it
  const hasPermission = useAuthStore((auth) => auth.hasPermission)
  const canEditBank = of === 'company' || hasPermission(YARD_ACCOUNTS_BANK)
  // a cash box, bank or wallet belongs to transport or the yards; a partner's account may serve both
  const kind = (editing ?? parent)?.kind
  const asksSide = of === 'company' && kind !== undefined && PAYMENT_SOURCE_KINDS.includes(kind) && !editing?.children?.length
  const oneSided = kind !== undefined && ONE_SIDED_KINDS.includes(kind)
  const isShared = Boolean(editing?.works_with_transport && editing.works_with_yards)
  // the yards that use it: named by whoever adds it, changed by who sees every yard
  const holdsYardMoney = of === 'yards' && oneSided && !editing?.children?.length
  const seesAllYards = hasPermission('yards.view-all')
  const canSetYards = holdsYardMoney && (!editing || seesAllYards)
  const { data: yardOptions } = useYardAccountingOptions(canSetYards && state !== null)
  const [chosenYards, setChosenYards] = useState<number[] | null>(null)
  const [yardsError, setYardsError] = useState<string | null>(null)
  const listed = yardOptions?.yards ?? []
  // a stopped yard is not in the options, but the account keeps it
  const yardChoices = [...listed, ...(editing?.yards ?? []).filter((yard) => !listed.some((row) => row.id === yard.id))]
  const savedYards = editing ? (editing.yards ?? []).map((yard) => yard.id) : listed.length === 1 ? [listed[0].id] : []
  const yardIds = chosenYards ?? savedYards
  // its entries belong to the side it has
  const sideLocked = oneSided && Boolean(editing?.has_entries) && !isShared
  const [logo, setLogo] = useState<File | 'remove' | null>(null)
  const logoInput = useRef<HTMLInputElement>(null)
  const { data: savedLogo } = useBankLogo(editing?.id ?? null, Boolean(editing?.bank?.has_logo), of)
  const pickedPreview = useMemo(() => (logo instanceof File ? URL.createObjectURL(logo) : null), [logo])
  useEffect(() => () => {
    if (pickedPreview) URL.revokeObjectURL(pickedPreview)
  }, [pickedPreview])
  const logoPreview = pickedPreview ?? (logo === 'remove' ? null : savedLogo ?? null)
  const close = () => {
    setLogo(null)
    setChosenYards(null)
    setYardsError(null)
    onClose()
  }

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setValue,
    control,
    formState: { errors },
  } = useForm<AccountFormInput>({
    resolver: zodResolver(accountSchema),
    defaultValues: { name_ar: '', name_en: '', is_active: true, iban: '', account_number: '', swift_code: '', is_public: true, works_with_transport: true, works_with_yards: false },
  })

  const [toTransport, toYards] = useWatch({ control, name: ['works_with_transport', 'works_with_yards'] })
  const chooseSide = (side: 'transport' | 'yards') => {
    setValue('works_with_transport', side === 'transport')
    setValue('works_with_yards', side === 'yards')
    clearErrors('works_with_transport')
  }

  useEffect(() => {
    if (!state) return
    reset(
      editing
        ? {
            name_ar: editing.name_ar,
            name_en: editing.name_en ?? '',
            is_active: editing.is_active,
            iban: editing.bank?.iban ?? '',
            account_number: editing.bank?.account_number ?? '',
            swift_code: editing.bank?.swift_code ?? '',
            is_public: editing.bank?.is_public ?? true,
            works_with_transport: editing.works_with_transport ?? true,
            works_with_yards: editing.works_with_yards ?? false,
          }
        : { name_ar: '', name_en: '', is_active: true, iban: '', account_number: '', swift_code: '', is_public: true, works_with_transport: true, works_with_yards: false }
    )
  }, [state, editing, reset])

  const onServerError = (error: unknown) => {
    for (const [field, messages] of Object.entries(getValidationErrors(error) ?? {})) {
      if (field.startsWith('yard_ids')) setYardsError(messages[0])
      if (field === 'name_ar' || field === 'name_en' || field === 'iban' || field === 'account_number' || field === 'swift_code' || field === 'works_with_transport') {
        setError(field, { type: 'server', message: messages[0] })
      }
    }
  }

  const onSubmit = async (form: AccountFormInput) => {
    const names = {
      name_ar: form.name_ar.trim(),
      name_en: form.name_en?.trim() || null,
      ...(canSetYards ? { yard_ids: yardIds } : {}),
      ...(asksSide ? { works_with_transport: form.works_with_transport, works_with_yards: form.works_with_yards } : {}),
    }
    if (asksSide && oneSided && form.works_with_transport && form.works_with_yards) {
      setError('works_with_transport', { type: 'manual', message: t('يُرجى اختيار جهة واحدة: النقل أو الساحات') })
      return
    }
    if (canSetYards && yardIds.length === 0 && !seesAllYards) {
      setYardsError(t('يُرجى اختيار الساحات التي تستخدم هذا الحساب'))
      return
    }
    const iban = form.iban?.trim() ? normalizeIban(form.iban) : ''
    if (isBank && logo instanceof File && !iban) {
      setError('iban', { type: 'manual', message: t('سجّل رقم الآيبان أولاً لتتمكن من رفع الشعار') })
      return
    }
    try {
      let id: number
      if (editing) {
        const data = editing.is_system || editing.children?.length ? names : { ...names, is_active: form.is_active }
        id = (await update.mutateAsync({ id: editing.id, data })).id
      } else if (parent) {
        id = (await create.mutateAsync({ parent_id: parent.id, ...names })).id
      } else {
        return
      }
      if (isBank && canEditBank && (iban || logo)) {
        const bank = iban
          ? { iban, account_number: form.account_number?.trim() || null, swift_code: form.swift_code?.trim().toUpperCase() || null, is_public: form.is_public }
          : null
        await saveBank.mutateAsync({ id, data: bank, logo })
      }
      close()
    } catch (error) {
      onServerError(error)
    }
  }

  const canToggleActive = editing !== null && !editing.is_system && !editing.children?.length

  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{editing ? t('تعديل الحساب') : t('إضافة حساب فرعي')}</DialogTitle>
          </DialogHeader>

          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {editing ? (
              <>
                {t('رقم الحساب')}: <span className="font-mono font-semibold">{editing.code}</span>
              </>
            ) : parent ? (
              <>
                {t('تحت')}: <span className="font-mono font-semibold">{parent.code}</span> — {parent.name_ar}
                <span className="block text-xs text-slate-500">{t('رقم الحساب يتولد تلقائياً')}</span>
              </>
            ) : null}
          </p>

          <div className="space-y-2">
            <Label htmlFor="account-name-ar">
              {t('اسم الحساب')} <span className="text-red-500">*</span>
            </Label>
            <Input id="account-name-ar" {...register('name_ar')} />
            {errors.name_ar ? <p className="text-sm text-red-500">{errors.name_ar.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="account-name-en">{t('الاسم بالإنجليزية')}</Label>
            <Input id="account-name-en" dir="ltr" {...register('name_en')} />
            {errors.name_en ? <p className="text-sm text-red-500">{errors.name_en.message}</p> : null}
          </div>

          {asksSide ? (
            <fieldset className="space-y-1.5 rounded-lg border border-slate-200 px-3 pb-3 pt-1">
              <legend className="px-1 text-sm font-medium text-slate-700">{oneSided ? t('يتبع') : t('يستخدمه')}</legend>
              {oneSided ? (
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="account-side" checked={toTransport && !toYards} disabled={sideLocked} onChange={() => chooseSide('transport')} />
                    {t('النقل')}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="radio" name="account-side" checked={toYards && !toTransport} disabled={sideLocked} onChange={() => chooseSide('yards')} />
                    {t('الساحات')}
                  </label>
                </div>
              ) : (
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" {...register('works_with_transport')} />
                    {t('النقل')}
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" {...register('works_with_yards')} />
                    {t('الساحات')}
                  </label>
                </div>
              )}
              {sideLocked ? <p className="text-xs text-slate-500">{t('على الحساب قيود مسجلة، لذلك لا تتغير جهته.')}</p> : null}
              {errors.works_with_transport ? <p className="text-sm text-red-500">{errors.works_with_transport.message}</p> : null}
            </fieldset>
          ) : null}

          {canSetYards ? (
            <fieldset className="space-y-1.5 rounded-lg border border-slate-200 px-3 pb-3 pt-1">
              <legend className="px-1 text-sm font-medium text-slate-700">{t('الساحات التي تستخدمه')}</legend>
              <div className="flex max-h-40 flex-wrap gap-x-6 gap-y-2 overflow-y-auto">
                {yardChoices.map((yard) => (
                  <label key={yard.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={yardIds.includes(yard.id)}
                      onChange={(event) => {
                        setYardsError(null)
                        setChosenYards(event.target.checked ? [...yardIds, yard.id] : yardIds.filter((id) => id !== yard.id))
                      }}
                    />
                    {localizedName(yard)}
                  </label>
                ))}
              </div>
              {seesAllYards ? <p className="text-xs text-slate-500">{t('دون اختيار، تستخدمه كل الساحات.')}</p> : null}
              {yardsError ? <p className="text-sm text-red-500">{yardsError}</p> : null}
            </fieldset>
          ) : holdsYardMoney && editing ? (
            <p className="text-sm text-slate-600">
              {t('الساحات التي تستخدمه')}: <span className="font-medium text-slate-800">{editing.yards?.length ? editing.yards.map((yard) => localizedName(yard)).join('، ') : t('كل الساحات')}</span>
            </p>
          ) : null}

          {isBank && !canEditBank ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
              {editing?.bank ? (
                <span className="block">
                  {t('رقم الآيبان (IBAN)')}: <bdi dir="ltr" className="font-mono font-semibold">{editing.bank.iban}</bdi>
                </span>
              ) : null}
              {t('بيانات البنك والآيبان يسجلها المدير.')}
            </p>
          ) : null}

          {isBank && canEditBank ? (
            <div className="space-y-3 rounded-lg border border-slate-200 p-3" data-testid="bank-details">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-navy-700">
                <Landmark className="h-4 w-4" />
                {t('بيانات البنك')}
              </p>
              <div className="space-y-2">
                <Label htmlFor="account-iban">{t('رقم الآيبان (IBAN)')}</Label>
                <Input id="account-iban" dir="ltr" placeholder="SA00 0000 0000 0000 0000 0000" className="font-mono" {...register('iban')} />
                {errors.iban ? <p className="text-sm text-red-500">{errors.iban.message}</p> : null}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="account-number">{t('رقم الحساب (اختياري)')}</Label>
                  <Input id="account-number" dir="ltr" className="font-mono" {...register('account_number')} />
                  {errors.account_number ? <p className="text-sm text-red-500">{errors.account_number.message}</p> : null}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="account-swift">{t('السويفت (اختياري)')}</Label>
                  <Input id="account-swift" dir="ltr" className="font-mono uppercase" {...register('swift_code')} />
                  {errors.swift_code ? <p className="text-sm text-red-500">{errors.swift_code.message}</p> : null}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                  {logoPreview ? <img src={logoPreview} alt={t('شعار البنك')} className="h-full w-full object-contain" /> : <Landmark className="h-5 w-5 text-slate-300" />}
                </div>
                <input
                  ref={logoInput}
                  type="file"
                  accept="image/png,image/jpeg"
                  className="hidden"
                  aria-label={t('شعار البنك')}
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) setLogo(file)
                    event.target.value = ''
                  }}
                />
                <Button type="button" size="sm" variant="outline" onClick={() => logoInput.current?.click()}>
                  <ImagePlus className="ms-1 h-4 w-4" />
                  {t('شعار البنك (اختياري)')}
                </Button>
                {logoPreview ? (
                  <Button type="button" size="sm" variant="outline" className="text-red-600" onClick={() => setLogo(editing?.bank?.has_logo ? 'remove' : null)} aria-label={t('حذف شعار البنك')}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...register('is_public')} />
                {t('يظهر للعملاء في صفحة الحسابات البنكية')}
              </label>
            </div>
          ) : null}

          {canToggleActive ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('is_active')} />
              {t('نشط')}
            </label>
          ) : null}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={close}>
              {t('إلغاء')}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
              {t('حفظ')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
