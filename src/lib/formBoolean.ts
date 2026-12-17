/**
 * setValueAs for a native true/false <select>. react-hook-form also passes
 * the default value through setValueAs, and that is a boolean, not the
 * option's string: `v === 'true'` turned a default `true` into `false`, so
 * new and untouched records were saved inactive.
 */
export function selectBoolean(value: unknown): boolean {
  return value === true || value === 'true'
}
