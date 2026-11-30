import axios from 'axios'

export class SessionExpiredError extends Error {
  constructor() {
    super('SESSION_EXPIRED')
    this.name = 'SessionExpiredError'
  }
}

type ApiErrorData = {
  message?: string
  error?: string
  errors?: Record<string, string | string[]>
}

export function extractApiMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof SessionExpiredError) return ''
  if (axios.isAxiosError<ApiErrorData>(err)) {
    const data = err.response?.data
    return data?.message ?? data?.error ?? fallback
  }
  return fallback
}

export function extractApiErrors(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): { fieldErrors: Record<string, string> | null; message: string } {
  if (err instanceof SessionExpiredError) return { fieldErrors: null, message: '' }
  if (axios.isAxiosError<ApiErrorData>(err)) {
    const data = err.response?.data
    if (data?.errors) {
      const fieldErrors: Record<string, string> = {}
      for (const [key, msgs] of Object.entries(data.errors)) {
        fieldErrors[key] = Array.isArray(msgs) ? msgs[0] : String(msgs)
      }
      return { fieldErrors, message: '' }
    }
    return { fieldErrors: null, message: data?.message ?? data?.error ?? fallback }
  }
  return { fieldErrors: null, message: fallback }
}
