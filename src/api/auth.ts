import request from './request'
import type { AuthResponse } from '@/types'

export const authApi = {
  async login(username: string, password: string): Promise<AuthResponse> {
    const { data } = await request.post<AuthResponse>('/api/v1/auth/login', { username, password })
    return data
  },

  async register(username: string, password: string): Promise<AuthResponse> {
    const { data } = await request.post<AuthResponse>('/api/v1/auth/register', { username, password })
    return data
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem('refresh_token')
    await request.post('/api/v1/auth/logout', { refresh_token: refreshToken })
  },

  async changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await request.put('/api/v1/auth/password', {
      old_password: oldPassword,
      new_password: newPassword,
    })
  },
}
