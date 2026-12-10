import { useState } from 'react'
import { Package, Route } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { DriverAllowanceRoutesTab } from './DriverAllowanceRoutesTab'
import { DriverAllowanceServicesTab } from './DriverAllowanceServicesTab'
import { t } from '@/i18n/t'

/** رد السائق (master data): amounts per route and per shipment service, shared by all trip-allowance drivers. */
export function DriverAllowanceRatesPage() {
  const [tab, setTab] = useState<'routes' | 'services'>('routes')

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">{t('رد السائق')}</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {t('مبالغ رد السائق للوجهات وخدمات الشحنة — نفس المبالغ لكل السائقين الذين يعملون برد سائق')}
        </p>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(value as typeof tab)} className="space-y-6">
        <TabsList>
          <TabsTrigger value="routes" className="gap-1.5">
            <Route className="h-4 w-4" aria-hidden />
            {t('الوجهات')}
          </TabsTrigger>
          <TabsTrigger value="services" className="gap-1.5">
            <Package className="h-4 w-4" aria-hidden />
            {t('خدمات الشحنة')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="routes">
          <DriverAllowanceRoutesTab />
        </TabsContent>
        <TabsContent value="services">
          <DriverAllowanceServicesTab />
        </TabsContent>
      </Tabs>
    </TransportListPageLayout>
  )
}
