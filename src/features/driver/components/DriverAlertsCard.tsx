import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { BellOff, BellRing, Download, Loader2, Share, Smartphone, Volume2 } from 'lucide-react'
import { getErrorMessage } from '@/lib/axios'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { playDriverAlert } from '@/lib/alertSound'
import {
  canInstallApp,
  currentPushState,
  disablePush,
  enablePush,
  installApp,
  isStandalone,
  onInstallAvailabilityChange,
  sendTestPush,
  type PushState,
} from '@/lib/webPush'
import { t } from '@/i18n/t'

/**
 * Gets the driver's phone ready for trip alerts: push notifications with
 * sound (even with the app closed), install as an app, and a test button.
 */
export function DriverAlertsCard() {
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const [installable, setInstallable] = useState(canInstallApp())

  const refresh = useCallback(() => {
    currentPushState().then(setState).catch(() => setState('off'))
  }, [])

  useEffect(() => {
    refresh()
    return onInstallAvailabilityChange(() => setInstallable(canInstallApp()))
  }, [refresh])

  async function turnOn() {
    setBusy(true)
    try {
      const next = await enablePush()
      setState(next)
      if (next === 'on') {
        playDriverAlert()
        toast.success(t('تم تفعيل الإشعارات على هذا الجهاز'))
      }
    } catch (error) {
      toast.error(getErrorMessage(error, t('تعذر تفعيل الإشعارات')))
    } finally {
      setBusy(false)
    }
  }

  async function turnOff() {
    setBusy(true)
    try {
      await disablePush()
      refresh()
    } finally {
      setBusy(false)
    }
  }

  async function test() {
    setBusy(true)
    playDriverAlert()
    try {
      await sendTestPush()
      toast.success(t('تم إرسال إشعار تجريبي. هيظهر خلال ثواني.'))
    } catch (error) {
      toast.error(getErrorMessage(error, t('تعذر إرسال الإشعار التجريبي')))
    } finally {
      setBusy(false)
    }
  }

  async function install() {
    if (await installApp()) toast.success(t('تم تثبيت التطبيق. افتحه من الشاشة الرئيسية.'))
  }

  if (state === null) return null

  const installButton = installable && !isStandalone() && (
    <Button type="button" variant="outline" size="sm" onClick={install}>
      <Download className="ms-1 h-4 w-4" />
      {t('تثبيت التطبيق على الموبايل')}
    </Button>
  )

  if (state === 'on') {
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#2E9B6A]/10 px-4 py-3 ring-1 ring-[#2E9B6A]/20">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#22774F]">
          <BellRing className="h-4 w-4" />
          {t('إشعارات الرحلات مفعّلة على هذا الجهاز')}
        </p>
        <div className="flex flex-wrap gap-2">
          {installButton}
          <Button type="button" size="sm" variant="outline" disabled={busy} onClick={test}>
            {busy ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <Volume2 className="ms-1 h-4 w-4" />}
            {t('تجربة الإشعار')}
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={turnOff}>
            <BellOff className="ms-1 h-4 w-4" />
            {t('إيقاف')}
          </Button>
        </div>
      </section>
    )
  }

  const content = {
    off: {
      title: t('فعّل إشعارات الرحلات'),
      body: t('لتصلك الرحلات الجديدة بصوت واهتزاز، حتى لو كان التطبيق أو المتصفح مغلقًا.'),
    },
    'needs-install': {
      title: t('يُرجى تثبيت التطبيق على الآيفون لتصلك الإشعارات'),
      body: t('في Safari، يُرجى الضغط على زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»، وبعدها فتح التطبيق من الأيقونة الجديدة وتفعيل الإشعارات من هنا.'),
    },
    denied: {
      title: t('الإشعارات محظورة على هذا الجهاز'),
      body: t('يُرجى فتح إعدادات الموقع (رمز القفل بجوار العنوان) أو إعدادات التطبيق والسماح بالإشعارات، ثم الضغط على «التحقق مرة أخرى».'),
    },
    unsupported: {
      title: t('هذا المتصفح لا يدعم الإشعارات'),
      body: t('استخدم Chrome على أندرويد، أو Safari على الآيفون بعد إضافة التطبيق للشاشة الرئيسية.'),
    },
    'server-off': {
      title: t('الإشعارات غير متاحة حاليًا'),
      body: t('لم يكتمل إعداد الإشعارات على الخادم بعد. يُرجى التواصل مع الدعم.'),
    },
  }[state]

  const Icon = state === 'needs-install' ? Share : state === 'off' ? BellRing : state === 'denied' ? BellOff : Smartphone

  return (
    <section
      className={cn(
        'rounded-xl p-4 ring-1',
        state === 'off' ? 'bg-white ring-2 ring-brand-red/60' : 'bg-[#F5A623]/10 ring-[#F5A623]/30'
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
            state === 'off' ? 'bg-brand-red/10 text-brand-red' : 'bg-[#F5A623]/20 text-[#B7791F]'
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-navy-900">{content.title}</p>
          <p className="mt-1 text-sm text-brand-steel">{content.body}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {state === 'off' && (
              <Button type="button" className="h-11 px-5" disabled={busy} onClick={turnOn}>
                {busy ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : <BellRing className="ms-1 h-4 w-4" />}
                {t('تفعيل الإشعارات بالصوت')}
              </Button>
            )}
            {state === 'denied' && (
              <Button type="button" variant="outline" size="sm" onClick={refresh}>
                {t('التحقق مرة أخرى')}
              </Button>
            )}
            {installButton}
          </div>
        </div>
      </div>
    </section>
  )
}
