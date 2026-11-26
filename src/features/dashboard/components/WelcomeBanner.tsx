import { Ship } from 'lucide-react'
import { t } from '@/i18n/t'

interface WelcomeBannerProps {
  userName?: string
}

export function WelcomeBanner({ userName }: WelcomeBannerProps) {
  const greeting = userName
    ? `مرحباً ${userName.split(' ')[0]}، أهلاً بك في نظام GS TRANS UNITED`
    : t('مرحباً بك في نظام GS TRANS UNITED')

  return (
    <div className="rounded-2xl bg-gradient-to-l from-navy-700 to-navy-900 p-8 text-white shadow-lg">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="mb-2 text-3xl font-bold">{greeting}</h1>
          <p className="text-lg text-white/80">
            
            {t('منصة متكاملة لإدارة عمليات الشحن واللوجستيات والتخليص الجمركي')}
          </p>
          <p className="mt-2 text-sm text-white/60">
            
            {t('اختر الوحدة التي تريد العمل عليها من القائمة أدناه')}
          </p>
        </div>
        <div className="hidden md:block">
          <Ship className="h-24 w-24 text-white/20" />
        </div>
      </div>
    </div>
  )
}
