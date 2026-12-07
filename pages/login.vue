<script setup lang="ts">
definePageMeta({ layout: false })

useHead({ title: 'ورود | کامکس' })

const { login, sendOtp, verifyOtp, pending, error, otpHint } = useAuth()
const router = useRouter()
const session = useCookie<string | null>('commex_session')

if (session.value) {
  navigateTo('/dashboard')
}

type Mode = 'password' | 'otp'

const mode = ref<Mode>('password')
const showPassword = ref(false)
const submitted = ref(false)
const otpSent = ref(false)
const otpCode = ref('')
const otpInvalid = ref(false)
const countdown = ref(0)
const success = ref(false)
const showRecovery = ref(false)
const cardShaking = ref(false)
const typed = ref('بدون واسطه، با اطمینان')

const form = reactive({
  phone: '',
  password: '',
  remember: true,
})

const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
const fa = (value: string | number) => String(value).replace(/[0-9]/g, (digit) => faDigits[Number(digit)]!)

let timer: ReturnType<typeof setInterval> | null = null
let shakeTimer: ReturnType<typeof setTimeout> | null = null
let redirectTimer: ReturnType<typeof setTimeout> | null = null

/* ---------------------------------------------------------------- tilt */
const card = ref<HTMLElement | null>(null)
const tilt = reactive({ rx: 0, ry: 0, gx: 50, gy: 20, active: false })

const cardStyle = computed(() => ({
  transform: tilt.active
    ? `perspective(1400px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`
    : 'none',
  transition: tilt.active
    ? 'transform 90ms linear'
    : 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
}))

const glareStyle = computed<Record<string, string>>(() => ({
  '--gx': `${tilt.gx}%`,
  '--gy': `${tilt.gy}%`,
  '--glare': tilt.active ? '1' : '0',
}))

function onCardMove(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  if (typeof window === 'undefined' || window.innerWidth < 1024) return

  const element = card.value
  if (!element) return

  const rect = element.getBoundingClientRect()
  const px = (event.clientX - rect.left) / rect.width
  const py = (event.clientY - rect.top) / rect.height

  tilt.ry = (px - 0.5) * 7
  tilt.rx = -(py - 0.5) * 7
  tilt.gx = px * 100
  tilt.gy = py * 100
  tilt.active = true
}

function resetTilt() {
  tilt.active = false
  tilt.rx = 0
  tilt.ry = 0
  tilt.gx = 50
  tilt.gy = 20
}

/* ------------------------------------------------------------- typewriter */
const phrases = ['بدون واسطه، با اطمینان', 'تسویهٔ شفاف ارز تجاری', 'از درخواست تا انتقال']
const reducedMotion = ref(false)
let phraseIndex = 0
let charIndex = 0
let deleting = false
let typeTimer: ReturnType<typeof setTimeout> | null = null

function typeStep() {
  const phrase = phrases[phraseIndex] ?? ''

  if (!deleting) {
    charIndex += 1
    typed.value = phrase.slice(0, charIndex)

    if (charIndex >= phrase.length) {
      deleting = true
      typeTimer = setTimeout(typeStep, 2300)
      return
    }

    typeTimer = setTimeout(typeStep, 55 + Math.random() * 45)
    return
  }

  charIndex -= 1
  typed.value = phrase.slice(0, charIndex)

  if (charIndex <= 0) {
    deleting = false
    phraseIndex = (phraseIndex + 1) % phrases.length
    typeTimer = setTimeout(typeStep, 380)
    return
  }

  typeTimer = setTimeout(typeStep, 28)
}

