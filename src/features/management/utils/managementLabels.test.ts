import { describe, expect, it } from 'vitest'
import { MANAGEMENT_EXCEPTION_CODES } from '../types/management.type'
import {
  EXCEPTION_CODE_LABELS,
  SEVERITY_LABELS,
  STAGE_LABELS,
  getExceptionTitle,
  getSeverityLabel,
  getStageLabel,
} from './managementLabels'

describe('management labels', () => {
  it('maps every backend exception code to Arabic', () => {
    for (const code of MANAGEMENT_EXCEPTION_CODES) {
      expect(EXCEPTION_CODE_LABELS[code]).toBeTruthy()
      expect(EXCEPTION_CODE_LABELS[code]).not.toBe(code)
      expect(EXCEPTION_CODE_LABELS[code]).not.toMatch(/_/)
    }
  })

  it('uses the specified assignment and transport wording', () => {
    expect(getExceptionTitle('TRANSPORT_QUEUE_AGING_ATTENTION')).toBe(
      'الشحنة في انتظار بدء إجراءات النقل منذ فترة'
    )
    expect(getExceptionTitle('TRANSPORT_DELIVERED_AWAITING_POD')).toBe(
      'تم التسليم ولا يزال إثبات التسليم مطلوبًا'
    )
  })

  it('maps severity including future critical', () => {
    expect(getSeverityLabel('critical')).toBe('حرج')
    expect(getSeverityLabel('high')).toBe('مرتفع')
    expect(getSeverityLabel('medium')).toBe('متوسط')
    expect(getSeverityLabel('low')).toBe('منخفض')
    expect(Object.keys(SEVERITY_LABELS)).toEqual(['critical', 'high', 'medium', 'low'])
  })

  it('maps stages to Arabic business labels', () => {
    expect(getStageLabel('operation')).toBe('التشغيل')
    expect(getStageLabel('entry')).toBe('الإدخال')
    expect(getStageLabel('follow_up')).toBe('المتابعة')
    expect(getStageLabel('transport')).toBe('النقل')
    expect(getStageLabel('yard')).toBe('الساحة')
    expect(getStageLabel('closure')).toBe('جاهزة للحسابات')
    expect(STAGE_LABELS.closed).toBe('مغلقة')
    expect(STAGE_LABELS.settled).toBe('مسوّاة')
  })
})
