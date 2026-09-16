import { describe, expect, it } from 'vitest'
import { createUserSchema, updateUserSchema } from './user.schema'

describe('user coverage validation', () => {
  const createBase = {
    name: 'مندوب جدة',
    email: 'rep@example.com',
    password: 'password1',
    password_confirmation: 'password1',
    department_id: 7,
    representative_coverage_area_ids: [] as number[],
    requires_representative_coverage: false,
  }

  it('requires coverage only when the department is Representative', () => {
    expect(createUserSchema.safeParse(createBase).success).toBe(true)
    expect(
      createUserSchema.safeParse({
        ...createBase,
        requires_representative_coverage: true,
      }).success
    ).toBe(false)
    expect(
      createUserSchema.safeParse({
        ...createBase,
        requires_representative_coverage: true,
        representative_coverage_area_ids: [1, 3],
      }).success
    ).toBe(true)
  })

  it('allows multiple coverage areas', () => {
    const parsed = createUserSchema.safeParse({
      ...createBase,
      requires_representative_coverage: true,
      representative_coverage_area_ids: [1, 2, 3],
    })
    expect(parsed.success).toBe(true)
  })

  it('allows creating an employee without a department', () => {
    expect(createUserSchema.safeParse({ ...createBase, department_id: null }).success).toBe(true)
  })

  it('allows clearing the department on edit', () => {
    const parsed = updateUserSchema.safeParse({
      name: 'مدير النظام',
      email: 'manager@example.com',
      password: '',
      password_confirmation: '',
      status: 1,
      department_id: null,
      representative_coverage_area_ids: [],
      requires_representative_coverage: false,
    })
    expect(parsed.success).toBe(true)
  })

  it('does not require coverage on edit when the department is not Representative', () => {
    const parsed = updateUserSchema.safeParse({
      name: 'موظف إدخال',
      email: 'entry@example.com',
      password: '',
      password_confirmation: '',
      status: 1,
      department_id: 2,
      representative_coverage_area_ids: [],
      requires_representative_coverage: false,
    })
    expect(parsed.success).toBe(true)
  })
})
