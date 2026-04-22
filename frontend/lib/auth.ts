import { AxiosError } from 'axios'

const authTokenKey = 'authToken'

export const setTabAuthToken = (token: string) => {
  if (typeof window !== 'undefined') {
    window.sessionStorage.setItem(authTokenKey, token)
  }
}

export const clearTabAuthToken = () => {
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(authTokenKey)
  }
}

export const isUnauthorizedError = (error: unknown) =>
  error instanceof AxiosError && error.response?.status === 401

export const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { message?: string; error?: string } | undefined
    return data?.message || data?.error || error.message || fallback
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallback
}
