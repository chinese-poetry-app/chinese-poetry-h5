import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, AuthResponse } from '@/types'
import { authApi } from '@/api/auth'

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(loadUser())
  const token = ref<string | null>(localStorage.getItem('token'))
  const refreshToken = ref<string | null>(localStorage.getItem('refresh_token'))

  const isLoggedIn = computed(() => !!token.value)
  const username = computed(() => user.value?.username ?? '')

  function setAuth(data: AuthResponse) {
    token.value = data.token
    refreshToken.value = data.refresh_token
    user.value = data.user
    localStorage.setItem('token', data.token)
    localStorage.setItem('refresh_token', data.refresh_token)
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  async function login(username: string, password: string) {
    const data = await authApi.login(username, password)
    setAuth(data)
  }

  async function register(username: string, password: string) {
    const data = await authApi.register(username, password)
    setAuth(data)
  }

  function logout() {
    token.value = null
    refreshToken.value = null
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
  }

  return { user, token, refreshToken, isLoggedIn, username, login, register, logout, setAuth }
})
