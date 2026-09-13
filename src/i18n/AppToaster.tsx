import { Toaster } from 'sonner'
import { localeDir } from '@/i18n/locale'
import { useLocale } from '@/i18n/navigation'

export function AppToaster() {
  const locale = useLocale()
  const dir = localeDir(locale)
  return (
    <Toaster
      position={dir === 'rtl' ? 'top-left' : 'top-right'}
      dir={dir}
      richColors
      closeButton
    />
  )
}