/* ---------------------------------------------------------------- helpers */
function toLatin(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

function normalizePhone(event: Event) {
  const target = event.target as HTMLInputElement
  const digits = toLatin(target.value).replace(/\D/g, '').slice(0, 11)
  form.phone = digits
  target.value = digits
}

const phoneValid = computed(() => /^09\d{9}$/.test(form.phone))
const passwordValid = computed(() => form.password.length >= 6)
const codeValid = computed(() => /^\d{4,6}$/.test(otpCode.value))
const phoneLocked = computed(() => mode.value === 'otp' && otpSent.value)

const fieldErrors = computed(() => {
  if (!submitted.value) return { phone: '', password: '', code: '' }

  return {
    phone: phoneValid.value ? '' : 'شماره موبایل را به‌صورت ۰۹xxxxxxxxx وارد کنید.',
    password: mode.value === 'password' && !passwordValid.value ? 'رمز عبور باید حداقل ۶ کاراکتر باشد.' : '',
    code: mode.value === 'otp' && otpSent.value && !codeValid.value ? 'کد یکبار مصرف ۴ تا ۶ رقمی است.' : '',
  }
})

const canSubmit = computed(() => {
  if (mode.value === 'password') return phoneValid.value && passwordValid.value
  return phoneValid.value && otpSent.value && codeValid.value
})

const readiness = computed(() => {
  if (mode.value === 'password') {
    return Math.round((((phoneValid.value ? 1 : 0) + (passwordValid.value ? 1 : 0)) / 2) * 100)
  }

  if (!otpSent.value) return phoneValid.value ? 45 : 0
  return Math.round(((phoneValid.value ? 0.35 : 0) + (codeValid.value ? 0.65 : 0)) * 100)
})

function shakeCard() {
  if (shakeTimer) clearTimeout(shakeTimer)
  cardShaking.value = false
  requestAnimationFrame(() => {
    cardShaking.value = true
    shakeTimer = setTimeout(() => {
      cardShaking.value = false
    }, 540)
  })
}

function startCountdown() {
  stopCountdown()
  countdown.value = 90
  timer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) stopCountdown()
  }, 1000)
}

function stopCountdown() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function resetOtp() {
  otpSent.value = false
  otpCode.value = ''
  otpInvalid.value = false
  stopCountdown()
}

function switchMode(next: Mode) {
  if (mode.value === next) return
  mode.value = next
  error.value = null
  submitted.value = false
  showRecovery.value = false
  resetOtp()
}

async function handleSendOtp() {
  submitted.value = true
  if (!phoneValid.value || pending.value) {
    if (!phoneValid.value) shakeCard()
    return
  }

  const result = await sendOtp(form.phone)
  if (!result.ok) {
    shakeCard()
    return
  }

  otpSent.value = true
  otpCode.value = ''
  otpInvalid.value = false
  startCountdown()
}

async function submit() {
  submitted.value = true
  if (!canSubmit.value || pending.value || success.value) {
    if (!canSubmit.value) shakeCard()
    return
  }

  let ok = false

  if (mode.value === 'password') {
    ok = await login({
      mobile: form.phone,
      password: form.password,
      remember: form.remember,
    })
  } else {
    otpInvalid.value = false
    ok = await verifyOtp({
      mobile: form.phone,
      code: otpCode.value,
      remember: form.remember,
    })
  }

  if (!ok) {
    if (mode.value === 'otp') otpInvalid.value = true
    shakeCard()
    return
  }

  success.value = true
  redirectTimer = setTimeout(() => {
    router.push('/dashboard')
  }, 1150)
}

watch(
  [() => form.phone, () => form.password, otpCode],
  () => {
    if (error.value) error.value = null
  },
)

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!reducedMotion.value) {
    charIndex = (phrases[0] ?? '').length
    deleting = true
    typeTimer = setTimeout(typeStep, 2400)
  }
})

onBeforeUnmount(() => {
  stopCountdown()
  if (shakeTimer) clearTimeout(shakeTimer)
  if (redirectTimer) clearTimeout(redirectTimer)
  if (typeTimer) clearTimeout(typeTimer)
})
</script>

