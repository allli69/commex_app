export default defineEventHandler(async (event) => {
  const token = tokenFromEvent(event)

  if (token) {
    // ابطال توکن در سمت API؛ حتی اگر پاسخ ندهد، کوکی‌های محلی پاک می‌شوند.
    await callAuthApi(event, '/api/v1/auth/logout', {
      method: 'POST',
      token,
    }).catch(() => null)
  }

  clearAuthCookies(event)

  return { success: true }
})
