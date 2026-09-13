import { useEffect, useState } from 'react'
import { Loader2, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { CitySelect } from '@/features/cities/components/CitySelect'
import { getValidationErrors } from '@/lib/axios'
import { useShipmentDeliveryDetails } from '../../hooks/useClearanceWorkflow'
import { followUpMutationError, useFollowUpSaveDelivery } from '../../hooks/useFollowUpMutations'
import { fieldError } from '../../utils/followUpWorkspace'
import { t } from '@/i18n/t'

interface FollowUpDeliveryCardProps {
  shipmentId: number
  canWrite: boolean
}

export function FollowUpDeliveryCard({ shipmentId, canWrite }: FollowUpDeliveryCardProps) {
  const { data: details, isLoading } = useShipmentDeliveryDetails(shipmentId)
  const { mutate: save, isPending } = useFollowUpSaveDelivery(shipmentId)
  const [phone, setPhone] = useState('')
  const [cityId, setCityId] = useState<number | null>(null)
  const [locationUrl, setLocationUrl] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]> | null>(null)

  useEffect(() => {
    if (!details) return
    setPhone(details.recipient_phone ?? '')
    setCityId(details.delivery_city_id)
    setLocationUrl(details.location_url ?? '')
    setRecipientName(details.recipient_name ?? '')
  }, [details])

  const submit = () => {
    setFormError(null)
    setFieldErrors(null)
    if (!phone.trim()) {
      setFormError(t('رقم هاتف المستلم مطلوب'))
      return
    }
    if (!cityId && !locationUrl.trim()) {
      setFormError(t('أدخل مدينة التسليم أو رابط موقع التسليم.'))
      return
    }
    save(
      {
        exists: Boolean(details?.id),
        data: {
          recipient_phone: phone.trim(),
          delivery_city_id: cityId,
          location_url: locationUrl.trim() || null,
          recipient_name: recipientName.trim() || null,
        },
      },
      {
        onError: (error) => {
          setFieldErrors(getValidationErrors(error))
          setFormError(followUpMutationError(error, t('فشل حفظ بيانات التسليم')))
        },
      }
    )
  }

  return (
    <section className="card space-y-3 p-4">
      <div>
        <h2 className="font-semibold text-slate-800">{t('مكان التسليم')}</h2>
        <p className="text-xs text-slate-500">{t('أدخل مدينة التسليم أو رابط موقع التسليم — يكفي أحدهما.')}</p>
      </div>
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <Label>{t('رقم المستلم *')}</Label>
            <input
              className="input mt-1 w-full"
              value={phone}
              disabled={!canWrite}
              onChange={(e) => setPhone(e.target.value)}
            />
            {fieldError(fieldErrors, 'recipient_phone') && (
              <p className="text-xs text-red-600">{t('رقم المستلم مطلوب.')}</p>
            )}
          </div>
          <div>
            <Label>{t('اسم المستلم')}</Label>
            <input
              className="input mt-1 w-full"
              value={recipientName}
              disabled={!canWrite}
              onChange={(e) => setRecipientName(e.target.value)}
            />
          </div>
          <div>
            <Label>{t('مدينة التسليم')}</Label>
            <CitySelect
              value={cityId}
              onChange={setCityId}
              allowEmpty
              disabled={!canWrite}
              className="input mt-1 w-full"
              emptyLabel={t('— المدن —')}
              selectedFallback={
                details?.delivery_city
                  ? {
                      id: details.delivery_city.id,
                      name: details.delivery_city.name_ar || details.delivery_city.name,
                    }
                  : null
              }
            />
            {fieldError(fieldErrors, 'delivery_city_id') && (
              <p className="text-xs text-red-600">{t('أدخل مدينة التسليم أو رابط موقع التسليم.')}</p>
            )}
          </div>
          <div>
            <Label>{t('رابط موقع التسليم')}</Label>
            <input
              className="input mt-1 w-full"
              value={locationUrl}
              disabled={!canWrite}
              onChange={(e) => setLocationUrl(e.target.value)}
              placeholder="https://..."
            />
            {fieldError(fieldErrors, 'location_url') && (
              <p className="text-xs text-red-600">{t('أدخل مدينة التسليم أو رابط موقع التسليم.')}</p>
            )}
          </div>
        </div>
      )}
      {formError && <p className="text-sm text-red-600">{formError}</p>}
      {canWrite && (
        <Button type="button" className="btn-primary w-full sm:w-auto" disabled={isPending} onClick={submit}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          
          {t('حفظ مكان التسليم')}
        </Button>
      )}
    </section>
  )
}
