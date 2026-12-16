import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Ban, Eye, HandCoins, Loader2, Pencil, Plus, Printer } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { TransportListPageLayout } from '@/features/transport/components/shared/TransportListPageLayout'
import { TransportTablePaginationFooter } from '@/features/transport/components/shared/TransportTablePaginationFooter'
import { TransportVehicleSelect } from '@/features/transport/components/shared/TransportVehicleSelect'
import { localizedName } from '@/i18n/locale'
import { t } from '@/i18n/t'
import { useAuthStore } from '@/store/authStore'
import { FIXED_ASSETS_CANCEL, FIXED_ASSETS_CANCEL_DISPOSAL, FIXED_ASSETS_DISPOSE, FIXED_ASSETS_STORE, FIXED_ASSETS_UPDATE } from '../../constants/permissions'
import { useAddOpeningAsset, useCancelDisposal, useCancelFixedAsset, useFixedAsset, useFixedAssetCategories, useFixedAssets, useUpdateFixedAsset } from '../../hooks/useFixedAssets'
import type { FixedAsset } from '../../types/fixedAsset.type'
import { fieldErrors, today } from '../expenses/expenseFormUtils'
import { printAssetDisposal } from '../vouchers/printPdf'
import { DisposeAssetDialog } from './DisposeAssetDialog'

const STATUS_LABELS: Record<string, string> = { active: 'نشط', disposed: 'مُباع / مُكهَّن', cancelled: 'ملغي' }

function Money({ value, bold }: { value: string | null | undefined; bold?: boolean }) {
  return (
    <span dir="ltr" className={cn('font-mono', bold && 'font-semibold')}>
      {value == null ? '—' : formatMoney(value)}
    </span>
  )
}

