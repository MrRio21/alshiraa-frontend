import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Field } from '@/features/yard-entries/components/form/Field'
import { useSaveYardContainerType } from '../hooks/useYardContainerTypes'
import type { YardContainerType } from '../types/yardContainerType.type'
import { t } from '@/i18n/t'

const schema = z.object({
  name_ar: z.string().trim().min(1, 'الاسم بالعربية مطلوب').max(255),
  name_en: z.string().trim().max(255),
  description: z.string().trim().max(2000),
  is_active: z.boolean(),
})

type FormInput = z.infer<typeof schema>

export function YardContainerTypeModal({ type, onClose }: { type: YardContainerType | null; onClose: () => void }) {
  const { mutate: save, isPending } = useSaveYardContainerType()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      name_ar: type?.name_ar ?? '',
      name_en: type?.name_en ?? '',
      description: type?.description ?? '',
      is_active: type?.is_active ?? true,
    },
  })

  const onSubmit = (data: FormInput) =>
    save(
      { id: type?.id, data: { ...data, name_en: data.name_en || null, description: data.description || null } },
      { onSuccess: onClose }
    )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader className="ps-6">
          <DialogTitle>{type ? t('تعديل نوع الحاوية') : t('إضافة نوع حاوية')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label={t('الاسم بالعربية')} htmlFor="container-type-ar" required error={errors.name_ar && t(errors.name_ar.message ?? '')}>
            <Input id="container-type-ar" {...register('name_ar')} />
          </Field>
          <Field label={t('الاسم بالإنجليزية')} htmlFor="container-type-en" error={errors.name_en?.message}>
            <Input id="container-type-en" {...register('name_en')} dir="ltr" />
          </Field>
          <Field label={t('الوصف')} htmlFor="container-type-description" error={errors.description?.message}>
            <textarea id="container-type-description" {...register('description')} rows={2} className="input w-full resize-none" />
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" {...register('is_active')} className="rounded" />
            {t('يظهر عند تسجيل الدخول')}
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('إلغاء')}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {type ? t('حفظ التعديلات') : t('إضافة')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
