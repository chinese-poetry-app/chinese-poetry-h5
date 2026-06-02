import axios from 'axios'
import type { AuthResponse } from '@/types'

const request = axios.create({
  baseURL: 'https://poetry.xiuyuan.xin',
  timeout: 15000,
})

// 请求拦截器：注入 token
request.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 响应拦截器：token 过期自动刷新
let isRefreshing = false
let pendingRequests: ((token: string) => void)[] = []

request.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      const refreshToken = localStorage.getItem('refresh_token')
      if (!refreshToken) {
        clearAuth()
        return Promise.reject(error)
      }

      if (isRefreshing) {
        return new Promise((resolve) => {
          pendingRequests.push((token: string) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            resolve(request(originalRequest))
          })
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        const { data } = await axios.post<AuthResponse>(
          'https://poetry.xiuyuan.xin/api/v1/auth/refresh',
          { refresh_token: refreshToken },
        )
        localStorage.setItem('token', data.token)
        localStorage.setItem('refresh_token', data.refresh_token)
        originalRequest.headers.Authorization = `Bearer ${data.token}`
        pendingRequests.forEach(cb => cb(data.token))
        pendingRequests = []
        return request(originalRequest)
      } catch {
        clearAuth()
        return Promise.reject(error)
      } finally {
        isRefreshing = false
      }
    }

    const message = error.response?.data?.error ?? '网络请求失败'
    return Promise.reject(new Error(message))
  },
)

function clearAuth() {
  localStorage.removeItem('token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('user')
  window.location.href = '/login'
}

export default request
