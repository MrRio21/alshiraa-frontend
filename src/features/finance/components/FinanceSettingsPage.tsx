import { useMemo, useState } from 'react'
import { Loader2, Settings } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/authStore'
import {
  EDITABLE_SETTING_KEYS,
  FINANCE_PERMISSIONS,
  SETTING_LABELS,
} from '../constants/finance.constants'
import {
  useCloseFiscalYear,
  useFinanceSettings,
  useFiscalYearPreview,
  useUpdateFinanceSetting,
  useUploadCompanyLogo,
} from '../hooks/useFinanceSettings'
import { formatInvoiceMoney } from '../utils/clientInvoiceDisplay'
import { FinanceQueryError } from './FinanceQueryError'
import type { FinanceSetting } from '../types/financeSetting.type'
import { t } from '@/i18n/t'

function settingsMap(list: FinanceSetting[] | undefined): Record<string, string> {
  const map: Record<string, string> = {}
  for (const item of list ?? []) {
    map[item.key] = item.value == null ? '' : String(item.value)
  }
  return map
}

export function FinanceSettingsPage() {
  const { data, isLoading, isError, error, refetch } = useFinanceSettings()
  const map = useMemo(() => settingsMap(data), [data])
  const updateSetting = useUpdateFinanceSetting()
  const uploadLogo = useUploadCompanyLogo()
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const canUpdate = useAuthStore((state) => state.hasPermission(FINANCE_PERMISSIONS.settingsUpdate))
  const yearDefault = new Date().getFullYear()
  const [year, setYear] = useState(yearDefault)
  const [previewYear, setPreviewYear] = useState<number | undefined>(undefined)
  const [ackNotes, setAckNotes] = useState('')
  const [acceptWarnings, setAcceptWarnings] = useState(false)
  const preview = useFiscalYearPreview(previewYear, previewYear != null)
  const closeYear = useCloseFiscalYear()

  if (isError) {
    return (
      <FinanceQueryError
        error={error}
        forbiddenMessage={t('ليس لديك صلاحية لعرض إعدادات الحسابات')}
        errorMessage={t('تعذر تحميل الإعدادات')}
        onRetry={() => refetch()}
      />
    )
  }

  const valueOf = (key: string) => drafts[key] ?? map[key] ?? ''

  return (
    <div className="animate-slide-up space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50">
          <Settings className="h-5 w-5 text-navy-700" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-800">{t('إعدادات الحسابات')}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{t('بيانات الشركة والضريبة وإقفال السنة المالية')}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
        </div>
      ) : (
        <div className="card space-y-4 p-6">
          <h2 className="font-semibold text-slate-800">{t('بيانات الشركة والفترة')}</h2>
          {map.last_closed_fiscal_year ? (
            <p className="text-sm text-slate-600">
              
              {t('آخر سنة مقفلة:')} <span className="font-medium">{map.last_closed_fiscal_year}</span>
            </p>
          ) : null}
          <Can permission={FINANCE_PERMISSIONS.settingsUpdate}>
            <div>
              <Label htmlFor="company-logo">{t('شعار الشركة')}</Label>
              <input
                id="company-logo"
                type="file"
                accept="image/*"
                className="mt-1 block w-full text-sm"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) uploadLogo.mutate(file)
                }}
              />
              {map.company_logo_path ? (
                <p className="mt-1 text-xs text-slate-500">{map.company_logo_path}</p>
              ) : null}
            </div>
          </Can>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {EDITABLE_SETTING_KEYS.map((key) => (
              <div key={key}>
                <Label htmlFor={`setting-${key}`}>{t(SETTING_LABELS[key]) ?? key}</Label>
                <div className="mt-1 flex gap-2">
                  <input
                    id={`setting-${key}`}
                    className="input w-full"
                    value={valueOf(key)}
                    onChange={(e) => setDrafts((current) => ({ ...current, [key]: e.target.value }))}
                    disabled={!canUpdate}
                  />
                  <Can permission={FINANCE_PERMISSIONS.settingsUpdate}>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={updateSetting.isPending || valueOf(key) === (map[key] ?? '')}
                      onClick={() =>
                        updateSetting.mutate(
                          { key, value: key === 'shipment_tax' ? Number(valueOf(key)) : valueOf(key) },
                          {
                            onSuccess: () =>
                              setDrafts((current) => {
                                const next = { ...current }
                                delete next[key]
                                return next
                              }),
                          }
                        )
                      }
                    >
                      
                      {t('حفظ')}
                    </Button>
                  </Can>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Can anyOf={[FINANCE_PERMISSIONS.fiscalPreview, FINANCE_PERMISSIONS.fiscalClose]}>
        <div className="card space-y-4 p-6">
          <h2 className="font-semibold text-slate-800">{t('إقفال السنة المالية')}</h2>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <Label htmlFor="fiscal-year">{t('السنة')}</Label>
              <input
                id="fiscal-year"
                type="number"
                className="input mt-1 w-32"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              />
            </div>
            <Can permission={FINANCE_PERMISSIONS.fiscalPreview}>
              <Button type="button" variant="outline" onClick={() => setPreviewYear(year)}>
                
                {t('معاينة الإقفال')}
              </Button>
            </Can>
          </div>

          {preview.isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          ) : preview.data ? (
            <div className="space-y-3 text-sm">
              <p>
                
                {t('الفترة:')} {preview.data.period_start ?? '—'} → {preview.data.period_end ?? '—'}
              </p>
              <p>{t('الإيرادات:')} {formatInvoiceMoney(preview.data.revenue_total)}</p>
              <p>{t('المصروفات:')} {formatInvoiceMoney(preview.data.expenses_total)}</p>
              <p className="font-medium">{t('صافي الربح:')} {formatInvoiceMoney(preview.data.net_profit)}</p>
              {preview.data.already_closed ? (
                <p className="text-amber-700">{t('هذه السنة مقفلة مسبقاً.')}</p>
              ) : null}
              {(preview.data.warnings ?? []).length > 0 ? (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
                  <p className="mb-2 font-medium text-amber-900">
                    
                    {t('تحذيرات (')}{preview.data.warning_count ?? preview.data.warnings?.length})
                  </p>
                  <ul className="list-disc space-y-1 pe-5 text-amber-900">
                    {preview.data.warnings?.map((warning, index) => (
                      <li key={index}>{warning.message || warning.type || t('تحذير')}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-emerald-700">{t('لا توجد تحذيرات تشغيل مفتوحة.')}</p>
              )}
              <Can permission={FINANCE_PERMISSIONS.fiscalClose}>
                {!preview.data.already_closed ? (
                  <div className="space-y-3 border-t border-slate-100 pt-3">
                    {(preview.data.warnings ?? []).length > 0 ? (
                      <label className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={acceptWarnings}
                          onChange={(e) => setAcceptWarnings(e.target.checked)}
                        />
                        <span>{t('أقر بوجود العمليات المفتوحة وأتحمل مسؤولية الإقفال')}</span>
                      </label>
                    ) : null}
                    <div>
                      <Label htmlFor="ack-notes">{t('ملاحظات الإقرار')}</Label>
                      <textarea
                        id="ack-notes"
                        className="input mt-1 min-h-[72px] w-full"
                        value={ackNotes}
                        onChange={(e) => setAckNotes(e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      className="btn-primary"
                      disabled={
                        closeYear.isPending ||
                        ((preview.data.warnings ?? []).length > 0 && !acceptWarnings)
                      }
                      onClick={() =>
                        closeYear.mutate({
                          year: preview.data!.year,
                          payload: {
                            accept_open_operation_warnings:
                              (preview.data!.warnings ?? []).length > 0 ? true : undefined,
                            warnings_hash: preview.data!.warnings_hash ?? undefined,
                            acknowledgement_notes: ackNotes.trim() || undefined,
                          },
                        })
                      }
                    >
                      {closeYear.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                      
                      {t('إقفال السنة')} {preview.data.year}
                    </Button>
                  </div>
                ) : null}
              </Can>
            </div>
          ) : null}
        </div>
      </Can>
    </div>
  )
}
