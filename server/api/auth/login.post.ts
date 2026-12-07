import { createError, readBody } from 'h3'

interface LoginResponse {
  token?: string
  access_token?: string
  id?: number | string
  user?: Record<string, unknown>
  [key: string]: unknown
}

export default defineEventHandler(async (event) => {
  const body = await readBody<{ mobile?: string; password?: string; remember?: boolean }>(event)
  const mobile = normalizeMobile(body?.mobile)
  const password = typeof body?.password === 'string' ? body.password : ''

  if (!mobile || !password) {
    throw createError({
      statusCode: 422,
      statusMessage: 'شماره موبایل و رمز عبور الزامی است.',
      data: { message: 'شماره موبایل و رمز عبور الزامی است.' },
    })
  }

  const result = await callAuthApi<LoginResponse>(event, '/api/v1/auth/login', {
    method: 'POST',
    body: { mobile, password },
  })

  const token = result?.data?.token || result?.data?.access_token

  if (result?.success === false || !token) {
    throw createError({
      statusCode: 401,
      statusMessage: result?.message || 'اطلاعات ورود نادرست است.',
      data: { message: result?.message || 'اطلاعات ورود نادرست است.' },
    })
  }

  setAuthCookies(event, token, Boolean(body?.remember))

  return {
    success: true,
    user: mapAuthUser(result.data, mobile),
  }
})
