import { axiosInstance } from '@/lib/axios'

/** The company letterhead («بيانات الشركة»); images are data URIs. */
export interface Letterhead {
  /** A ready letterhead image: replaces the drawn one. */
  image: string | null
  logo: string | null
  /** Each name over two lines; the second may be empty. */
  name_ar: [string, string]
  name_en: [string, string]
  cities_ar: string
  cities_en: string
  registrations: { icon: string; label: string; number: string }[]
}

/** Read at each print, so a change in the settings shows at once. Its images are ready to paint. */
export async function loadLetterhead(): Promise<Letterhead> {
  const { data } = await axiosInstance.get<Letterhead>('/management/letterhead')
  const source = data.image ?? data.logo
  if (source) {
    const image = new Image()
    image.src = source
    // A picture that does not decode must not stop the paper.
    await image.decode?.().catch(() => undefined)
  }
  return data
}
