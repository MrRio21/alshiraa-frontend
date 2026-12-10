import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { useCreateAccount, useUpdateAccount } from '../../hooks/useAccounts'
import { accountSchema, type AccountFormInput } from '../../schemas/account.schema'
import type { Account } from '../../types/account.type'

/** Add a sub-account under `parent`, or edit `account`. */
export type AccountDialogState = { mode: 'create'; parent: Account } | { mode: 'edit'; account: Account } | null

interface AccountFormDialogProps {
  state: AccountDialogState
  onClose: () => void
}

export function AccountFormDialog({ state, onClose }: AccountFormDialogProps) {
  const create = useCreateAccount()
  const update = useUpdateAccount()
  const editing = state?.mode === 'edit' ? state.account : null
  const parent = state?.mode === 'create' ? state.parent : null
  const isPending = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AccountFormInput>({
    resolver: zodResolver(accountSchema),
    defaultValues: { name_ar: '', name_en: '', is_active: true },
  })

  useEffect(() => {
    if (!state) return
    reset(
      editing
        ? { name_ar: editing.name_ar, name_en: editing.name_en ?? '', is_active: editing.is_active }
        : { name_ar: '', name_en: '', is_active: true }
    )
  }, [state, editing, reset])

  const onServerError = (error: unknown) => {
    for (const [field, messages] of Object.entries(getValidationErrors(error) ?? {})) {
      if (field === 'name_ar' || field === 'name_en') setError(field, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (form: AccountFormInput) => {
    const names = { name_ar: form.name_ar.trim(), name_en: form.name_en?.trim() || null }
    if (editing) {
      const data = editing.is_system || editing.children?.length ? names : { ...names, is_active: form.is_active }
      update.mutate({ id: editing.id, data }, { onSuccess: onClose, onError: onServerError })
    } else if (parent) {
      create.mutate({ parent_id: parent.id, ...names }, { onSuccess: onClose, onError: onServerError })
    }
  }

  const canToggleActive = editing !== null && !editing.is_system && !editing.children?.length

  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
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

          {canToggleActive ? (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...register('is_active')} />
              {t('نشط')}
            </label>
          ) : null}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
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
