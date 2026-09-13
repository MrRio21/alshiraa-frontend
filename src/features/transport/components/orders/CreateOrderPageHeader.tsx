import type { ReactNode } from 'react'
import type { CreateOrderShipmentIdentity } from './createOrderShipmentIdentity'
import { t } from '@/i18n/t'

function Ltr({ children }: { children: string }) {
  return (
    <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
      {children}
    </span>
  )
}

export function CreateOrderPageHeader({
  identity,
}: {
  identity: CreateOrderShipmentIdentity
}) {
  const partyAndType = [identity.clientName || null, identity.typeLine || null]
    .filter(Boolean)
    .join(' · ')

  const secondary: Array<{ key: string; node: ReactNode }> = []
  if (identity.blNumber) {
    secondary.push({
      key: 'bl',
      node: (
        <>
          <span className="text-slate-500">B/L </span>
          <Ltr>{identity.blNumber}</Ltr>
        </>
      ),
    })
  }
  if (identity.bayanNumber) {
    secondary.push({
      key: 'bayan',
      node: (
        <>
          
          {t('البيان')} <Ltr>{identity.bayanNumber}</Ltr>
        </>
      ),
    })
  }
  if (identity.isContainerCargo) {
    if (identity.singleContainerNumber) {
      secondary.push({
        key: 'container',
        node: (
          <>
            
            {t('رقم الحاوية:')} <Ltr>{identity.singleContainerNumber}</Ltr>
          </>
        ),
      })
    } else if (identity.containerCountLabel) {
      secondary.push({
        key: 'containers',
        node: identity.containerCountLabel,
      })
    }
  }

  return (
    <header className="min-w-0" aria-label={t('بيانات الشحنة')}>
      <p className="text-[11px] font-medium tracking-wide text-slate-500">{t('إنشاء أمر نقل')}</p>
      <h1 className="mt-0.5 font-mono text-2xl font-bold leading-tight tracking-wide text-slate-900">
        <Ltr>{identity.transactionNumber}</Ltr>
      </h1>
      {partyAndType ? (
        <p className="mt-1 text-sm font-semibold text-slate-800">{partyAndType}</p>
      ) : null}
      {secondary.length > 0 ? (
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-0 text-xs text-slate-600">
          {secondary.map((item, index) => (
            <span key={item.key} className="inline-flex items-baseline">
              {index > 0 ? <span className="mx-1.5 text-slate-300">·</span> : null}
              {item.node}
            </span>
          ))}
        </p>
      ) : null}
    </header>
  )
}
