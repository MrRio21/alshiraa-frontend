/** Read active flag from V5 Resource (`is_active`). */
export function isEntityActive(entity: { is_active?: boolean | null }): boolean {
  return entity.is_active ?? true
}
