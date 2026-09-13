import { AlertTriangle } from 'lucide-react'
import { SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE } from '../../constants/transportTrip.constants'
import { t } from '@/i18n/t'


interface TransportTripIncompleteBannerProps {
  visible: boolean
}

export function TransportTripIncompleteBanner({ visible }: TransportTripIncompleteBannerProps) {
  if (!visible) return null

  return (
    <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">{SEA_CONTAINER_EXECUTION_BLOCK_MESSAGE}</p>
        <p className="mt-0.5 text-xs text-amber-800">
          
          {t('يمكن إكمال التخطيط الآن، لكن بدء التنفيذ يتطلب حاوية مربوطة بهذه الرحلة.')}
        </p>
      </div>
    </div>
  )
}