<template>
  <div class="relative min-h-svh overflow-hidden bg-bg">
    <AuthBackdrop />

    <div class="relative z-10 mx-auto flex min-h-svh w-full max-w-[1180px] flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <!-- سربرگ -->
      <header class="anim-rise flex items-center justify-between">
        <div class="flex items-center gap-2.5">
          <BrandMark :size="34" />
          <span class="wordmark text-[20px] font-extrabold leading-none">کامکس</span>
        </div>

        <div class="flex items-center gap-2">
          <span class="chip hidden sm:inline-flex">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 3 4.5 6v5.5c0 4.5 3.2 7.7 7.5 9.5 4.3-1.8 7.5-5 7.5-9.5V6L12 3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            اتصال امن
          </span>
          <span class="chip">
            <span class="live-dot" />
            پنل مشتریان
          </span>
        </div>
      </header>

      <!-- بدنه -->
      <main class="flex flex-1 items-center py-6 sm:py-8">
        <div class="grid w-full items-center gap-9 lg:grid-cols-[minmax(0,1fr)_432px] lg:gap-14">
          <!-- ستون معرفی -->
          <section class="anim-rise hidden lg:block" style="animation-delay: 0.08s">
            <span class="eyebrow">درگاه تسویهٔ ارز تجاری</span>

            <h1 class="mt-4 text-[40px] font-extrabold leading-[1.42] text-ink xl:text-[46px]">
              بازار ارز تجاری،
              <span class="headline-gradient mt-1 block min-h-[1.45em]">
                {{ typed }}<span class="caret" />
              </span>
            </h1>

            <p class="mt-3 max-w-[48ch] text-[13.5px] leading-8 text-mute">
              ثبت درخواست خرید و فروش، تطبیق با طرف مقابل معتبر و تسویهٔ شفاف؛ همه در یک مسیر امن و قابل پیگیری برای واردکنندگان و صادرکنندگان.
            </p>

            <div class="mt-6 max-w-[520px]">
              <MarketPulse />
            </div>

            <div class="mt-4 grid max-w-[520px] grid-cols-3 gap-2.5">
              <div class="rounded-[14px] border border-white/10 bg-white/[0.025] px-3 py-2.5 text-center transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]">
                <p class="text-[15px] font-extrabold text-ink">۲۴/۷</p>
                <p class="mt-0.5 text-[10px] text-faint">دسترسی به پنل</p>
              </div>
              <div class="rounded-[14px] border border-white/10 bg-white/[0.025] px-3 py-2.5 text-center transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]">
                <p class="text-[15px] font-extrabold text-ink">۳ گام</p>
                <p class="mt-0.5 text-[10px] text-faint">تا تسویهٔ نهایی</p>
              </div>
              <div class="rounded-[14px] border border-white/10 bg-white/[0.025] px-3 py-2.5 text-center transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]">
                <p class="text-[15px] font-extrabold text-ink">۲ لایه</p>
                <p class="mt-0.5 text-[10px] text-faint">احراز هویت</p>
              </div>
            </div>

            <div class="mt-5 flex flex-wrap items-center gap-2">
              <span class="chip">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="4" y="10.5" width="16" height="10.5" rx="3" />
                  <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
                </svg>
                رمزنگاری سرتاسری
              </span>
              <span class="chip">پیگیری لحظه‌ای درخواست</span>
              <span class="chip">پشتیبانی اختصاصی</span>
            </div>
          </section>

          <!-- ستون فرم -->
          <div class="anim-rise mx-auto w-full max-w-[440px]" style="animation-delay: 0.16s">
            <div class="mb-5 text-center lg:hidden">
              <span class="eyebrow">بازار ارز تجاری</span>
              <p class="headline-gradient mt-2 text-[21px] font-extrabold leading-8">
                {{ typed }}<span class="caret" />
              </p>
            </div>

            <section
              ref="card"
              class="relative"
              :style="cardStyle"
              @pointermove="onCardMove"
              @pointerleave="resetTilt"
            >
              <div
                class="glass-card auth-card"
                :class="{ 'card-shake': cardShaking }"
                :style="glareStyle"
              >
                <span class="absolute inset-x-6 top-0 z-10 h-[2px] overflow-hidden rounded-full bg-brand/10" aria-hidden="true">
                  <span class="accent-sweep block h-full w-1/2 rounded-full bg-[linear-gradient(90deg,transparent,#62f9fc,#eafeff,#62f9fc,transparent)] opacity-80" />
                </span>

                <div class="relative z-10 p-5 sm:p-7">
                  <div class="text-center">
                    <h2 class="text-[21px] font-extrabold leading-8 text-ink">ورود به حساب کاربری</h2>
                    <p class="mt-1 text-[12.5px] text-mute">برای ادامه، اطلاعات حساب خود را وارد کنید.</p>
                  </div>

                  <!-- انتخاب روش ورود -->
                  <div class="relative mt-5 grid grid-cols-2 rounded-[14px] border border-white/10 bg-well p-1">
                    <span
                      class="mode-thumb"
                      :style="{ insetInlineStart: mode === 'password' ? '4px' : '50%' }"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      class="relative z-10 h-10 rounded-[10px] text-[12.5px] font-bold transition-colors duration-300"
                      :class="mode === 'password' ? 'text-ink' : 'text-mute hover:text-ink'"
                      @click="switchMode('password')"
                    >
                      رمز عبور
                    </button>
                    <button
                      type="button"
                      class="relative z-10 h-10 rounded-[10px] text-[12.5px] font-bold transition-colors duration-300"
                      :class="mode === 'otp' ? 'text-ink' : 'text-mute hover:text-ink'"
                      @click="switchMode('otp')"
                    >
                      کد یکبار مصرف
                    </button>
                  </div>

                  <form class="mt-4 space-y-3.5" novalidate @submit.prevent="submit">
                    <!-- موبایل -->
                    <div>
                      <div class="mb-2 flex items-center justify-between">
                        <label for="phone" class="block text-[12px] font-semibold text-mute">شماره موبایل</label>
                        <button
                          v-if="phoneLocked"
                          type="button"
                          class="text-[11px] font-semibold text-brand/90 transition hover:text-brand"
                          @click="resetOtp"
                        >
                          ویرایش شماره
                        </button>
                      </div>

                      <div
                        class="field field-wrap flex items-center gap-2 !px-0 transition"
                        :class="{ 'is-invalid': fieldErrors.phone, 'opacity-60': phoneLocked }"
                      >
                        <span class="ps-4 text-faint" aria-hidden="true">
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="6" y="2.5" width="12" height="19" rx="3" />
                            <path d="M10.5 18.5h3" />
                          </svg>
                        </span>
                        <input
                          id="phone"
                          :value="form.phone"
                          class="h-full min-w-0 flex-1 bg-transparent pe-2 text-[15px] text-ink outline-none placeholder:text-faint disabled:cursor-not-allowed"
                          style="direction: ltr; text-align: left"
                          type="tel"
                          inputmode="numeric"
                          autocomplete="tel"
                          placeholder="0912 345 6789"
                          maxlength="11"
                          :disabled="phoneLocked"
                          @input="normalizePhone"
                        >
                      </div>
                      <p v-if="fieldErrors.phone" class="mt-2 text-[11.5px] text-bad">{{ fieldErrors.phone }}</p>
                    </div>

                    <!-- رمز عبور -->
                    <div v-if="mode === 'password'">
                      <div class="mb-2 flex items-center justify-between">
                        <label for="password" class="block text-[12px] font-semibold text-mute">رمز عبور</label>
                        <button
                          type="button"
                          class="text-[11.5px] font-semibold text-brand/90 transition hover:text-brand"
                          :aria-expanded="showRecovery"
                          @click="showRecovery = !showRecovery"
                        >
                          فراموشی رمز؟
                        </button>
                      </div>

                      <div class="relative">
                        <span class="pointer-events-none absolute inset-y-0 start-4 grid place-items-center text-faint" aria-hidden="true">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="4" y="10.5" width="16" height="10.5" rx="3" />
                            <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
                          </svg>
                        </span>
                        <input
                          id="password"
                          v-model="form.password"
                          class="field ps-11 pe-12"
                          :class="{ 'is-invalid': fieldErrors.password }"
                          :type="showPassword ? 'text' : 'password'"
                          autocomplete="current-password"
                          placeholder="••••••••"
                        >
                        <button
                          type="button"
                          class="absolute inset-y-0 end-2 my-auto grid size-9 place-items-center rounded-[9px] text-faint transition hover:bg-white/5 hover:text-ink"
                          :aria-label="showPassword ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'"
                          @click="showPassword = !showPassword"
                        >
                          <svg v-if="!showPassword" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                            <circle cx="12" cy="12" r="2.8" />
                          </svg>
                          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 3l18 18" />
                            <path d="M10.6 6.1A9.9 9.9 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.1 2.8M6.6 7.7A16.6 16.6 0 0 0 2.5 12S6 18 12 18c1.5 0 2.9-.4 4.1-1" />
                          </svg>
                        </button>
                      </div>
                      <p v-if="fieldErrors.password" class="mt-2 text-[11.5px] text-bad">{{ fieldErrors.password }}</p>

                      <Transition name="collapse">
                        <div v-if="showRecovery" class="overflow-hidden">
                          <div class="mt-3 rounded-[12px] border border-white/10 bg-well/80 px-3.5 py-3 text-[11.5px] leading-6 text-mute">
                            برای بازیابی رمز عبور، با پشتیبانی کامکس در ارتباط باشید:
                            <a href="mailto:info@commex.app" class="font-semibold text-brand/90 transition hover:text-brand">info@commex.app</a>
                          </div>
                        </div>
                      </Transition>
                    </div>

                    <!-- کد یکبار مصرف -->
                    <div v-else>
                      <div class="mb-2 flex items-center justify-between">
                        <label for="code" class="block text-[12px] font-semibold text-mute">کد یکبار مصرف</label>
                        <button
                          v-if="otpSent"
                          type="button"
                          class="text-[11.5px] font-semibold transition"
                          :class="countdown > 0 || pending ? 'text-faint' : 'text-brand/90 hover:text-brand'"
                          :disabled="countdown > 0 || pending"
                          @click="handleSendOtp"
                        >
                          {{ countdown > 0 ? `ارسال مجدد تا ${fa(countdown)} ثانیه` : 'ارسال مجدد کد' }}
                        </button>
                      </div>

                      <template v-if="otpSent">
                        <OtpInput
                          v-model="otpCode"
                          :invalid="otpInvalid"
                          :disabled="pending"
                          @update:model-value="otpInvalid = false"
                        />
                        <p v-if="fieldErrors.code" class="mt-2 text-[11.5px] text-bad">{{ fieldErrors.code }}</p>
                        <div v-else class="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-faint">
                          <span>کد به شمارهٔ <span class="num">{{ fa(form.phone) }}</span> ارسال شد.</span>
                          <span v-if="otpHint" class="chip !h-[22px] !px-2 text-[10px] text-brand">
                            کد آزمایشی: <span class="num">{{ fa(otpHint) }}</span>
                          </span>
                        </div>
                      </template>

                      <button
                        v-else
                        type="button"
                        class="btn btn-ghost w-full"
                        :disabled="pending"
                        @click="handleSendOtp"
                      >
                        <svg v-if="pending" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
                          <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
                        </svg>
                        <template v-else>ارسال کد به شماره موبایل</template>
                      </button>

                      <p class="mt-2 text-[10.5px] leading-5 text-faint">
                        کد پیامک‌شده ۴ تا ۶ رقمی است و چند دقیقه اعتبار دارد.
                      </p>
                    </div>

                    <!-- مرا به خاطر بسپار -->
                    <div class="flex items-center justify-between gap-3">
                      <span class="text-[12px] text-mute">مرا به خاطر بسپار</span>
                      <button
                        type="button"
                        class="switch"
                        :class="{ 'is-on': form.remember }"
                        role="switch"
                        :aria-checked="form.remember"
                        aria-label="مرا به خاطر بسپار"
                        @click="form.remember = !form.remember"
                      />
                    </div>

                    <!-- خطا -->
                    <Transition name="collapse">
                      <div
                        v-if="error"
                        class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.08] px-3.5 py-3 text-[12px] leading-6 text-bad"
                        role="alert"
                      >
                        <svg class="mt-1 shrink-0" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M12 7.5v5.5M12 16.5h.01" />
                        </svg>
                        {{ error }}
                      </div>
                    </Transition>

                    <button
                      type="submit"
                      class="btn btn-primary btn-shine relative w-full"
                      :disabled="pending || success"
                    >
                      <span class="btn-progress" :style="{ width: `${readiness}%` }" aria-hidden="true" />
                      <svg v-if="pending" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
                        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
                      </svg>
                      <template v-else>
                        <span>{{ mode === 'password' ? 'ورود به پنل' : 'تأیید و ورود' }}</span>
                        <svg class="arrow-nudge" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M19 12H5" />
                          <path d="m12 19-7-7 7-7" />
                        </svg>
                      </template>
                    </button>
                  </form>

                  <div class="my-4 flex items-center gap-3">
                    <span class="hairline flex-1" />
                    <span class="text-[10.5px] text-faint">امنیت و اعتماد</span>
                    <span class="hairline flex-1" />
                  </div>

                  <div class="flex flex-wrap items-center justify-center gap-2">
                    <span class="chip">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect x="4" y="10.5" width="16" height="10.5" rx="3" />
                        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
                      </svg>
                      اتصال رمزنگاری‌شده
                    </span>
                    <span class="chip">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12 3 4.5 6v5.5c0 4.5 3.2 7.7 7.5 9.5 4.3-1.8 7.5-5 7.5-9.5V6L12 3Z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                      احراز هویت دو مرحله‌ای
                    </span>
                  </div>
                </div>

                <!-- لایهٔ موفقیت -->
                <Transition name="success">
                  <div
                    v-if="success"
                    class="absolute inset-0 z-40 grid place-items-center rounded-[28px] bg-[#07080a]/85 backdrop-blur-md"
                  >
                    <div class="text-center">
                      <div class="success-ring mx-auto">
                        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#46d993" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="m5 12.5 4.2 4.2L19 7" />
                        </svg>
                      </div>
                      <p class="mt-4 text-[16px] font-extrabold text-ink">ورود موفق</p>
                      <p class="mt-1 text-[12px] text-mute">در حال انتقال به داشبورد…</p>
                    </div>
                  </div>
                </Transition>
              </div>
            </section>

            <p class="mb-1 mt-3 text-center text-[11.5px] leading-6 text-faint">
              حساب تجاری ندارید؟
              <a href="mailto:info@commex.app" class="font-semibold text-brand/90 transition hover:text-brand">درخواست افتتاح حساب</a>
            </p>
          </div>
        </div>
      </main>

      <!-- پانویس -->
      <footer class="anim-fade flex flex-col items-center gap-2 text-center" style="animation-delay: 0.4s">
        <div class="flex items-center gap-2 text-[10.5px] text-faint">
          <span>© ۱۴۰۵ کامکس</span>
          <span class="size-1 rounded-full bg-white/20" />
          <span>بازار عرضه و تقاضای ارز تجاری</span>
        </div>
        <div class="flex items-center gap-4 text-[10.5px] text-faint/80">
          <a href="#" class="transition hover:text-mute">قوانین و مقررات</a>
          <a href="#" class="transition hover:text-mute">حریم خصوصی</a>
          <a href="#" class="transition hover:text-mute">پشتیبانی</a>
        </div>
      </footer>
    </div>
  </div>
</template>
