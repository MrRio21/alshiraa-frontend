import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Building2, FileText, Mail, MapPin, Phone, Receipt, Truck, UserRound, Users } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getErrorMessage } from '@/lib/axios'
import { getPaginatedItems, getTotalCount } from '@/lib/normalizePagination'
import { EmptyState } from '@/components/shared/EmptyState'
import { Can } from '@/components/shared/Can'
import { hideCols } from '@/components/shared/listTableVisibility'
import { useAuthStore } from '@/store/authStore'
import {
  useTransportCarriers,
  useUpdateTransportCarrier,
  useDeleteTransportCarrier,
} from '../../hooks/useTransportCarriers'
import {
  CountChip,
  EmptyValue,
  IdentityCell,
  MetaLine,
  MetaStack,
  RegisterCell,
  RegisterRow,
  RegisterRowActions,
  RegisterSkeleton,
  RegisterTable,
  StatusPill,
} from '../shared/TransportRegisterTable'
import { TransportListPageLayout } from '../shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '../shared/TransportTablePaginationFooter'
import {
  TRANSPORT_FILTER_CONTROL,
  TransportFilterField,
  TransportListFilters,
} from '../shared/TransportListFilters'
import { TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS } from '../../utils/transportEnums'
import { t } from '@/i18n/t'

