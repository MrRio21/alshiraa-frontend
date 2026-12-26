import { formatDate } from '@/lib/formatDate'
import { useEffect, useRef, useState } from 'react'
import { Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n/t'

const HIJRI_MONTHS = [
  'محرم',
  'صفر',
  'ربيع الأول',
  'ربيع الثاني',
  'جمادى الأولى',
  'جمادى الآخرة',
  'رجب',
  'شعبان',
  'رمضان',
  'شوال',
  'ذو القعدة',
  'ذو الحجة',
]

interface HijriDatePickerProps {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
}

function parseValue(v?: string) {
  if (!v) return { year: 1446, month: 1, day: 1 }
  const [y, m, d] = v.split('-').map(Number)
  return { year: y || 1446, month: m || 1, day: d || 1 }
}

export function HijriDatePicker({
  value,
  onChange,
  placeholder = t('اختر التاريخ الهجري'),
}: HijriDatePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState(() => parseValue(value))
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setDraft(parseValue(value))
  }, [value])

  const openPicker = () => {
    setDraft(parseValue(value))
    setIsOpen(true)
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  const handleSelect = (y: number, m: number, d: number) => {
    const formatted = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    onChange(formatted)
    setDraft({ year: y, month: m, day: d })
    setIsOpen(false)
  }

  const { year, month, day } = draft

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => (isOpen ? setIsOpen(false) : openPicker())}
        className={cn(
          'input w-full flex items-center justify-between text-right',
          !value && 'text-slate-400'
        )}
      >
        <span>{value ? formatDate(value) : placeholder}</span>
        <Calendar className="h-4 w-4 text-slate-400 flex-shrink-0" />
      </button>

      {isOpen && (
        <div
          className="absolute z-50 mt-1 w-full min-w-[280px] rounded-lg border border-slate-200 bg-white p-4 shadow-lg"
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              className="rounded p-1 hover:bg-slate-100"
              onClick={() => setDraft((d) => ({ ...d, year: d.year + 1 }))}
            >
              ←
            </button>
            <span className="font-bold">{year}  {t('هـ')}</span>
            <button
              type="button"
              className="rounded p-1 hover:bg-slate-100"
              onClick={() => setDraft((d) => ({ ...d, year: d.year - 1 }))}
            >
              →
            </button>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-2">
            {HIJRI_MONTHS.map((m, i) => (
              <button
                key={m}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, month: i + 1 }))}
                className={cn(
                  'rounded px-2 py-1 text-xs',
                  month === i + 1 ? 'bg-navy-700 text-white' : 'hover:bg-slate-100'
                )}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleSelect(year, month, d)}
                className={cn(
                  'rounded p-1 text-sm',
                  day === d && month === draft.month && year === draft.year
                    ? 'bg-navy-700 text-white'
                    : 'hover:bg-slate-100'
                )}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => handleSelect(year, month, day)}
            >
              
              {t('تأكيد')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
