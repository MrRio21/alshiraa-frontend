import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Loader2, ChevronLeft, FileText } from 'lucide-react'
import { useContract, useCreateContract, useUpdateContract } from '../hooks/useContracts'
import { contractSchema, type ContractFormInput } from '../schemas/contract.schema'
import type { CreateContractInput, UpdateContractInput } from '../types/contract.type'
import { ClientSelect } from '@/features/clients/components/ClientSelect'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { getValidationErrors } from '@/lib/axios'
import { CONTRACT_STATUSES, CONTRACT_STATUS_LABELS } from '../utils/contractLabels'
import { t } from '@/i18n/t'

const CREATE_DEFAULTS: ContractFormInput = {
  client_id: 0,
  start_date: '',
  end_date: '',
  status: 'draft',
  payment_terms_days: 0,
  reverse_route_same_price: false,
  notes: '',
}

export function ContractFormPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEdit = !!id
  const contractId = id ? parseInt(id, 10) : 0
  const { data: contract, isLoading } = useContract(isEdit ? contractId : undefined)
  const { mutate: createContract, isPending: isCreating } = useCreateContract()
  const { mutate: updateContract, isPending: isUpdating } = useUpdateContract()
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    reset,
    control,
    setError,
    formState: { errors },
  } = useForm<ContractFormInput>({
    resolver: zodResolver(contractSchema),
    defaultValues: CREATE_DEFAULTS,
  })

  useEffect(() => {
    if (contract) {
      reset({
        client_id: contract.client_id,
        start_date: contract.start_date,
        end_date: contract.end_date,
        status: contract.status,
        payment_terms_days: contract.payment_terms_days ?? 0,
        reverse_route_same_price: Boolean(contract.reverse_route_same_price),
        notes: contract.notes ?? '',
      })
    }
  }, [contract, reset])

  const toPayload = (data: ContractFormInput): CreateContractInput => ({
    client_id: data.client_id,
    start_date: data.start_date,
    end_date: data.end_date,
    status: data.status,
    payment_terms_days: data.payment_terms_days,
    reverse_route_same_price: data.reverse_route_same_price,
    notes: data.notes?.trim() ? data.notes.trim() : null,
  })

  const applyServerErrors = (error: unknown) => {
    const fieldErrors = getValidationErrors(error)
    if (!fieldErrors) return
    for (const [field, messages] of Object.entries(fieldErrors)) {
      setError(field as keyof ContractFormInput, { type: 'server', message: messages[0] })
    }
  }

  const onSubmit = (data: ContractFormInput) => {
    const payload = toPayload(data)
    if (isEdit) {
      updateContract(
        { id: contractId, data: payload as UpdateContractInput },
        {
          onSuccess: () => navigate(`/contracts/${contractId}`),
          onError: applyServerErrors,
        }
      )
    } else {
      createContract(payload, {
        onSuccess: (created) => navigate(`/contracts/${created.id}`),
        onError: applyServerErrors,
      })
    }
  }

  if (isEdit && isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-slide-up">
      <div>
        <div className="mb-2 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/contracts" className="hover:text-navy-700">
            
            {t('العقود')}
          </Link>
          <ChevronLeft className="h-4 w-4 ltr:rotate-180" />
          <span>{isEdit ? t('تعديل') : t('إضافة')}</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">
          {isEdit ? `تعديل: ${contract?.contract_number}` : t('عقد جديد')}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-4 p-6">
        <div className="mb-2 flex items-center gap-2 text-navy-700">
          <FileText className="h-5 w-5" />
          <h2 className="font-semibold">{t('بيانات العقد')}</h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label>
              
              {t('العميل')} <span className="text-red-500">*</span>
            </Label>
            <Controller
              name="client_id"
              control={control}
              render={({ field }) => (
                <ClientSelect
                  activity="transport"
                  value={field.value || null}
                  onChange={(id) => field.onChange(id ?? 0)}
                  allowEmpty
                />
              )}
            />
            {errors.client_id && (
              <p className="text-sm text-red-500">{errors.client_id.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t('رقم العقد')}</Label>
            <Input
              value={contract?.contract_number ?? ''}
              placeholder={t('يُولَّد تلقائياً: سنة وشهر البداية - رقم العميل')}
              dir="ltr"
              className="font-mono"
              disabled
              readOnly
            />
          </div>

          <div className="space-y-2">
            <Label>{t('الحالة')}</Label>
            <select className="input w-full" {...register('status')}>
              {CONTRACT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(CONTRACT_STATUS_LABELS[status])}
                </option>
              ))}
            </select>
            {errors.status && <p className="text-sm text-red-500">{errors.status.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>
              
              {t('تاريخ البداية')} <span className="text-red-500">*</span>
            </Label>
            <Input type="date" {...register('start_date')} dir="ltr" />
            {errors.start_date && (
              <p className="text-sm text-red-500">{errors.start_date.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>
              
              {t('تاريخ النهاية')} <span className="text-red-500">*</span>
            </Label>
            <Input type="date" {...register('end_date')} dir="ltr" />
            {errors.end_date && (
              <p className="text-sm text-red-500">{errors.end_date.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>{t('شروط الدفع (أيام)')}</Label>
            <Input
              type="number"
              min={0}
              {...register('payment_terms_days', { valueAsNumber: true })}
              dir="ltr"
            />
            {errors.payment_terms_days && (
              <p className="text-sm text-red-500">{errors.payment_terms_days.message}</p>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
              <Checkbox className="mt-0.5" {...register('reverse_route_same_price')} />
              <span>
                {t('المسار العكسي بنفس السعر')}
                <span className="block text-[12px] text-slate-500">
                  {t('رحلة من ب إلى أ تأخذ سعر أ إلى ب إن لم يكن لها سعر خاص في العقد.')}
                </span>
              </span>
            </label>
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label>{t('ملاحظات')}</Label>
            <textarea className="input w-full min-h-[80px]" {...register('notes')} />
            {errors.notes && <p className="text-sm text-red-500">{errors.notes.message}</p>}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={() => navigate('/contracts')}>
            
            {t('إلغاء')}
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {isEdit ? t('حفظ التعديلات') : t('إنشاء العقد')}
          </Button>
        </div>
      </form>
    </div>
  )
}
