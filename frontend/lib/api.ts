import axios from 'axios'

const getBaseURL = () => {
  if (typeof window === 'undefined') {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'
  }

  const apiHost = window.location.hostname === '127.0.0.1' ? '127.0.0.1' : 'localhost'

  return `http://${apiHost}:4000/api`
}

export const api = axios.create({
  baseURL: getBaseURL(),
  withCredentials: true,
  timeout: 10000
})

api.interceptors.request.use((config) => {
  if (typeof window === 'undefined') {
    return config
  }

  const token = window.sessionStorage.getItem('authToken')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})
