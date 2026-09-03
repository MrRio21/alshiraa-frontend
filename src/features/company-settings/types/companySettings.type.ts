export interface CompanySettings {
  company_name: string
  logo_url: string | null
  has_logo: boolean
}

export interface UpdateCompanySettingsInput {
  company_name?: string
  logo?: File
  remove_logo?: boolean
}
