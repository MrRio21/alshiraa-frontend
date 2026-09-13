import { getDateLocale } from '@/i18n/locale'
export const TRANSACTION_TYPE_COLORS: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'استيراد' },
  1: { bg: 'bg-green-100', text: 'text-green-800', label: 'تصدير' },
  2: { bg: 'bg-orange-100', text: 'text-orange-800', label: 'عبور' },
}

export const CARGO_TYPE_COLORS: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'عام' },
  1: { bg: 'bg-cyan-100', text: 'text-cyan-700', label: 'مبرد' },
  2: { bg: 'bg-red-100', text: 'text-red-700', label: 'خطير' },
  3: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'FCL' },
  4: { bg: 'bg-indigo-100', text: 'text-indigo-700', label: 'LCL' },
}

export const PAYMENT_STATUS_COLORS: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-red-100', text: 'text-red-700', label: 'غير مدفوع' },
  1: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'جزئي' },
  2: { bg: 'bg-green-100', text: 'text-green-700', label: 'مدفوع' },
}

export function formatShipmentDate(date: string | null | undefined) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString(getDateLocale())
}

export function formatShipmentDateTime(date: string | null | undefined) {
  if (!date) return '—'
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleString(getDateLocale())
}

export function formatShipmentTime(date: string | null | undefined) {
  if (!date) return '—'
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return '—'
  return parsed.toLocaleTimeString(getDateLocale(), { hour: '2-digit', minute: '2-digit' })
}

export const SHIPMENT_TYPE_COLORS: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'ميناء بحري' },
  1: { bg: 'bg-green-100', text: 'text-green-800', label: 'حدود برية' },
  2: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'مطار' },
}

export const SHIPMENT_WORKFLOW_STATUS_COLORS: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'مسودة' },
  1: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'مؤكد' },
  2: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'في النقل' },
  3: { bg: 'bg-green-100', text: 'text-green-800', label: 'وصل' },
  4: { bg: 'bg-slate-100', text: 'text-slate-800', label: 'مغلق' },
  5: { bg: 'bg-red-100', text: 'text-red-800', label: 'ملغى' },
}

export const PAYMENT_RESPONSIBILITY_COLORS: Record<
  number,
  { bg: string; text: string; label: string }
> = {
  0: { bg: 'bg-violet-100', text: 'text-violet-800', label: 'الوكالة' },
  1: { bg: 'bg-sky-100', text: 'text-sky-800', label: 'العميل' },
}