/** الأصول الثابتة: the register with cost, depreciation to date and book value; opening assets; data edits. */
export function FixedAssetsPage() {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const { data: categories } = useFixedAssetCategories()
  const { data, isLoading } = useFixedAssets({ search: search || undefined, category_id: categoryId ?? undefined, status: status || undefined, page, per_page: 20 })
  const [adding, setAdding] = useState(false)
  const [viewing, setViewing] = useState<number | null>(null)
  const [editing, setEditing] = useState<FixedAsset | null>(null)
  const [disposing, setDisposing] = useState<FixedAsset | null>(null)
  const cancel = useCancelFixedAsset()
  const assets = data?.data ?? []

  return (
    <TransportListPageLayout contentClassName="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-slate-800">{t('الأصول الثابتة')}</h1>
          <p className="text-sm text-slate-500">
            {t('يُسجل الأصل من فاتورة مشتريات (بند «أصل ثابت») أو كرصيد افتتاحي إذا كان موجوداً قبل النظام. الإهلاك قسط ثابت شهرياً من صفحة «الإهلاك».')}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/accounting/depreciation">{t('الإهلاك')}</Link>
          </Button>
          {hasPermission(FIXED_ASSETS_STORE) ? (
            <Button onClick={() => setAdding(true)}>
              <Plus className="ms-1 h-4 w-4" />
              {t('أصل قديم (رصيد افتتاحي)')}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          aria-label={t('بحث')}
          placeholder={t('بحث بالرقم أو الاسم أو اللوحة')}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
        />
        <select
          className="input max-w-xs"
          aria-label={t('الفئة')}
          value={categoryId ?? ''}
          onChange={(event) => {
            setCategoryId(event.target.value ? Number(event.target.value) : null)
            setPage(1)
          }}
        >
          <option value="">{t('كل الفئات')}</option>
          {(categories ?? []).map((category) => (
            <option key={category.id} value={category.id}>{localizedName(category)}</option>
          ))}
        </select>
        <select
          className="input max-w-xs"
          aria-label={t('الحالة')}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
        >
          <option value="">{t('كل الحالات')}</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{t(label)}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin text-slate-400" />
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-2 text-start">{t('الرقم')}</th>
                <th className="p-2 text-start">{t('الأصل')}</th>
                <th className="p-2 text-start">{t('الفئة')}</th>
                <th className="p-2 text-start">{t('المركبة')}</th>
                <th className="p-2 text-start">{t('بداية الاستخدام')}</th>
                <th className="p-2 text-start">{t('التكلفة')}</th>
                <th className="p-2 text-start">{t('مجمع الإهلاك')}</th>
                <th className="p-2 text-start">{t('القيمة الدفترية')}</th>
                <th className="p-2 text-start">{t('القسط الشهري')}</th>
                <th className="p-2 text-start" />
              </tr>
            </thead>
            <tbody>
              {assets.length === 0 ? (
                <tr><td colSpan={10} className="p-4 text-center text-slate-400">{t('لا توجد أصول')}</td></tr>
              ) : (
                assets.map((asset) => (
                  <tr key={asset.id} className={cn('border-t border-slate-100', asset.status === 'cancelled' && 'text-slate-400 line-through', asset.status === 'disposed' && 'text-slate-500')}>
                    <td className="p-2 font-mono" dir="ltr">{asset.number}</td>
                    <td className="p-2">
                      {asset.name}
                      {asset.purchase_invoice ? (
                        <Link to={`/accounting/purchase-invoices/${asset.purchase_invoice.id}`} className="block text-xs text-navy-700 hover:underline">
                          {t('فاتورة')} <span dir="ltr" className="font-mono">{asset.purchase_invoice.number}</span>
                        </Link>
                      ) : (
                        <span className="block text-xs text-slate-500">{t('رصيد افتتاحي')}</span>
                      )}
                      {asset.disposal ? (
                        <span className="mt-0.5 inline-block rounded bg-amber-50 px-1.5 text-xs text-amber-800">
                          {asset.disposal.type === 'sale' ? t('مُباع') : t('مُكهَّن')} <span dir="ltr" className="font-mono">{asset.disposal.number}</span> · <span dir="ltr" className="font-mono">{asset.disposal.disposal_date}</span>
                        </span>
                      ) : null}
                    </td>
                    <td className="p-2">{asset.category ? localizedName(asset.category) : '—'}</td>
                    <td className="p-2" dir="ltr">{asset.vehicle?.plate_number ?? '—'}</td>
                    <td className="p-2 font-mono" dir="ltr">{asset.in_service_date}</td>
                    <td className="p-2"><Money value={asset.cost} /></td>
                    <td className="p-2"><Money value={asset.accumulated_depreciation} /></td>
                    <td className="p-2"><Money value={asset.book_value} bold /></td>
                    <td className="p-2"><Money value={asset.monthly_depreciation} /></td>
                    <td className="p-2">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" aria-label={`${t('عرض')} ${asset.number}`} onClick={() => setViewing(asset.id)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                        {asset.status === 'active' && hasPermission(FIXED_ASSETS_UPDATE) ? (
                          <Button size="sm" variant="ghost" aria-label={`${t('تعديل')} ${asset.number}`} onClick={() => setEditing(asset)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {asset.status === 'active' && hasPermission(FIXED_ASSETS_DISPOSE) ? (
                          <Button size="sm" variant="ghost" aria-label={`${t('بيع أو تكهين')} ${asset.number}`} onClick={() => setDisposing(asset)}>
                            <HandCoins className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {asset.status === 'active' && asset.source === 'opening' && hasPermission(FIXED_ASSETS_CANCEL) ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600 hover:bg-red-50"
                            aria-label={`${t('إلغاء')} ${asset.number}`}
                            disabled={cancel.isPending}
                            onClick={() => {
                              if (window.confirm(t('إلغاء الأصل وقيد رصيده الافتتاحي؟'))) cancel.mutate(asset.id)
                            }}
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {!isLoading && assets.length > 0 ? <TransportTablePaginationFooter meta={data?.meta} onPageChange={setPage} /> : null}
      </div>

      {adding ? <OpeningAssetDialog onClose={() => setAdding(false)} /> : null}
      {viewing !== null ? <AssetDialog id={viewing} onClose={() => setViewing(null)} /> : null}
      {editing ? <EditAssetDialog asset={editing} onClose={() => setEditing(null)} /> : null}
      {disposing ? <DisposeAssetDialog asset={disposing} onClose={() => setDisposing(null)} /> : null}
    </TransportListPageLayout>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-slate-600">{label}</Label>
      {children}
      {error ? <p className="text-xs text-red-500">{error}</p> : null}
    </div>
  )
}

function OpeningAssetDialog({ onClose }: { onClose: () => void }) {
  const { data: categories } = useFixedAssetCategories()
  const add = useAddOpeningAsset()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    categoryId: null as number | null,
    name: '',
    vehicleId: null as number | null,
    acquisitionDate: '',
    inServiceDate: '',
    openingDate: today(),
    cost: '',
    accumulated: '',
    life: '',
    salvage: '',
  })
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }))
  const categoryId = form.categoryId ?? categories?.find((category) => category.is_active)?.id ?? null
  const category = categories?.find((item) => item.id === categoryId)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!categoryId) return
    add.mutate(
      {
        fixed_asset_category_id: categoryId,
        name: form.name.trim(),
        vehicle_id: form.vehicleId,
        acquisition_date: form.acquisitionDate,
        in_service_date: form.inServiceDate || null,
        opening_date: form.openingDate,
        cost: Number(form.cost || 0),
        accumulated_depreciation: Number(form.accumulated || 0),
        useful_life_months: form.life ? Number(form.life) : null,
        salvage_value: Number(form.salvage || 0),
        notes: null,
      },
      { onSuccess: onClose, onError: (error: unknown) => setErrors(fieldErrors(error)) },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('أصل قديم (رصيد افتتاحي)')}</DialogTitle>
          <DialogDescription>
            {t('لأصل كان لدى الشركة قبل النظام: التكلفة الأصلية والإهلاك المسجل عليه حتى تاريخ الرصيد الافتتاحي. يبدأ الإهلاك الشهري من شهر الرصيد الافتتاحي.')}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Field label={t('الفئة')} error={errors.fixed_asset_category_id}>
            <select className="input w-full" aria-label={t('الفئة')} value={categoryId ?? ''} onChange={(event) => set({ categoryId: Number(event.target.value) })}>
              {(categories ?? []).filter((item) => item.is_active).map((item) => (
                <option key={item.id} value={item.id}>{localizedName(item)}</option>
              ))}
            </select>
          </Field>
          <Field label={t('اسم الأصل')} error={errors.name}>
            <Input aria-label={t('اسم الأصل')} value={form.name} onChange={(event) => set({ name: event.target.value })} required />
          </Field>
          <Field label={t('المركبة (اختياري)')} error={errors.vehicle_id}>
            <TransportVehicleSelect value={form.vehicleId} onChange={(id) => set({ vehicleId: id })} activeOnly={false} placeholder={t('— بدون مركبة —')} />
          </Field>
          <Field label={t('تاريخ الشراء')} error={errors.acquisition_date}>
            <Input type="date" max={today()} aria-label={t('تاريخ الشراء')} value={form.acquisitionDate} onChange={(event) => set({ acquisitionDate: event.target.value })} required />
          </Field>
          <Field label={t('بداية الاستخدام (فارغ = تاريخ الشراء)')} error={errors.in_service_date}>
            <Input type="date" aria-label={t('بداية الاستخدام')} value={form.inServiceDate} onChange={(event) => set({ inServiceDate: event.target.value })} />
          </Field>
          <Field label={t('تاريخ الرصيد الافتتاحي')} error={errors.opening_date}>
            <Input type="date" max={today()} aria-label={t('تاريخ الرصيد الافتتاحي')} value={form.openingDate} onChange={(event) => set({ openingDate: event.target.value })} required />
          </Field>
          <Field label={t('التكلفة الأصلية')} error={errors.cost}>
            <NumberInput aria-label={t('التكلفة الأصلية')} value={form.cost} onValueChange={(value) => set({ cost: value })} />
          </Field>
          <Field label={t('الإهلاك المتراكم حتى الرصيد الافتتاحي')} error={errors.accumulated_depreciation}>
            <NumberInput aria-label={t('الإهلاك المتراكم')} value={form.accumulated} placeholder="0" onValueChange={(value) => set({ accumulated: value })} />
          </Field>
          <Field label={t('العمر الإنتاجي (بالأشهر)')} error={errors.useful_life_months}>
            <NumberInput aria-label={t('العمر الإنتاجي (بالأشهر)')} value={form.life} placeholder={String(category?.useful_life_months ?? '')} onValueChange={(value) => set({ life: value })} />
          </Field>
          <Field label={t('القيمة المتبقية في نهاية العمر (اختياري)')} error={errors.salvage_value}>
            <NumberInput aria-label={t('القيمة المتبقية')} value={form.salvage} placeholder="0" onValueChange={(value) => set({ salvage: value })} />
          </Field>
          <DialogFooter className="md:col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={add.isPending}>{t('حفظ')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditAssetDialog({ asset, onClose }: { asset: FixedAsset; onClose: () => void }) {
  const update = useUpdateFixedAsset()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [form, setForm] = useState({
    name: asset.name,
    vehicleId: asset.vehicle?.id ?? null,
    inServiceDate: asset.in_service_date ?? '',
    life: String(asset.useful_life_months),
    salvage: asset.salvage_value,
  })
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }))

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    update.mutate(
      {
        id: asset.id,
        data: {
          name: form.name.trim(),
          vehicle_id: form.vehicleId,
          in_service_date: form.inServiceDate || null,
          useful_life_months: Number(form.life),
          salvage_value: Number(form.salvage || 0),
        },
      },
      { onSuccess: onClose, onError: (error: unknown) => setErrors(fieldErrors(error)) },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('تعديل بيانات الأصل')} <span dir="ltr" className="font-mono">{asset.number}</span></DialogTitle>
          <DialogDescription>{t('تتغير التكلفة فقط بإشعار على فاتورة الشراء. يُطبَّق العمر والقيمة المتبقية الجديدان على الأشهر القادمة.')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <Field label={t('اسم الأصل')} error={errors.name}>
            <Input aria-label={t('اسم الأصل')} value={form.name} onChange={(event) => set({ name: event.target.value })} required />
          </Field>
          <Field label={t('المركبة (اختياري)')} error={errors.vehicle_id}>
            <TransportVehicleSelect value={form.vehicleId} onChange={(id) => set({ vehicleId: id })} activeOnly={false} placeholder={t('— بدون مركبة —')} />
          </Field>
          <Field label={t('بداية الاستخدام (لا تتغير بعد أول إهلاك)')} error={errors.in_service_date}>
            <Input type="date" aria-label={t('بداية الاستخدام')} value={form.inServiceDate} onChange={(event) => set({ inServiceDate: event.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('العمر الإنتاجي (بالأشهر)')} error={errors.useful_life_months}>
              <NumberInput aria-label={t('العمر الإنتاجي (بالأشهر)')} value={form.life} onValueChange={(value) => set({ life: value })} />
            </Field>
            <Field label={t('القيمة المتبقية')} error={errors.salvage_value}>
              <NumberInput aria-label={t('القيمة المتبقية')} value={form.salvage} onValueChange={(value) => set({ salvage: value })} />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{t('إلغاء')}</Button>
            <Button type="submit" disabled={update.isPending}>{t('حفظ')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function AssetDialog({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: asset, isLoading } = useFixedAsset(id)

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{asset ? <>{asset.name} <span dir="ltr" className="font-mono text-sm">{asset.number}</span></> : t('الأصل')}</DialogTitle>
          <DialogDescription>{asset?.category ? localizedName(asset.category) : null}</DialogDescription>
        </DialogHeader>
        {isLoading || !asset ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
        ) : (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <p>{t('تاريخ الشراء')}: <span dir="ltr" className="font-mono">{asset.acquisition_date}</span></p>
              <p>{t('بداية الاستخدام')}: <span dir="ltr" className="font-mono">{asset.in_service_date}</span></p>
              <p>{t('العمر الإنتاجي')}: {asset.useful_life_months} {t('شهر')}</p>
              <p>{t('القيمة المتبقية')}: <Money value={asset.salvage_value} /></p>
              <p>{t('التكلفة')}: <Money value={asset.cost} /></p>
              <p>{t('مجمع الإهلاك')}: <Money value={asset.accumulated_depreciation} /></p>
              <p>{t('القسط الشهري')}: <Money value={asset.monthly_depreciation} /></p>
              <p className="font-semibold">{t('القيمة الدفترية')}: <Money value={asset.book_value} bold /></p>
            </div>
            {asset.disposal ? <DisposalBlock disposal={asset.disposal} /> : null}
            <div className="space-y-1">
              <h3 className="font-semibold text-slate-700">{t('الإهلاك الشهري')}</h3>
              <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-100">
                <table className="w-full">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="p-2 text-start">{t('الشهر')}</th>
                      <th className="p-2 text-start">{t('المبلغ')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(asset.depreciation_history ?? []).length === 0 ? (
                      <tr><td colSpan={2} className="p-3 text-center text-slate-400">{t('لا يوجد إهلاك بعد')}</td></tr>
                    ) : (
                      (asset.depreciation_history ?? []).map((row) => (
                        <tr key={row.month} className="border-t border-slate-100">
                          <td className="p-2 font-mono" dir="ltr">{row.month}</td>
                          <td className="p-2"><Money value={row.amount} /></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** The sale / scrapping of a disposed asset: print it, or cancel it (the asset comes back active). */
function DisposalBlock({ disposal }: { disposal: NonNullable<FixedAsset['disposal']> }) {
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const cancel = useCancelDisposal()
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason] = useState('')
  const gain = Number(disposal.gain_loss)

  return (
    <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3" data-testid="asset-disposal">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-amber-900">
          {disposal.type === 'sale' ? t('بِيع') : t('كُهِّن')} <span dir="ltr" className="font-mono">{disposal.number}</span> · <span dir="ltr" className="font-mono">{disposal.disposal_date}</span>
        </p>
        <div className="flex gap-1">
          <Button size="sm" variant="outline" onClick={() => void printAssetDisposal(disposal.id)}>
            <Printer className="ms-1 h-4 w-4" />
            {t('طباعة')}
          </Button>
          {hasPermission(FIXED_ASSETS_CANCEL_DISPOSAL) && !cancelling ? (
            <Button size="sm" variant="outline" className="text-red-600" onClick={() => setCancelling(true)}>
              <Ban className="ms-1 h-4 w-4" />
              {t('إلغاء البيع')}
            </Button>
          ) : null}
        </div>
      </div>
      <p>
        {disposal.type === 'sale' ? <>{t('المبلغ المستلم')}: <Money value={disposal.amount} /> — </> : null}
        <span className={gain >= 0 ? 'text-emerald-700' : 'text-red-600'}>{gain >= 0 ? t('ربح') : t('خسارة')}: <Money value={String(Math.abs(gain))} /></span>
      </p>
      {cancelling ? (
        <div className="space-y-2">
          <Label htmlFor="fad-cancel-reason">{t('سبب الإلغاء')}</Label>
          <textarea id="fad-cancel-reason" className="input min-h-16 w-full" value={reason} onChange={(event) => setReason(event.target.value)} />
          <p className="text-xs text-slate-600">{t('سيُلغى القيد ويعود الأصل نشطاً. يُرفض الإلغاء إذا سُجل إهلاك شهر البيع، أو صُرف المبلغ من الخزينة.')}</p>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setCancelling(false)}>{t('رجوع')}</Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={!reason.trim() || cancel.isPending}
              onClick={() => cancel.mutate({ id: disposal.id, reason: reason.trim() }, { onSuccess: () => setCancelling(false) })}
            >
              {t('تأكيد الإلغاء')}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
