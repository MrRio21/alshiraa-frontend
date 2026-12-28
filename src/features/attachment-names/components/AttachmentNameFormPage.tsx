import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, Paperclip } from 'lucide-react'
import {
  attachmentNameSchema,
  type AttachmentNameFormInput,
} from '../schemas/attachmentName.schema'
import type { CreateAttachmentNameInput, UpdateAttachmentNameInput } from '../types/attachmentName.type'
import {
  useAttachmentName,
  useCreateAttachmentName,
  useUpdateAttachmentName,
} from '../hooks/useAttachmentNames'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/i18n/t'

const CREATE_DEFAULTS: AttachmentNameFormInput = {
  name_ar: '',
  name_en: '',
  is_required: false,
}

function toPayload(data: AttachmentNameFormInput): CreateAttachmentNameInput {
  return {
    name_ar: data.name_ar,
    name_en: data.name_en || '',
    is_required: data.is_required,
  }
}

export function AttachmentNameFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const itemId = id ? parseInt(id, 10) : 0

  const { data: item, isLoading: isLoadingItem } = useAttachmentName(isEdit ? itemId : undefined)
  const { mutate: createItem, isPending: isCreating } = useCreateAttachmentName()
  const { mutate: updateItem, isPending: isUpdating } = useUpdateAttachmentName()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AttachmentNameFormInput>({
    resolver: zodResolver(attachmentNameSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (item) {
      reset({
        name_ar: item.name_ar,
        name_en: item.name_en ?? '',
        is_required: item.is_required,
      })
    }
  }, [item, reset])

  const onSubmit = (data: AttachmentNameFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateItem(
        { id: itemId, data: payload as UpdateAttachmentNameInput },
        { onSuccess: () => navigate('/attachment-names') }
      )
    } else {
      createItem(payload, { onSuccess: () => navigate('/attachment-names') })
    }
  }

  if (isEdit && isLoadingItem) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isEdit && !isLoadingItem && !item) {
    return <div className="p-8 text-center text-slate-500">{t('نوع المرفق غير موجود')}</div>
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/attachment-names" className="hover:text-navy-700 transition-colors">
              
              {t('أسماء المرفقات')}
            </Link>
            <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
            <span>{isEdit ? t('تعديل') : t('إضافة جديد')}</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">
            {isEdit ? `تعديل: ${item?.name_ar}` : t('إضافة نوع مرفق')}
          </h1>
        </div>
        <Link to="/attachment-names">
          <Button variant="outline">{t('العودة للقائمة')}</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Paperclip className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">{t('بيانات نوع المرفق')}</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>
                
                {t('الاسم بالعربية')} <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name_ar')} placeholder={t('بوليصة الشحن')} />
              {errors.name_ar && (
                <p className="text-sm text-red-500">{errors.name_ar.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t('الاسم بالإنجليزية')}</Label>
              <Input {...register('name_en')} placeholder="Bill of Lading" dir="ltr" />
            </div>
            <div className="space-y-2 md:col-span-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('is_required')} className="rounded" />
                <span className="text-sm text-slate-700">{t('مطلوب لكل شحنة')}</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/attachment-names">
            <Button type="button" variant="outline">
              
              {t('إلغاء')}
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[140px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء')}
          </Button>
        </div>
      </form>
    </div>
  )
}
