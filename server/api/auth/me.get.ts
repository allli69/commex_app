import { createError } from 'h3'

export default defineEventHandler(async (event) => {
  const token = tokenFromEvent(event)

  if (!token) {
    throw createError({
      statusCode: 401,
      statusMessage: 'وارد حساب کاربری خود نشده‌اید.',
      data: { message: 'وارد حساب کاربری خود نشده‌اید.' },
    })
  }

  try {
    const result = await callAuthApi<ApiUser>(event, '/api/v1/auth/me', {
      method: 'GET',
      token,
    })

    return {
      success: true,
      user: mapAuthUser(result?.data),
    }
  } catch (error) {
    clearAuthCookies(event)
    throw error
  }
})
