export interface AuthUser {
  id: number | string | null
  name: string
  phone: string
  roles: string[]
}

export interface LoginPayload {
  mobile: string
  password: string
  remember?: boolean
}

export interface OtpVerifyPayload {
  mobile: string
  code: string
  remember?: boolean
}

export interface SendOtpResult {
  ok: boolean
  hint: string | null
}

function errorMessage(err: unknown, fallback: string): string {
  const error = err as {
    data?: {
      message?: string
      statusMessage?: string
      errors?: Record<string, string[] | string> | null
      data?: { message?: string; errors?: Record<string, string[] | string> | null }
    }
    statusMessage?: string
  } | null

  const body = error?.data
  const errors = body?.errors ?? body?.data?.errors

  if (errors && typeof errors === 'object') {
    const first = Object.values(errors)
      .flat()
      .find((item) => typeof item === 'string' && item.trim())
    if (typeof first === 'string') return first
  }

  const candidates = [body?.message, body?.statusMessage, body?.data?.message, error?.statusMessage]

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate
  }

  return fallback
}

/**
 * احراز هویت کامکس — توکن فقط در کوکی httpOnly سمت سرور نگه داشته می‌شود
 * و درخواست‌ها از طریق مسیرهای /api/auth/* به API اصلی پروکسی می‌شوند.
 */
export function useAuth() {
  const user = useState<AuthUser | null>('auth:user', () => null)
  const pending = ref(false)
  const error = ref<string | null>(null)
  const otpHint = ref<string | null>(null)
  const requestFetch = useRequestFetch()

  async function login(payload: LoginPayload) {
    pending.value = true
    error.value = null

    try {
      const res = await requestFetch<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: payload,
      })
      user.value = res.user
      return true
    } catch (err) {
      error.value = errorMessage(err, 'ورود ناموفق بود. اطلاعات حساب را بررسی کنید.')
      return false
    } finally {
      pending.value = false
    }
  }

  async function sendOtp(mobile: string): Promise<SendOtpResult> {
    pending.value = true
    error.value = null
    otpHint.value = null

    try {
      const res = await requestFetch<{ hint: string | null }>('/api/auth/otp/send', {
        method: 'POST',
        body: { mobile },
      })
      otpHint.value = res.hint
      return { ok: true, hint: res.hint }
    } catch (err) {
      error.value = errorMessage(err, 'ارسال کد یکبار مصرف ناموفق بود.')
      return { ok: false, hint: null }
    } finally {
      pending.value = false
    }
  }

  async function verifyOtp(payload: OtpVerifyPayload) {
    pending.value = true
    error.value = null

    try {
      const res = await requestFetch<{ user: AuthUser }>('/api/auth/otp/verify', {
        method: 'POST',
        body: payload,
      })
      user.value = res.user
      return true
    } catch (err) {
      error.value = errorMessage(err, 'کد یکبار مصرف نادرست یا منقضی شده است.')
      return false
    } finally {
      pending.value = false
    }
  }

  async function fetchMe() {
    try {
      const res = await requestFetch<{ user: AuthUser }>('/api/auth/me')
      user.value = res.user
      return res.user
    } catch {
      user.value = null
      return null
    }
  }

  async function logout() {
    try {
      await requestFetch('/api/auth/logout', { method: 'POST' })
    } catch {
      // پاک‌سازی سمت سرور حتی با خطای شبکه انجام می‌شود.
    }
    user.value = null
    await navigateTo('/login')
  }

  return { user, pending, error, otpHint, login, sendOtp, verifyOtp, fetchMe, logout }
}
