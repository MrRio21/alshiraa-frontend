/**
 * Number typing that works on an Arabic keyboard: Arabic-Indic (٠-٩) and
 * Persian (۰-۹) digits become 0-9, the Arabic decimal mark (٫) and commas
 * become a dot, and anything else is dropped. Keeps at most one dot.
 */
export function normalizeNumberText(raw: string, options?: { allowNegative?: boolean; allowDecimal?: boolean }): string {
  const allowDecimal = options?.allowDecimal ?? true
  let text = raw
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٫،,]/g, '.')

  const negative = Boolean(options?.allowNegative) && /^\s*[-−]/.test(text)
  text = text.replace(allowDecimal ? /[^0-9.]/g : /[^0-9]/g, '')

  const dot = text.indexOf('.')
  if (dot !== -1) {
    text = text.slice(0, dot + 1) + text.slice(dot + 1).replace(/\./g, '')
  }

  return negative ? `-${text}` : text
}
