/** Backend management.settings groups: one sidebar page each. */
export type SettingGroup = 'accounting' | 'company'

export type SettingType = 'decimal' | 'integer' | 'boolean' | 'string' | 'file'

export interface AppSetting {
  key: string
  type: SettingType
  value: number | boolean | string | null
}

/** key => new value, inside one group. */
export type SettingValues = Record<string, AppSetting['value']>
