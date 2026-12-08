import type { ApiEnvelope } from '~/types/api'

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: Record<string, unknown> | FormData | null
  query?: Record<string, unknown>
}

function statusOf(err: unknown): number {
  const error = err as { statusCode?: number; status?: number; response?: { status?: number } } | null
  return error?.response?.status ?? error?.statusCode ?? error?.status ?? 0
}

export function extractApiError(err: unknown, fallback = 'خطایی رخ داد. دوباره تلاش کنید.'): string {
  const error = err as {
    data?: {
      message?: string
      statusMessage?: string
      errors?: Record<string, string[] | string> | null
      data?: { message?: string; errors?: Record<string, string[] | string> | null }
    }
    statusMessage?: string
    message?: string
  } | null

  const body = error?.data
  const nested = body?.data
  const errors = body?.errors ?? nested?.errors

  if (errors && typeof errors === 'object') {
    const first = Object.values(errors)
      .flat()
      .find((item) => typeof item === 'string' && item.trim())
    if (typeof first === 'string') return first
  }

  const candidates = [body?.message, body?.statusMessage, nested?.message, error?.statusMessage, error?.message]

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate
  }

  return fallback
}

/**
 * لایهٔ ارتباط با API از مسیر امن /api/v1 — توکن در سرور به درخواست اضافه می‌شود.
 */
export function useApi() {
  const requestFetch = useRequestFetch()

  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, query } = options

    try {
      const response = await requestFetch<ApiEnvelope<T>>(`/api/v1${path}`, {
        method,
        body,
        query,
      } as Parameters<typeof requestFetch>[1])

      if (response && response.success === false) {
        throw { data: response }
      }

      return (response?.data ?? null) as T
    } catch (err) {
      if (statusOf(err) === 401) {
        const auth = useAuth()
        auth.user.value = null

        if (import.meta.client) {
          await navigateTo('/login')
        }
      }

      throw err
    }
  }

  return { request }
}
