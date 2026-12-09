import axios from 'axios'

const ACCESS_KEY = 'adminAccessToken'
const REFRESH_KEY = 'adminRefreshToken'
const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:5001/api'

export const api = axios.create({ baseURL, timeout: 15000 })

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  save({ accessToken, refreshToken }) {
    localStorage.setItem(ACCESS_KEY, accessToken)
    localStorage.setItem(REFRESH_KEY, refreshToken)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

// Send the access token with every request once signed in.
api.interceptors.request.use((config) => {
  if (tokens.access) config.headers.Authorization = `Bearer ${tokens.access}`
  return config
})

// A refresh token works once, so only one refresh may run at a time,
// even across browser tabs.
function refreshSession(staleHeader) {
  return navigator.locks.request('admin-token-refresh', async () => {
    // Someone else may have refreshed while we waited.
    if (tokens.access && staleHeader !== `Bearer ${tokens.access}`) return
    try {
      const { data } = await axios.post(
        `${baseURL}/auth/refresh`,
        { refreshToken: tokens.refresh },
        { timeout: 15000 },
      )
      tokens.save(data)
    } catch (error) {
      if (error.response?.status === 401) tokens.clear()
      throw error
    }
  })
}

// When the access token expires, refresh it and repeat the request once.
api.interceptors.response.use(undefined, async (error) => {
  const { config, response } = error
  const isSignIn = /\/auth\/(login|register|logout)$/.test(config?.url ?? '')
  if (response?.status !== 401 || isSignIn || config.retried || !tokens.refresh) {
    throw error
  }
  await refreshSession(config.headers.Authorization)
  return api({ ...config, retried: true })
})

export async function logout() {
  const refreshToken = tokens.refresh
  tokens.clear()
  // Signing out locally must work even if the server is unreachable.
  await api.post('/auth/logout', { refreshToken }).catch(() => {})
}

export function errorMessage(error) {
  return error.response?.data?.error ?? 'Cannot reach the server'
}
