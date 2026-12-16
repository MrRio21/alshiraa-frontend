import { useState } from 'react'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { NumberInput } from '@/components/ui/number-input'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { formatMoney } from '@/features/contracts/utils/contractLabels'
import { getErrorMessage } from '@/lib/axios'
import { t } from '@/i18n/t'
import { useDisposalPreview, useDisposeAsset } from '../../hooks/useFixedAssets'
import type { FixedAsset, FixedAssetDisposalType } from '../../types/fixedAsset.type'
import { fieldErrors, fromCents, toCents, today } from '../expenses/expenseFormUtils'

const CASH_KIND_LABELS: Record<string, string> = { cash_box: 'خزينة', bank: 'بنك', wallet: 'محفظة' }

const money = (value: string | number) => <span dir="ltr" className="font-mono">{formatMoney(String(value))}</span>

/**
 * Selling or scrapping an asset. Shows its cost, depreciation and book value
 * on the day and the gain or loss before saving; a sale lands in a treasury /
 * bank / wallet with optional VAT, scrapping has no price.
 */
export function DisposeAssetDialog({ asset, onClose }: { asset: FixedAsset; onClose: () => void }) {
  const [type, setType] = useState<FixedAssetDisposalType>('sale')
  const [date, setDate] = useState(today())
  const [cashId, setCashId] = useState<number | null>(null)
  const [price, setPrice] = useState('')
  const [taxable, setTaxable] = useState(false)
  const [buyer, setBuyer] = useState('')
  const [reference, setReference] = useState('')
  const [description, setDescription] = useState('')
  const [attachment, setAttachment] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { data: preview, isLoading } = useDisposalPreview(asset.id, date)
  const dispose = useDisposeAsset()

  const sale = type === 'sale'
  const withVat = sale && taxable && Boolean(preview?.vat_registered)
  const priceCents = sale ? toCents(price || 0) : 0
  const taxCents = withVat ? Math.round((priceCents * Number(preview?.tax_rate ?? 0)) / 100) : 0
  const gainCents = priceCents - toCents(preview?.book_value ?? 0)
  const blocked = preview?.blocked_reason ?? null
  const ready = !blocked && (!sale || (cashId !== null && priceCents > 0))

  const submit = () => {
    if (!ready) return
    dispose.mutate(
      {
        id: asset.id,
        data: {
          type,
          disposal_date: date,
          cash_account_id: sale ? cashId : null,
          price: sale ? price : undefined,
          is_taxable: withVat,
          buyer_name: sale ? buyer.trim() || undefined : undefined,
          reference: reference.trim() || undefined,
          description: description.trim() || undefined,
          attachment,
        },
      },
      {
        onSuccess: onClose,
        onError: (error: unknown) => {
          const fields = fieldErrors(error)
          setErrors(fields)
          if (Object.keys(fields).length === 0) toast.error(getErrorMessage(error, t('تعذر تسجيل العملية')))
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('بيع أصل أو تكهينه')} <span dir="ltr" className="font-mono text-sm">{asset.number}</span></DialogTitle>
          <DialogDescription>
            {asset.name}
            {asset.vehicle ? <> · <span dir="ltr">{asset.vehicle.plate_number}</span></> : null}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="flex gap-2" role="radiogroup" aria-label={t('العملية')}>
            {(['sale', 'scrap'] as const).map((option) => (
              <Button key={option} type="button" variant={type === option ? 'default' : 'outline'} aria-pressed={type === option} onClick={() => setType(option)}>
                {option === 'sale' ? t('بيع') : t('تكهين')}
              </Button>
            ))}
          </div>
          <p className="text-slate-500">
            {sale
              ? t('يدخل المبلغ إلى الخزينة أو البنك، ويُسجل الفرق بين السعر والقيمة الدفترية ربحاً أو خسارة.')
              : t('لمركبة كُهّنت أو سُرقت: لا يوجد سعر، وتُسجل القيمة الدفترية كاملة خسارة.')}
          </p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="fad-date">{sale ? t('تاريخ البيع') : t('تاريخ التكهين')}</Label>
              <input id="fad-date" type="date" className="input w-full" max={today()} value={date} onChange={(event) => setDate(event.target.value)} />
              {errors.disposal_date ? <p className="text-xs text-red-500">{errors.disposal_date}</p> : null}
            </div>
            {sale ? (
              <>
                <div className="space-y-1">
                  <Label htmlFor="fad-cash">{t('استُلم في')}</Label>
                  <select id="fad-cash" className="input w-full" value={cashId ?? ''} onChange={(event) => setCashId(event.target.value ? Number(event.target.value) : null)}>
                    <option value="">{t('— اختر —')}</option>
                    {(preview?.cash_accounts ?? []).map((account) => (
                      <option key={account.id} value={account.id}>{account.name} ({t(CASH_KIND_LABELS[account.kind] ?? account.kind)})</option>
                    ))}
                  </select>
                  {errors.cash_account_id ? <p className="text-xs text-red-500">{errors.cash_account_id}</p> : null}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="fad-price">{withVat ? t('سعر البيع قبل الضريبة') : t('سعر البيع')}</Label>
                  <NumberInput id="fad-price" value={price} onValueChange={setPrice} />
                  {errors.price ? <p className="text-xs text-red-500">{errors.price}</p> : null}
                </div>
                <div className="space-y-1">
                  <Label htmlFor="fad-buyer">{t('المشتري (اختياري)')}</Label>
                  <input id="fad-buyer" className="input w-full" value={buyer} onChange={(event) => setBuyer(event.target.value)} />
                </div>
                {preview?.vat_registered ? (
                  <label className="flex items-center gap-2 md:col-span-2">
                    <input type="checkbox" checked={taxable} onChange={(event) => setTaxable(event.target.checked)} />
                    {t('خاضع للضريبة')} <span className="text-slate-500">({Number(preview.tax_rate)}%)</span>
                  </label>
                ) : null}
              </>
            ) : null}
            <div className="space-y-1">
              <Label htmlFor="fad-reference">{t('رقم مرجعي (اختياري)')}</Label>
              <input id="fad-reference" className="input w-full" dir="ltr" value={reference} onChange={(event) => setReference(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fad-description">{t('البيان (اختياري)')}</Label>
              <input id="fad-description" className="input w-full" value={description} onChange={(event) => setDescription(event.target.value)} />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="fad-attachment">{t('مرفق (اختياري)')}</Label>
              <input id="fad-attachment" type="file" className="text-sm" onChange={(event) => setAttachment(event.target.files?.[0] ?? null)} />
            </div>
          </div>

          {isLoading || !preview ? (
            <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
          ) : (
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3" data-testid="disposal-summary">
              <p>{t('التكلفة')}: {money(preview.cost)}</p>
              <p>{t('مجمع الإهلاك')}: {money(preview.accumulated_depreciation)}</p>
              <p className="font-semibold">{t('القيمة الدفترية')}: {money(preview.book_value)}</p>
              {withVat && priceCents > 0 ? <p>{t('الضريبة')}: {money(fromCents(taxCents))} — {t('الإجمالي المستلم')}: {money(fromCents(priceCents + taxCents))}</p> : <p />}
              {!sale || priceCents > 0 ? (
                <p className={cn('col-span-2 font-semibold', gainCents >= 0 ? 'text-emerald-700' : 'text-red-600')} data-testid="disposal-gain-loss">
                  {gainCents >= 0 ? t('ربح البيع') : t('الخسارة')}: {money(fromCents(Math.abs(gainCents)))}
                </p>
              ) : null}
            </div>
          )}
          {blocked ? <p className="rounded-md bg-amber-50 p-2 text-amber-800" role="alert">{blocked}</p> : null}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>{t('رجوع')}</Button>
          <Button type="button" onClick={submit} disabled={!ready || dispose.isPending}>
            {dispose.isPending ? <Loader2 className="ms-1 h-4 w-4 animate-spin" /> : null}
            {sale ? t('تسجيل البيع') : t('تسجيل التكهين')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
