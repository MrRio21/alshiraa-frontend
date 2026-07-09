export interface Yard {
  id: number
  name_ar: string
  name_en: string | null
  location: string | null
  capacity: number
  created_at: string
  updated_at: string
}

export type CreateYardInput = Omit<Yard, 'id' | 'created_at' | 'updated_at'>
export type UpdateYardInput = Partial<CreateYardInput>
