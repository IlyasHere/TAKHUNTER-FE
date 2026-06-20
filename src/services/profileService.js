import { buildApiUrl } from '../lib/api'

const getStoredToken = () => {
  const rawToken = localStorage.getItem('token') || localStorage.getItem('accessToken') || ''
  const token = rawToken.trim().replace(/^"|"$/g, '')

  return token.startsWith('Bearer ') ? token.substring(7).trim() : token
}

const parseResponse = async (response, fallbackMessage) => {
  const rawBody = await response.text().catch(() => '')
  let data

  try {
    data = rawBody ? JSON.parse(rawBody) : null
  } catch {
    data = null
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.error || fallbackMessage)
  }

  return data
}

const getAuthHeader = () => {
  const token = getStoredToken()

  if (!token) {
    throw new Error('Token tidak ditemukan. Silakan login ulang.')
  }

  return { Authorization: `Bearer ${token}` }
}

export const updateProfile = async ({ name, email, phone, organization, city, address, profilePhoto }) => {
  const authHeader = getAuthHeader()
  const formData = new FormData()
  formData.append('name', name)
  formData.append('email', email)
  formData.append('phone', phone || '')
  formData.append('nomorWhatsApp', phone || '')
  formData.append('organization', organization || '')
  formData.append('namaOrganisasi', organization || '')
  formData.append('city', city || '')
  formData.append('address', address || '')

  if (profilePhoto) {
    formData.append('profilePhoto', profilePhoto)
  }

  const response = await fetch(buildApiUrl('/api/auth/profile'), {
    method: 'PUT',
    headers: authHeader,
    body: formData,
  })

  return parseResponse(response, 'Gagal memperbarui profil.')
}

export const changePassword = async ({ currentPassword, newPassword, confirmPassword }) => {
  const response = await fetch(buildApiUrl('/api/auth/password'), {
    method: 'PATCH',
    headers: {
      ...getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
  })

  return parseResponse(response, 'Gagal mengganti password.')
}

export const changeEmail = async ({ password, oldEmail, newEmail }) => {
  const response = await fetch(buildApiUrl('/api/auth/email'), {
    method: 'PATCH',
    headers: {
      ...getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password, oldEmail, newEmail }),
  })

  return parseResponse(response, 'Gagal mengganti email.')
}

export const deleteAccount = async ({ password, reason, description }) => {
  const response = await fetch(buildApiUrl('/api/auth/profile'), {
    method: 'DELETE',
    headers: {
      ...getAuthHeader(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password, reason, description }),
  })

  return parseResponse(response, 'Gagal menghapus akun.')
}
