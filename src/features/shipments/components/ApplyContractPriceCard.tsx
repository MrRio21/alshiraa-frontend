import { useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { AxiosError } from 'axios'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useContracts } from '@/features/contracts/hooks/useContracts'
import { getPaginatedItems } from '@/lib/normalizePagination'
import { formatMoney, CARGO_CATEGORY_LABELS, CARGO_CATEGORIES } from '@/features/contracts/utils/contractLabels'
import {
  applyContractPriceSchema,
  type ApplyContractPriceFormInput,
} from '../schemas/shipment.schema'
import {
  useApplyContractPrice,
  useShipmentContractPrice,
} from '../hooks/useShipmentContractPrice'
import type { AppliedContractPrice, Shipment } from '../types/shipment.type'
import { getValidationErrors } from '@/lib/axios'
import { t } from '@/i18n/t'
import { getDateLocale } from '@/i18n/locale'

interface ApplyContractPriceCardProps {
  shipment: Shipment
}

export function ApplyContractPriceCard({ shipment }: ApplyContractPriceCardProps) {
  const snapshotFromShipment = shipment.applied_contract_price
  const {
    data: fetchedPrice,
    isLoading: isLoadingPrice,
    error: priceError,
  } = useShipmentContractPrice(shipment.id, !snapshotFromShipment)

  const snapshot: AppliedContractPrice | null | undefined =
    snapshotFromShipment ??
    (priceError instanceof AxiosError && priceError.response?.status === 404
      ? null
      : fetchedPrice)

  const { data: contractsData } = useContracts({ per_page: 200, sort_by: 'created_at', sort_dir: 'desc' })
  const clientContracts = useMemo(() => {
    const all = getPaginatedItems(contractsData)
    return all.filter((c) => c.client_id === shipment.client_id && c.status === 'active')
  }, [contractsData, shipment.client_id])

  const { mutate: applyPrice, isPending } = useApplyContractPrice(shipment.id)

  const {
    register,
    handleSubmit,
    control,
    watch,
    setError,
    setValue,
    formState: { errors },
  } = useForm<ApplyContractPriceFormInput>({
    resolver: zodResolver(applyContractPriceSchema),
    defaultValues: {
      client_contract_id: shipment.client_contract_id,
      cargo_category: 'mixed_container',
      container_count: shipment.containers_count && shipment.containers_count > 0
        ? shipment.containers_count
        : 1,
    },
  })

  const cargoCategory = watch('cargo_category')

  const onSubmit = (data: ApplyContractPriceFormInput) => {
    applyPrice(
      {
        client_contract_id: data.client_contract_id ?? undefined,
        cargo_category: data.cargo_category,
        container_count:
          data.cargo_category === 'mixed_container' ? data.container_count ?? undefined : undefined,
      },
      {
        onError: (error) => {
          const fieldErrors = getValidationErrors(error)
          if (!fieldErrors) return
          for (const [field, messages] of Object.entries(fieldErrors)) {
            setError(field as keyof ApplyContractPriceFormInput, {
              type: 'server',
              message: messages[0],
            })
          }
        },
      }
    )
  }

  return (
    <div className="card p-6 space-y-4">
      <div>
        <h2 className="font-semibold text-slate-800">{t('سعر التخليص من العقد')}</h2>
        <p className="text-sm text-slate-500">
          
          {t('القيمة المعتمدة هي Snapshot من آخر تطبيق — لا تُحسب محلياً كمصدر حقيقة')}
        </p>
      </div>

      {isLoadingPrice && !snapshotFromShipment && (
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          
          {t('جارٍ تحميل السعر المطبق...')}
        </div>
      )}

      {snapshot ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-slate-500">{t('عقد العميل:')}</span>{' '}
            <span className="font-medium">
              {shipment.contract?.contract_number ?? `#${snapshot.client_contract_id}`}
            </span>
          </div>
          <div>
            <span className="text-slate-500">{t('نوع الحمولة:')}</span>{' '}
            <span className="font-medium">
              {t(CARGO_CATEGORY_LABELS[snapshot.cargo_category]) ?? snapshot.cargo_category}
            </span>
          </div>
          <div>
            <span className="text-slate-500">{t('سعر أول حاوية (snapshot):')}</span>{' '}
            <span className="font-mono">{formatMoney(snapshot.base_price_snapshot)}</span>
          </div>
          <div>
            <span className="text-slate-500">{t('سعر إضافي (snapshot):')}</span>{' '}
            <span className="font-mono">
              {formatMoney(snapshot.additional_container_price_snapshot)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">{t('عدد الحاويات:')}</span>{' '}
            <span className="font-medium">{snapshot.container_count ?? '—'}</span>
          </div>
          <div>
            <span className="text-slate-500">{t('الإجمالي المطبق:')}</span>{' '}
            <span className="font-mono font-semibold">
              {formatMoney(snapshot.calculated_clearance_price)}
            </span>
          </div>
          <div className="md:col-span-2">
            <span className="text-slate-500">{t('وقت التطبيق:')}</span>{' '}
            <span className="font-medium">
              {snapshot.applied_at
                ? new Date(snapshot.applied_at).toLocaleString(getDateLocale())
                : '—'}
            </span>
          </div>
        </div>
      ) : (
        !isLoadingPrice && (
          <p className="text-sm text-slate-500">{t('لم يتم تطبيق سعر عقد بعد.')}</p>
        )
      )}

      <Can permission="shipment-contract-prices.apply">
        <form onSubmit={handleSubmit(onSubmit)} className="border-t pt-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-700">
            {snapshot ? t('إعادة تطبيق السعر') : t('تطبيق سعر التخليص')}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t('العقد (اختياري)')}</Label>
              <Controller
                name="client_contract_id"
                control={control}
                render={({ field }) => (
                  <select
                    className="input w-full"
                    value={field.value ?? ''}
                    onChange={(e) =>
                      field.onChange(e.target.value ? Number(e.target.value) : null)
                    }
                  >
                    <option value="">{t('تحديد تلقائي من Backend')}</option>
                    {clientContracts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.contract_number}
                      </option>
                    ))}
                  </select>
                )}
              />
              <p className="text-xs text-slate-400">
                
                {t('قائمة العقود تُصفّى محلياً حسب العميل — لا يوجد فلتر client_id في API العقود')}
              </p>
            </div>

            <div className="space-y-2">
              <Label>{t('نوع الحمولة')}</Label>
              <select
                className="input w-full"
                {...register('cargo_category')}
                onChange={(e) => {
                  const value = e.target
                    .value as ApplyContractPriceFormInput['cargo_category']
                  setValue('cargo_category', value)
                  if (value !== 'mixed_container') {
                    setValue('container_count', null)
                  } else if (!watch('container_count')) {
                    setValue('container_count', 1)
                  }
                }}
              >
                {CARGO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {t(CARGO_CATEGORY_LABELS[c])}
                  </option>
                ))}
              </select>
            </div>

            {cargoCategory === 'mixed_container' && (
              <div className="space-y-2">
                <Label>{t('عدد الحاويات')}</Label>
                <Input
                  type="number"
                  min={1}
                  dir="ltr"
                  {...register('container_count', {
                    setValueAs: (v) => (v === '' || v == null ? null : Number(v)),
                  })}
                />
                {errors.container_count && (
                  <p className="text-sm text-red-500">{errors.container_count.message}</p>
                )}
              </div>
            )}
          </div>

          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin ms-2" />}
            {snapshot ? t('إعادة التطبيق') : t('تطبيق السعر')}
          </Button>
        </form>
      </Can>
    </div>
  )
}
