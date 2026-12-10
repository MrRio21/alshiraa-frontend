/** Backend management.settings groups: one sidebar page each. */
export type SettingGroup = 'accounting'

export type SettingType = 'decimal' | 'integer' | 'boolean' | 'string'

export interface AppSetting {
  key: string
  type: SettingType
  value: number | boolean | string | null
}

/** key => new value, inside one group. */
export type SettingValues = Record<string, AppSetting['value']>
