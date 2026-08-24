import { axiosInstance } from '@/lib/axios'
import { API_ROUTES } from '@/lib/apiConfig'
import type { AuthUser } from '../types/auth.type'
import { normalizeAuthUser } from '../utils/normalizeAuthUser'

export interface UpdateProfileInput {
  name?: string
  email?: string
  profile_image?: File
  remove_profile_image?: boolean
}

function toProfileFormData(data: UpdateProfileInput): FormData {
  const form = new FormData()
  form.append('_method', 'PUT')
  if (data.name !== undefined) form.append('name', data.name)
  if (data.email !== undefined) form.append('email', data.email)
  if (data.profile_image instanceof File) form.append('profile_image', data.profile_image)
  if (data.remove_profile_image) form.append('remove_profile_image', '1')
  return form
}

function toProfileJson(data: UpdateProfileInput): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  if (data.name !== undefined) body.name = data.name
  if (data.email !== undefined) body.email = data.email
  if (data.remove_profile_image) body.remove_profile_image = true
  return body
}

/**
 * PUT /auth/profile — updates the authenticated user's name/email.
 * Image upload/replace uses POST + `_method=PUT` multipart (PHP does not populate files on native PUT).
 */
export const updateProfile = async (data: UpdateProfileInput): Promise<AuthUser> => {
  if (data.profile_image instanceof File) {
    const response = await axiosInstance.post(API_ROUTES.auth.profile, toProfileFormData(data))
    return normalizeAuthUser(response.data)
  }
  const response = await axiosInstance.put(API_ROUTES.auth.profile, toProfileJson(data))
  return normalizeAuthUser(response.data)
}
