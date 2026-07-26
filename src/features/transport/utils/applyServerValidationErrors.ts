import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

/** Maps Laravel 422 field errors onto react-hook-form fields. */
export function applyServerValidationErrors<T extends FieldValues>(
  validationErrors: Record<string, string[]>,
  setError: UseFormSetError<T>
): boolean {
  let mapped = false
  for (const [field, messages] of Object.entries(validationErrors)) {
    const message = messages[0]
    if (!message) continue
    setError(field as Path<T>, { type: 'server', message })
    mapped = true
  }
  return mapped
}
