export const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

function toNullableNumber(value: unknown): number | null {
  if (value === '' || value === null || value === undefined) return null
  const num = Number(value)
  return Number.isNaN(num) ? null : num
}

export const optionalNumber = {
  setValueAs: (value: unknown) => {
    const num = toNullableNumber(value)
    return num === null ? undefined : num
  },
}

export const nullableNumber = {
  setValueAs: toNullableNumber,
}
