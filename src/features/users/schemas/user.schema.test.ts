import { describe, expect, it } from 'vitest'
import { createUserSchema, updateUserSchema } from './user.schema'

describe('user form validation', () => {
  const createBase = {
    name: 'موظف نقل',
    email: 'transport@example.com',
    password: 'password1',
    password_confirmation: 'password1',
    department_id: 7,
    role: 'super-admin' as const,
  }

  it('rejects an account type other than super-admin / developer', () => {
    expect(createUserSchema.safeParse({ ...createBase, role: 'admin' }).success).toBe(false)
  })

  it('accepts a valid employee', () => {
    expect(createUserSchema.safeParse(createBase).success).toBe(true)
  })

  it('rejects mismatched passwords', () => {
    expect(
      createUserSchema.safeParse({ ...createBase, password_confirmation: 'other-pass' }).success
    ).toBe(false)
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
    })
    expect(parsed.success).toBe(true)
  })
})
