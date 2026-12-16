import { afterEach, describe, expect, it } from 'vitest'
import i18n from '@/i18n/config'
import { accountSchema } from '../../schemas/account.schema'
import { VOUCHER_TYPE_META } from './voucherTypes'

describe('labels follow the current language', () => {
  afterEach(async () => {
    await i18n.changeLanguage('ar')
  })

  it('reads voucher type labels in the language active when they are shown', async () => {
    await i18n.changeLanguage('ar')
    expect(VOUCHER_TYPE_META.carrier_payment.label).toBe('سداد ناقل')
    await i18n.changeLanguage('en')
    expect(VOUCHER_TYPE_META.carrier_payment.label).toBe('Carrier payment')
  })

  it('translates validation messages at validation time', async () => {
    await i18n.changeLanguage('en')
    const result = accountSchema.safeParse({ name_ar: '', is_active: true, is_public: false })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('Account name is required')
  })
})
