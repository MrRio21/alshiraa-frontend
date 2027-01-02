import { Award, IdCard, MapPin, ReceiptText } from 'lucide-react'
import type { Letterhead } from '@/features/management/api/letterheadService'

const NAVY = '#17375E'
const ICONS = { badge: Award, receipt: ReceiptText }

/** The company letterhead on papers the browser prints: the same as on the PDFs (pdf/letterhead.blade.php). */
export function PrintLetterhead({ letterhead }: { letterhead: Letterhead }) {
  if (letterhead.image) {
    return <img src={letterhead.image} alt="" style={{ display: 'block', width: '100%', maxHeight: '42mm', objectFit: 'contain', marginBottom: 16 }} />
  }

  return (
    <div dir="ltr" style={{ marginBottom: 16, printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 48mm 1fr', minHeight: '24mm' }}>
        <Side lines={letterhead.name_en} cities={letterhead.cities_en} sizes={['17pt', '13pt', '9pt']} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', borderInline: '1px solid #D3D8DF', padding: '0 2mm' }}>
          {letterhead.logo ? <img src={letterhead.logo} alt="" style={{ maxWidth: '100%', maxHeight: '23mm' }} /> : null}
        </div>
        <Side dir="rtl" lines={letterhead.name_ar} cities={letterhead.cities_ar} sizes={['18pt', '16pt', '10.5pt']} />
      </div>
      {letterhead.registrations.length > 0 ? (
        <div style={{ display: 'flex', gap: 2, background: '#EEF1F5', borderRadius: '1.5mm', padding: '1.2mm 2mm', marginTop: '1.5mm' }}>
          {letterhead.registrations.map(({ icon, label, number }) => {
            const Icon = ICONS[icon as keyof typeof ICONS] ?? IdCard
            return (
              <div key={label} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, whiteSpace: 'nowrap', background: '#fff', border: '1px solid #C5CCD6', borderRadius: '3.5mm', padding: '1.2mm 0', fontSize: '9pt', color: '#111827' }}>
                <Icon size={14} color={NAVY} />
                <b>{label}</b> {number}
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

function Side({ dir = 'ltr', lines: [first, second], cities, sizes }: { dir?: 'ltr' | 'rtl'; lines: [string, string]; cities: string; sizes: [string, string, string] }) {
  return (
    <div dir={dir} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'start', lineHeight: 1.25, color: NAVY, fontWeight: 700 }}>
      {first ? <div style={{ fontSize: sizes[0] }}>{first}</div> : null}
      {second ? <div style={{ fontSize: sizes[1] }}>{second}</div> : null}
      {cities ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: sizes[2], fontWeight: 400, color: '#1F2937' }}>
          <MapPin size={12} color="#F39A1E" style={{ flexShrink: 0 }} />
          {cities}
        </div>
      ) : null}
    </div>
  )
}
