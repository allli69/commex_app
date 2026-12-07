import { createError, readBody } from 'h3'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ mobile?: string }>(event)
  const mobile = normalizeMobile(body?.mobile)

  if (!mobile) {
    throw createError({
      statusCode: 422,
      statusMessage: 'شماره موبایل معتبر نیست.',
      data: { message: 'شماره موبایل معتبر نیست.' },
    })
  }

  const result = await callAuthApi<{ code?: string; length?: number }>(event, '/api/v1/auth/otp/send', {
    method: 'POST',
    body: { mobile },
  })

  if (result?.success === false) {
    throw createError({
      statusCode: 422,
      statusMessage: result?.message || 'ارسال کد یکبار مصرف ناموفق بود.',
      data: { message: result?.message || 'ارسال کد یکبار مصرف ناموفق بود.' },
    })
  }

  const code = typeof result?.data?.code === 'string' ? result.data.code : null

  return {
    success: true,
    message: result?.message || 'کد ورود ارسال شد.',
    // فقط در محیط‌هایی که API خودش کد را برمی‌گرداند (local/testing).
    hint: code,
    length: typeof result?.data?.length === 'number' ? result.data.length : null,
  }
})
