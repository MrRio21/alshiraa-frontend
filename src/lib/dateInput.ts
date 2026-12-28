export type DateInputKind = 'date' | 'datetime-local'

export function isDateInputType(type: string | undefined): type is DateInputKind {
  return type === 'date' || type === 'datetime-local'
}

const SEPARATORS = ['/', '/', ' ', ':']
const GROUP_LENGTHS = [2, 2, 4, 2, 2]

/** 2026-12-25 → 25/12/2026, and 2026-12-25T14:30 → 25/12/2026 14:30. */
export function isoToDateText(iso: string, kind: DateInputKind): string {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/)
  if (!match) return ''
  const date = `${match[3]}/${match[2]}/${match[1]}`
  return kind === 'date' ? date : `${date} ${match[4] ?? '00'}:${match[5] ?? '00'}`
}

/** The typed text as the value a native date field holds; '' while incomplete or not a real date. */
export function dateTextToIso(text: string, kind: DateInputKind): string {
  const match = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: +(\d{1,2}):(\d{2}))?$/)
  if (!match) return ''
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])]
  if (year < 1000 || month < 1 || month > 12) return ''
  if (day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return ''
  const iso = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`
  if (kind === 'date') return match[4] === undefined ? iso : ''
  if (match[4] === undefined || Number(match[4]) > 23 || Number(match[5]) > 59) return ''
  return `${iso}T${match[4].padStart(2, '0')}:${match[5]}`
}

/** Puts the separators in while typing (25122026 → 25/12/2026); a pasted ISO date is turned around. */
export function maskDateText(raw: string, kind: DateInputKind): string {
  const fromIso = isoToDateText(raw.trim(), kind)
  if (fromIso) return fromIso

  const lengths = kind === 'date' ? GROUP_LENGTHS.slice(0, 3) : GROUP_LENGTHS
  const groups = ['']
  for (const char of raw) {
    const index = groups.length - 1
    const isLast = index === lengths.length - 1
    if (/\d/.test(char)) {
      if (groups[index].length < lengths[index]) groups[index] += char
      else if (!isLast) groups.push(char)
    } else if (groups[index] && !isLast) {
      if (lengths[index] === 2) groups[index] = groups[index].padStart(2, '0')
      groups.push('')
    }
  }
  const last = groups.length - 1
  if (last < lengths.length - 1 && groups[last].length === lengths[last]) groups.push('')
  return groups.map((group, index) => (index ? SEPARATORS[index - 1] : '') + group).join('')
}
