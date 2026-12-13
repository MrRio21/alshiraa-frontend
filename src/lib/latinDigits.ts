const ARABIC_DIGITS = /[٠-٩۰-۹]/g

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits become 0-9; nothing else changes. */
export function toLatinDigits(text: string): string {
  return text.replace(ARABIC_DIGITS, (digit) => {
    const code = digit.charCodeAt(0)
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660))
  })
}

const valueSetters = new Map<object, (value: string) => void>()

function nativeSetter(element: HTMLInputElement | HTMLTextAreaElement): ((value: string) => void) | undefined {
  const proto = Object.getPrototypeOf(element) as object
  if (!valueSetters.has(proto)) {
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
    if (setter) valueSetters.set(proto, setter)
  }
  return valueSetters.get(proto)
}

const SKIPPED_TYPES = new Set(['password', 'file', 'checkbox', 'radio', 'range', 'color'])

/**
 * Every text box in the app turns Arabic digits into Latin ones as they are
 * typed or pasted, so ٠١٢٣ never reaches a form, a search or the server.
 * Runs before React sees the input event, through the native value setter so
 * React's own value tracking stays right. Returns the uninstall function.
 */
export function installLatinDigitInput(target: Window = window): () => void {
  const onInput = (event: Event) => {
    const element = event.target
    const isInput = element instanceof HTMLInputElement && !SKIPPED_TYPES.has(element.type)
    if (!isInput && !(element instanceof HTMLTextAreaElement)) return
    const field = element as HTMLInputElement | HTMLTextAreaElement
    if (!/[٠-٩۰-۹]/.test(field.value)) return

    let caret: number | null
    try {
      caret = field.selectionStart
    } catch {
      caret = null
    }
    nativeSetter(field)?.call(field, toLatinDigits(field.value))
    if (caret !== null) {
      try {
        field.setSelectionRange(caret, caret)
      } catch {
        // Inputs like number/email do not support a selection.
      }
    }
  }

  target.addEventListener('input', onInput, true)
  return () => target.removeEventListener('input', onInput, true)
}
