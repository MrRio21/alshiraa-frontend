export interface FinanceSetting {
  key: string
  value: string | number | null
}

export interface UpdateFinanceSettingPayload {
  value: string | number
}
