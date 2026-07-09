export interface ClientBranch {
  id: number
  client_id: number
  name: string
  name_ar: string
  name_en: string | null
  created_at: string
  updated_at: string
}

export type CreateClientBranchInput = Omit<ClientBranch, 'id' | 'created_at' | 'updated_at'>
export type UpdateClientBranchInput = Partial<CreateClientBranchInput>
