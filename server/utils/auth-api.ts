import type { H3Event } from 'h3'
import { createError, deleteCookie, getCookie, getRequestURL, setCookie } from 'h3'

export interface ApiEnvelope<T = unknown> {
  success?: boolean
  message?: string
  data?: T
  errors?: Record<string, string[] | string> | null
}

export interface ApiUser {
  id?: number | string
  first_name?: string | null
  last_name?: string | null
  company_name?: string | null
  name?: string | null
  mobile?: string | null
  phone?: string | null
  avatar?: string | null
  profile_completed?: boolean
  display_mode?: string
  is_active?: boolean
  roles?: Array<{ name?: string; title?: string } | string>
}

export interface AuthUser {
  id: number | string | null
  name: string
  firstName: string
  lastName: string
  companyName: string
  phone: string
  roles: string[]
  roleKeys: string[]
  avatar: string | null
  profileCompleted: boolean
  displayMode: string
  isActive: boolean
}

const TOKEN_COOKIE = 'commex_token'
const SESSION_COOKIE = 'commex_session'

export function apiBaseUrl() {
  return useRuntimeConfig().apiBase.replace(/\/+$/, '')
}

/** تبدیل ارقام فارسی/عربی به لاتین و نرمال‌سازی شمارهٔ موبایل ایران */
export function normalizeMobile(input?: string | null) {
  if (!input) return ''
  let digits = input
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '')

  if (digits.startsWith('0098')) digits = digits.slice(4)
  else if (digits.startsWith('98') && digits.length === 12) digits = digits.slice(2)

  if (digits.length === 10 && digits.startsWith('9')) digits = `0${digits}`

  return digits
}

export function extractErrorMessage(payload: unknown, fallback = 'خطا در ارتباط با سرور'): string {
  const body = payload as {
    message?: string
    statusMessage?: string
    errors?: Record<string, string[] | string> | null
    data?: { errors?: Record<string, string[] | string> | null }
  } | null

  if (!body) return fallback

  const errors = body.errors ?? body.data?.errors
  if (errors && typeof errors === 'object') {
    const first = Object.values(errors)
      .flat()
      .find((item) => typeof item === 'string' && item.trim())
    if (typeof first === 'string') return first
  }

  if (typeof body.message === 'string' && body.message.trim()) return body.message
  if (typeof body.statusMessage === 'string' && body.statusMessage.trim()) return body.statusMessage

  return fallback
}

export async function callAuthApi<T>(
  event: H3Event,
  path: string,
  options: {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE'
    body?: Record<string, unknown>
    token?: string | null
  },
): Promise<ApiEnvelope<T>> {
  try {
    return await $fetch<ApiEnvelope<T>>(`${apiBaseUrl()}${path}`, {
      method: options.method,
      body: options.body,
      headers: {
        Accept: 'application/json',
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
    })
  } catch (err: unknown) {
    const error = err as {
      statusCode?: number
      response?: { status?: number }
      data?: unknown
    }
    const statusCode = error?.response?.status ?? error?.statusCode ?? 502
    const message = extractErrorMessage(error?.data, statusCode === 401 ? 'نشست شما منقضی شده است.' : undefined)

    throw createError({
      statusCode,
      statusMessage: message,
      data: { message },
    })
  }
}

export function tokenFromEvent(event: H3Event) {
  return getCookie(event, TOKEN_COOKIE) || null
}

export function setAuthCookies(event: H3Event, token: string, remember = false) {
  const secure = getRequestURL(event).protocol === 'https:'
  const maxAge = remember ? 60 * 60 * 24 * 7 : undefined

  setCookie(event, TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge,
  })

  // کوکی خوانا برای محافظت از مسیرها در سمت کلاینت؛ خودِ توکن در دسترس جاوااسکریپت نیست.
  setCookie(event, SESSION_COOKIE, '1', {
    sameSite: 'lax',
    path: '/',
    secure,
    maxAge,
  })
}

export function clearAuthCookies(event: H3Event) {
  deleteCookie(event, TOKEN_COOKIE, { path: '/' })
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
}

export function mapAuthUser(data: (ApiUser & { user?: ApiUser }) | null | undefined, fallbackMobile = ''): AuthUser {
  const source = data?.user ?? data
  const roles = Array.isArray(source?.roles)
    ? source.roles
        .map((role) => (typeof role === 'string' ? role : role?.title || role?.name))
        .filter((role): role is string => Boolean(role))
    : []

  const roleKeys = Array.isArray(source?.roles)
    ? source.roles
        .map((role) => (typeof role === 'string' ? role : role?.name))
        .filter((role): role is string => Boolean(role))
    : []

  const firstName = source?.first_name?.trim() || ''
  const lastName = source?.last_name?.trim() || ''
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim()

  return {
    id: source?.id ?? null,
    name: fullName || source?.name || 'کاربر نووکس',
    firstName,
    lastName,
    companyName: source?.company_name?.trim() || '',
    phone: source?.mobile || source?.phone || fallbackMobile,
    roles,
    roleKeys,
    avatar: source?.avatar ?? null,
    profileCompleted: Boolean(source?.profile_completed),
    displayMode: source?.display_mode || 'auto',
    isActive: source?.is_active !== false,
  }
}
