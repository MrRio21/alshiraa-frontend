export const selectClassName = 'w-full border rounded-md px-3 py-2 text-sm bg-background'

export const optionalNumber = {
  setValueAs: (value: string) =>
    value === '' || Number.isNaN(Number(value)) ? undefined : Number(value),
}

export const nullableNumber = {
  setValueAs: (value: string) =>
    value === '' || Number.isNaN(Number(value)) ? null : Number(value),
}
