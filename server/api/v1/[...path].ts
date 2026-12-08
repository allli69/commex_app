import type { H3Event } from 'h3'
import { createError, getHeader, getQuery, getRouterParam, readMultipartFormData, readBody } from 'h3'

/**
 * پروکسی امنِ تمام endpointهای API v1.
 *
 * توکن در کوکی httpOnly نگه داشته می‌شود و هرگز در دسترس مرورگر قرار نمی‌گیرد.
 * بدنه‌های JSON و multipart (برای بارگذاری فایل) پشتیبانی می‌شوند.
 */
export default defineEventHandler(async (event: H3Event): Promise<unknown> => {
  const rawPath = getRouterParam(event, 'path') || ''
  const path = Array.isArray(rawPath) ? rawPath.join('/') : rawPath
  const method = event.method.toUpperCase() as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  const token = tokenFromEvent(event)
  const query = getQuery(event)
  const contentType = getHeader(event, 'content-type') || ''

  let body: BodyInit | Record<string, unknown> | undefined

  if (contentType.includes('multipart/form-data')) {
    const parts = await readMultipartFormData(event)

    if (parts?.length) {
      const form = new FormData()

      for (const part of parts) {
        if (!part.name) continue
        if (part.filename) {
          const blob = new Blob([new Uint8Array(part.data)], { type: part.type || 'application/octet-stream' })
          form.append(part.name, blob, part.filename)
        } else {
          form.append(part.name, part.data.toString('utf8'))
        }
      }

      body = form
    }
  } else if (!['GET', 'HEAD', 'DELETE'].includes(method)) {
    const parsed = await readBody<Record<string, unknown>>(event).catch(() => undefined)
    if (parsed !== undefined) body = parsed
  }

  try {
    const response = await $fetch.raw<unknown>(`${apiBaseUrl()}/api/v1/${path}`, {
      method,
      body,
      query,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ignoreResponseError: true,
    })

    setResponseStatus(event, response.status)

    if (response.status === 204) return null

    const payload: unknown = response._data
    if (payload !== undefined) return payload

    return null
  } catch (err: unknown) {
    const error = err as {
      statusCode?: number
      response?: { status?: number }
      data?: Record<string, unknown> | string
      message?: string
    }
    const status = error?.response?.status ?? error?.statusCode ?? 502
    const message =
      extractErrorMessage(error?.data, status === 401 ? 'نشست شما منقضی شده است.' : 'خطا در ارتباط با سرور')

    throw createError({
      statusCode: status,
      statusMessage: message,
      data: {
        message,
        ...(error?.data && typeof error.data === 'object' ? error.data : {}),
      },
    })
  }
})
