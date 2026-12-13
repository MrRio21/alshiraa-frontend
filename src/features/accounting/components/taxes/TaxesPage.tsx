import { useSearchParams } from 'react-router-dom'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { VAT_SETTLEMENTS_INDEX, ZAKAT_TAX_INDEX } from '../../constants/permissions'
import { VatReturnPanel } from '../vat/VatReturnPanel'
import { ZakatTaxPanel } from '../zakat/ZakatTaxPanel'

type TaxTab = 'vat' | 'zakat'

/** الضريبة والزكاة: the VAT return and the yearly zakat / income tax, one tab each, by permission. */
export function TaxesPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [searchParams, setSearchParams] = useSearchParams()
  const tabs: TaxTab[] = [
    ...(hasPermission(VAT_SETTLEMENTS_INDEX) ? (['vat'] as const) : []),
    ...(hasPermission(ZAKAT_TAX_INDEX) ? (['zakat'] as const) : []),
  ]
  const requested = searchParams.get('tab') as TaxTab | null
  const tab = requested !== null && tabs.includes(requested) ? requested : tabs[0]

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <h1 className="text-xl font-bold text-slate-800">{t('الضريبة والزكاة')}</h1>
      {tab ? (
        <Tabs value={tab} onValueChange={(value) => setSearchParams({ tab: value }, { replace: true })}>
          {tabs.length > 1 ? (
            <TabsList>
              <TabsTrigger value="vat">{t('الإقرار الضريبي')}</TabsTrigger>
              <TabsTrigger value="zakat">{t('الزكاة وضريبة الدخل')}</TabsTrigger>
            </TabsList>
          ) : null}
          {tabs.includes('vat') ? <TabsContent value="vat"><VatReturnPanel /></TabsContent> : null}
          {tabs.includes('zakat') ? <TabsContent value="zakat"><ZakatTaxPanel /></TabsContent> : null}
        </Tabs>
      ) : null}
    </TransportListPageLayout>
  )
}
