import { createError, readBody } from 'h3'

interface VerifyResponse {
  token?: string
  access_token?: string
  id?: number | string
  user?: Record<string, unknown>
  [key: string]: unknown
}

export default defineEventHandler(async (event) => {
  const body = await readBody<{ mobile?: string; code?: string; remember?: boolean }>(event)
  const mobile = normalizeMobile(body?.mobile)
  const code = String(body?.code ?? '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '')

  if (!mobile || !code) {
    throw createError({
      statusCode: 422,
      statusMessage: 'شماره موبایل و کد یکبار مصرف الزامی است.',
      data: { message: 'شماره موبایل و کد یکبار مصرف الزامی است.' },
    })
  }

  if (code.length !== 4) {
    throw createError({
      statusCode: 422,
      statusMessage: 'کد یکبار مصرف باید دقیقاً ۴ رقم باشد.',
      data: { message: 'کد یکبار مصرف باید دقیقاً ۴ رقم باشد.' },
    })
  }

  const result = await callAuthApi<VerifyResponse>(event, '/api/v1/auth/otp/verify', {
    method: 'POST',
    body: { mobile, code },
  })

  const token = result?.data?.token || result?.data?.access_token

  if (result?.success === false || !token) {
    throw createError({
      statusCode: 401,
      statusMessage: result?.message || 'کد یکبار مصرف نادرست یا منقضی شده است.',
      data: { message: result?.message || 'کد یکبار مصرف نادرست یا منقضی شده است.' },
    })
  }

  setAuthCookies(event, token, Boolean(body?.remember))

  return {
    success: true,
    user: mapAuthUser(result.data, mobile),
  }
})
