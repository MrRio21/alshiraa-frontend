/**
 * Multipart body for a Laravel form that carries files: nested objects and
 * arrays as `key[sub]`, booleans as 1/0, null as '' (the API reads it as null).
 * `method: 'PUT'` adds `_method`: PHP reads files only from POST bodies.
 */
export function toFormData(data: object, method?: 'PUT'): FormData {
  const form = new FormData()
  const append = (key: string, value: unknown) => {
    if (value === undefined) return
    if (value instanceof File) form.append(key, value)
    // An empty list still has to arrive (as null), or "remove every row" would be lost.
    else if (Array.isArray(value) && value.length === 0) form.append(key, '')
    else if (Array.isArray(value)) value.forEach((item, i) => append(`${key}[${i}]`, item))
    else if (value !== null && typeof value === 'object') {
      Object.entries(value).forEach(([sub, item]) => append(`${key}[${sub}]`, item))
    } else if (typeof value === 'boolean') form.append(key, value ? '1' : '0')
    else form.append(key, value === null ? '' : String(value))
  }
  Object.entries(data).forEach(([key, value]) => append(key, value))
  if (method) form.append('_method', method)
  return form
}

/** True when a File sits anywhere in the data (nested objects and arrays included). */
export function hasFiles(data: unknown): boolean {
  if (data instanceof File) return true
  if (Array.isArray(data)) return data.some(hasFiles)
  if (data !== null && typeof data === 'object') return Object.values(data).some(hasFiles)
  return false
}
