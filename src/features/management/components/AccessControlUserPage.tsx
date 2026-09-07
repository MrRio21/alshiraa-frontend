import { Link, useParams } from 'react-router-dom'
import { getErrorMessage } from '@/lib/axios'
import { useAccessControlUser } from '../hooks/useAccessControlUser'
import { getPermissionResourceLabel } from '../utils/accessControlLabels'
import { getShipmentPath, getWarningSampleShipmentIds } from '../utils/accessControlWarnings'
import { AccessPreviewDisclaimer } from './access-control/AccessPreviewDisclaimer'
import { AccessWarningCards } from './access-control/AccessWarningCards'
import { BypassBanner } from './access-control/BypassBanner'
import { DirectPermissionsSection } from './access-control/DirectPermissionsSection'
import { PermissionGroups } from './access-control/PermissionGroups'
import { UserAccessHeader } from './access-control/UserAccessHeader'
import { ManagementErrorState, ManagementSkeleton } from './shared/ManagementState'

export function AccessControlUserPage() {
  const { id } = useParams()
  const userId = id ? Number.parseInt(id, 10) : 0
  const query = useAccessControlUser(userId)

  if (query.isLoading) {
    return (
      <div className="space-y-5" dir="rtl">
        <ManagementSkeleton rows={8} />
      </div>
    )
  }

  if (query.isError || !query.data) {
    return (
      <ManagementErrorState
        message={getErrorMessage(query.error, 'تعذر تحميل صلاحيات المستخدم')}
        onRetry={() => void query.refetch()}
      />
    )
  }

  const detail = query.data
  const permissions = detail.permissions

  return (
    <div className="space-y-5" dir="rtl">
      <UserAccessHeader detail={detail} />
      <AccessWarningCards warnings={detail.access_warnings} />

      {detail.permission_bypass && (
        <BypassBanner
          source={detail.permission_bypass_source}
          sources={detail.permission_bypass_sources}
        />
      )}

      <AccessPreviewDisclaimer
        capabilities={detail.access_preview.assignee_dependent_capabilities ?? []}
      />

      {detail.operational_assignment_count > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold text-slate-800">المعاملات الحالية</h2>
          <p className="mt-1 text-sm text-slate-600">
            {detail.operational_assignment_count.toLocaleString('ar-SA')} معاملات مسندة حاليًا
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-sm">
            {detail.access_warnings.flatMap(getWarningSampleShipmentIds).map((shipmentId) => (
              <Link
                key={shipmentId}
                to={getShipmentPath(shipmentId)}
                className="text-navy-700 hover:underline"
              >
                شحنة #{shipmentId}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="card grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryStat label="عبر الأدوار" value={permissions.role_derived.length} />
        <SummaryStat label="صلاحيات مباشرة" value={permissions.direct.length} />
        <SummaryStat
          label="الصلاحيات الفعلية"
          value={permissions.effective_catalog.length}
          note={detail.catalog_permissions_complete ? undefined : 'كتالوج غير مكتمل'}
        />
        {detail.permission_bypass && <SummaryStat label="تجاوز شامل" value="نعم" />}
      </section>

      {Object.keys(detail.capabilities?.groups ?? {}).length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold text-slate-800">ملخص القدرات من الكتالوج</h2>
          {!detail.capabilities.complete && (
            <p className="mt-1 text-sm text-slate-500">هذا الملخص غير مكتمل بسبب التجاوز الشامل</p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(detail.capabilities.groups).map(([resource, flags]) => (
              <span key={resource} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
                {getPermissionResourceLabel(resource)}
                {flags.view ? ' · عرض' : ''}
                {flags.create ? ' · إضافة' : ''}
                {flags.update ? ' · تعديل' : ''}
                {flags.delete ? ' · حذف' : ''}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold text-slate-800">مجموعات الصلاحيات</h2>
        <p className="text-sm text-slate-500">مصدر كل صلاحية يظهر بجانب اسمها</p>
        <PermissionGroups groups={permissions.groups} />
      </section>

      <section className="card space-y-3 p-5">
        <h2 className="font-semibold text-slate-800">الصلاحيات المباشرة</h2>
        <DirectPermissionsSection
          analysis={permissions.direct_analysis}
          groups={permissions.groups}
        />
      </section>
    </div>
  )
}

function SummaryStat({
  label,
  value,
  note,
}: {
  label: string
  value: number | string
  note?: string
}) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-semibold tabular-nums text-slate-800">
        {typeof value === 'number' ? value.toLocaleString('ar-SA') : value}
      </p>
      {note && <p className="text-[11px] text-slate-400">{note}</p>}
    </div>
  )
}