export function CarriersListPage() {
  const navigate = useNavigate()
  const hasPermission = useAuthStore((s) => s.hasPermission)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')

  const { data, isLoading, error } = useTransportCarriers({
    page,
    per_page: 10,
    search: search || undefined,
    status,
  })
  const { mutate: updateCarrier } = useUpdateTransportCarrier()
  const { mutate: deleteCarrier } = useDeleteTransportCarrier()

  const carriers = getPaginatedItems(data)
  const total = getTotalCount(data)
  const statusLabel = TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.find((option) => option.value === status)?.label
  const filterChips =
    status !== 'all' && statusLabel ? [{ key: 'status', label: statusLabel }] : []

  function resetFilters() {
    setStatus('all')
    setPage(1)
  }

  const handleToggleActive = (id: number, name: string, isActive: boolean) => {
    const next = !isActive
    const verb = next ? t('تفعيل') : t('إيقاف')
    if (confirm(`هل تريد ${verb} مورد النقل "${name}"؟`)) {
      updateCarrier({ id, data: { is_active: next } })
    }
  }

  const handleDelete = (id: number, name: string) => {
    if (confirm(`هل أنت متأكد من حذف مورد النقل "${name}"؟`)) {
      deleteCarrier(id)
    }
  }

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 animate-slide-up">
        <p>{t('حدث خطأ في تحميل البيانات')}</p>
        <p className="text-sm text-slate-500 mt-2">{getErrorMessage(error)}</p>
      </div>
    )
  }

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('موردين النقل')}</h1>
          <p className="text-slate-500 text-sm mt-0.5">{t('إدارة موردين النقل —')} {total}  {t('سجل')}</p>
        </div>
        <Can permission="transport-carriers.store">
          <Link to="/transport/carriers/create">
            <button type="button" className="btn-primary">
              <Plus className="w-4 h-4" />
              
              {t('شركة جديدة')}
            </button>
          </Link>
        </Can>
      </div>

      <TransportListFilters
        search={search}
        onSearchChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('البحث...')}
        chips={filterChips}
        onClearChip={() => resetFilters()}
        onReset={resetFilters}
        panelId="transport-carriers-filters"
      >
        <TransportFilterField label={t('الحالة')}>
          <select
            className={cn(TRANSPORT_FILTER_CONTROL, 'lg:w-[160px]')}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
          >
            {TRANSPORT_ENTITY_STATUS_FILTER_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {t(f.label)}
              </option>
            ))}
          </select>
        </TransportFilterField>
      </TransportListFilters>

      <RegisterTable
        tableClassName={hideCols({ 3: 'lg', 5: 'xl' })}
        columns={[
          { key: 'carrier', label: t('مورد النقل') },
          { key: 'contact', label: t('التواصل') },
          { key: 'city', label: t('المدينة') },
          { key: 'fleet', label: t('الأسطول') },
          { key: 'registration', label: t('السجل والضريبة') },
          { key: 'status', label: t('الحالة') },
          { key: 'actions', label: t('الإجراءات') },
        ]}
        footer={
          !isLoading && carriers.length > 0 ? (
            <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} />
          ) : null
        }
      >
              {isLoading ? (
                <RegisterSkeleton cols={7} />
              ) : carriers.length === 0 ? (
                <EmptyState
                  title={t('لا توجد شركات نقل')}
                  description={t('أضف مورد نقل جديد للبدء')}
                  icon={Building2}
                  colSpan={7}
                  action={
                    hasPermission('transport-carriers.store')
                      ? {
                          label: t('إضافة شركة'),
                          onClick: () => navigate('/transport/carriers/create'),
                        }
                      : undefined
                  }
                />
              ) : (
                carriers.map((carrier) => {
                  const hasContact = carrier.contact_person_name || carrier.phone || carrier.email
                  const city = carrier.city?.name_ar ?? (carrier.city_id ? `#${carrier.city_id}` : null)
                  return (
                    <RegisterRow key={carrier.id}>
                      <RegisterCell>
                        <IdentityCell
                          title={carrier.name_ar}
                          subtitle={carrier.name_en}
                          code={carrier.carrier_code}
                          avatarName={carrier.name_ar}
                          inactive={!carrier.is_active}
                          to={
                            hasPermission('transport-carriers.show')
                              ? `/transport/carriers/${carrier.id}`
                              : undefined
                          }
                        />
                      </RegisterCell>
                      <RegisterCell>
                        {hasContact ? (
                          <MetaStack>
                            {carrier.contact_person_name ? (
                              <MetaLine icon={UserRound}>{carrier.contact_person_name}</MetaLine>
                            ) : null}
                            {carrier.phone ? (
                              <MetaLine icon={Phone} mono>
                                {carrier.phone}
                              </MetaLine>
                            ) : null}
                            {carrier.email ? (
                              <MetaLine icon={Mail} muted>
                                {carrier.email}
                              </MetaLine>
                            ) : null}
                          </MetaStack>
                        ) : (
                          <EmptyValue />
                        )}
                      </RegisterCell>
                      <RegisterCell>
                        {city ? <MetaLine icon={MapPin}>{city}</MetaLine> : <EmptyValue />}
                      </RegisterCell>
                      <RegisterCell>
                        <div className="flex items-center gap-1.5">
                          <CountChip icon={Users} value={carrier.drivers_count} label={t('سائق')} />
                          <CountChip icon={Truck} value={carrier.vehicles_count} label={t('مركبة')} />
                        </div>
                      </RegisterCell>
                      <RegisterCell>
                        {carrier.cr_number || carrier.vat_number ? (
                          <MetaStack>
                            {carrier.cr_number ? (
                              <MetaLine icon={FileText} mono>
                                {carrier.cr_number}
                              </MetaLine>
                            ) : null}
                            {carrier.vat_number ? (
                              <MetaLine icon={Receipt} mono muted>
                                {carrier.vat_number}
                              </MetaLine>
                            ) : null}
                          </MetaStack>
                        ) : (
                          <EmptyValue />
                        )}
                      </RegisterCell>
                      <RegisterCell>
                        <StatusPill isActive={carrier.is_active} />
                      </RegisterCell>
                      <RegisterCell actions>
                        <RegisterRowActions
                          id={carrier.id}
                          basePath="/transport/carriers"
                          name={carrier.name_ar}
                          isActive={carrier.is_active}
                          showPermission="transport-carriers.show"
                          updatePermission="transport-carriers.update"
                          destroyPermission="transport-carriers.destroy"
                          onToggleStatus={() =>
                            handleToggleActive(carrier.id, carrier.name_ar, carrier.is_active)
                          }
                          onDelete={() => handleDelete(carrier.id, carrier.name_ar)}
                        />
                      </RegisterCell>
                    </RegisterRow>
                  )
                })
              )}
      </RegisterTable>
    </TransportListPageLayout>
  )
}
