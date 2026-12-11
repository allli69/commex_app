<script setup lang="ts">
definePageMeta({ layout: false })

useHead({ title: 'ورود امن | نووکس' })

const { sendOtp, verifyOtp, pending, error, otpHint } = useAuth()
const router = useRouter()
const session = useCookie<string | null>('commex_session')

if (session.value) {
  navigateTo('/dashboard')
}

const submitted = ref(false)
const otpSent = ref(false)
const otpCode = ref('')
const otpInvalid = ref(false)
const countdown = ref(0)
const success = ref(false)
const cardShaking = ref(false)
const glareActive = ref(false)
const glare = reactive({ gx: 50, gy: 14 })
const tilt = reactive({ rx: 0, ry: 0 })

const form = reactive({
  phone: '',
  remember: true,
})

const tickerItems = [
  { code: 'USD', label: 'دلار آمریکا' },
  { code: 'EUR', label: 'یورو' },
  { code: 'AED', label: 'درهم امارات' },
  { code: 'TRY', label: 'لیر ترکیه' },
  { code: 'CNY', label: 'یوآن چین' },
  { code: 'GOLD', label: 'طلای ۱۸ عیار' },
]

const faDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']
const fa = (value: string | number) => String(value).replace(/[0-9]/g, (digit) => faDigits[Number(digit)]!)

let countdownTimer: ReturnType<typeof setInterval> | null = null
let shakeTimer: ReturnType<typeof setTimeout> | null = null
let redirectTimer: ReturnType<typeof setTimeout> | null = null

const cardStyle = computed<Record<string, string>>(() => ({
  '--gx': `${glare.gx}%`,
  '--gy': `${glare.gy}%`,
  '--glare': glareActive.value ? '1' : '0',
  '--tilt-x': `${tilt.rx.toFixed(2)}deg`,
  '--tilt-y': `${tilt.ry.toFixed(2)}deg`,
}))

function onCardMove(event: PointerEvent) {
  if (event.pointerType !== 'mouse' || typeof window === 'undefined' || window.innerWidth < 1024) return
  const element = event.currentTarget as HTMLElement
  const rect = element.getBoundingClientRect()
  const px = (event.clientX - rect.left) / rect.width
  const py = (event.clientY - rect.top) / rect.height

  glare.gx = px * 100
  glare.gy = py * 100
  glareActive.value = true

  tilt.ry = (px - 0.5) * 5.4
  tilt.rx = (0.5 - py) * 4.6
}

function resetGlare() {
  glareActive.value = false
  glare.gx = 50
  glare.gy = 14
  tilt.rx = 0
  tilt.ry = 0
}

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
const codeValid = computed(() => /^\d{4}$/.test(otpCode.value))
const phoneLocked = computed(() => otpSent.value)
const canSubmit = computed(() => phoneValid.value && (!otpSent.value || codeValid.value))

const fieldErrors = computed(() => {
  if (!submitted.value) return { phone: '', code: '' }

  return {
    phone: phoneValid.value ? '' : 'شماره موبایل را به‌صورت ۰۹xxxxxxxxx وارد کنید.',
    code: otpSent.value && !codeValid.value ? 'کد یکبار مصرف باید دقیقاً ۴ رقم باشد.' : '',
  }
})

const readiness = computed(() => {
  if (!otpSent.value) {
    return phoneValid.value ? 45 : 0
  }
  return Math.round(((phoneValid.value ? 0.25 : 0) + (codeValid.value ? 0.75 : 0)) * 100)
})

const step = computed(() => (otpSent.value ? 2 : 1))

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
  countdown.value = 120
  countdownTimer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0) stopCountdown()
  }, 1000)
}

function stopCountdown() {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
}

function resetOtp() {
  otpSent.value = false
  otpCode.value = ''
  otpInvalid.value = false
  submitted.value = false
  stopCountdown()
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

async function handlePrimary() {
  submitted.value = true

  if (!otpSent.value) {
    await handleSendOtp()
    return
  }

  if (!canSubmit.value || pending.value || success.value) {
    if (!canSubmit.value) shakeCard()
    return
  }

  otpInvalid.value = false
  const ok = await verifyOtp({
    mobile: form.phone,
    code: otpCode.value,
    remember: form.remember,
  })

  if (!ok) {
    otpInvalid.value = true
    shakeCard()
    return
  }

  success.value = true
  redirectTimer = setTimeout(() => {
    router.push('/dashboard')
  }, 1150)
}

watch([() => form.phone, otpCode], () => {
  if (error.value) error.value = null
})

onBeforeUnmount(() => {
  stopCountdown()
  if (shakeTimer) clearTimeout(shakeTimer)
  if (redirectTimer) clearTimeout(redirectTimer)
})
</script>

<template>
  <div class="relative min-h-svh overflow-hidden bg-bg">
    <AuthBackdrop />

    <div class="relative z-10 mx-auto flex min-h-svh w-full max-w-[1280px] flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-7">
      <!-- سربرگ -->
      <header class="anim-rise flex items-center justify-between gap-3">
        <NuxtLink to="/login" class="group flex items-center gap-2.5" aria-label="NOVEX">
          <BrandMark :size="40" animated />
          <span class="flex min-w-0 flex-col leading-none">
            <img
              src="/images/brand/novex-wordmark-transparent.png"
              alt="NOVEX — Fast. Easy. Trusted."
              class="brand-wordmark w-[116px] sm:w-[150px]"
              draggable="false"
            >
            <span class="mt-1 text-[8.5px] font-semibold tracking-[0.1em] text-faint">نووکس · تبادل هوشمند ارز</span>
          </span>
        </NuxtLink>

        <div class="flex items-center gap-2">
          <a
            href="mailto:info@novex.app"
            class="chip hidden !h-[32px] !px-3 text-[10.5px] transition hover:border-brand/25 hover:text-ink sm:inline-flex"
          >
            <AppIcon name="phone" :size="13" class="text-brand/80" />
            پشتیبانی اختصاصی
          </a>
          <span class="chip !h-[32px] !px-3 text-[10.5px]">
            <span class="live-dot" />
            اتصال امن
          </span>
        </div>
      </header>

      <!-- نوار شاخص بازار -->
      <div
        class="ticker anim-fade mt-4 flex items-center gap-3 overflow-hidden rounded-full border border-white/[0.06] bg-white/[0.018] py-1.5 pe-3 ps-3.5"
        style="animation-delay: 0.18s"
      >
        <span class="live-dot shrink-0" />
        <span class="hidden shrink-0 items-center gap-1 text-[9px] font-bold text-faint sm:inline-flex">
          ارزهای قابل معامله
        </span>
        <span class="hidden h-4 w-px shrink-0 bg-white/10 sm:block" />

        <div class="ticker-mask relative min-w-0 flex-1 overflow-hidden" dir="ltr">
          <div class="ticker-track flex w-max items-center">
            <div
              v-for="copy in 2"
              :key="copy"
              class="flex items-center gap-6 pe-6"
              :aria-hidden="copy === 2 ? 'true' : undefined"
            >
              <span
                v-for="item in tickerItems"
                :key="`${copy}-${item.code}`"
                class="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[9.5px] text-mute"
                dir="rtl"
              >
                <span class="rounded border border-white/10 bg-white/[0.03] px-1.5 py-px font-mono text-[8px] font-bold tracking-wide text-ink/80">
                  {{ item.code }}
                </span>
                <span class="text-faint">{{ item.label }}</span>
                <span class="h-3 w-px bg-white/[0.07]" />
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- بدنه -->
      <main class="flex flex-1 items-center py-7 sm:py-9">
        <div class="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1fr)_456px] lg:gap-16 xl:gap-20">
          <!-- ستون ورود -->
          <section class="anim-rise order-1 mx-auto w-full max-w-[460px] lg:order-2" style="animation-delay: 0.06s">
            <div class="mb-5 lg:hidden">
              <span class="eyebrow">درگاه امن ارز تجاری</span>
              <h2 class="mt-2 text-[25px] font-extrabold leading-[1.5] text-ink">
                ورود حرفه‌ای به
                <span class="headline-gradient">بازار ارز تجاری</span>
              </h2>
              <p class="mt-1.5 text-[11.5px] leading-6 text-mute">
                با شماره موبایل و کد یکبارمصرف ۴ رقمی، در چند ثانیه وارد حساب خود شوید.
              </p>
            </div>

            <div
              class="relative"
              @pointermove="onCardMove"
              @pointerleave="resetGlare"
            >
              <span class="pointer-events-none absolute -inset-6 rounded-[40px] bg-[radial-gradient(circle_at_50%_0%,rgba(34,211,238,0.11),transparent_62%)] blur-2xl" aria-hidden="true" />
              <span class="auth-ring" aria-hidden="true" />

              <div
                class="glass-card auth-card relative overflow-hidden rounded-[26px]"
                :class="{ 'card-shake': cardShaking }"
                :style="cardStyle"
              >
                <span class="auth-grid" aria-hidden="true" />
                <span class="auth-glow" aria-hidden="true" />
                <span class="auth-scanline" aria-hidden="true" />

                <span class="absolute inset-x-8 top-0 z-10 h-[2px] overflow-hidden rounded-full bg-brand/10" aria-hidden="true">
                  <span class="accent-sweep block h-full w-1/2 rounded-full bg-[linear-gradient(90deg,transparent,var(--color-brand),#ffffff,var(--color-brand),transparent)] opacity-80" />
                </span>

                <div class="relative z-10 p-5 sm:p-7">
                  <div class="flex items-center justify-between gap-2">
                    <span class="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/[0.06] px-2.5 py-1 text-[9.5px] font-semibold text-brand/90">
                      <AppIcon name="lock" :size="11" />
                      ورود امن
                    </span>
                    <span class="text-[9.5px] text-faint">بدون رمز عبور</span>
                  </div>

                  <h1 class="mt-4 text-[23px] font-extrabold leading-9 text-ink">ورود به حساب تجاری</h1>
                  <p class="mt-1 text-[11.5px] leading-6 text-mute">
                    برای ادامه، شمارهٔ موبایل ثبت‌شده در سامانه را وارد کنید.
                  </p>

                  <!-- گام‌ها -->
                  <div class="mt-5 grid grid-cols-2 gap-2 rounded-[15px] border border-white/[0.07] bg-white/[0.02] p-1.5">
                    <div
                      class="flex items-center gap-2 rounded-[11px] px-2.5 py-2 transition duration-300"
                      :class="step === 1 ? 'bg-brand/[0.06]' : ''"
                    >
                      <span
                        class="grid size-6 shrink-0 place-items-center rounded-full border text-[10px] font-extrabold transition"
                        :class="step === 1 ? 'border-brand/35 bg-brand/10 text-brand' : 'border-ok/25 bg-ok/10 text-ok'"
                      >
                        <AppIcon v-if="step > 1" name="check" :size="10" :stroke-width="3" />
                        <template v-else>۱</template>
                      </span>
                      <div class="min-w-0">
                        <p class="truncate text-[10px] font-bold text-ink">شماره موبایل</p>
                        <p class="truncate text-[8.5px] text-faint">{{ otpSent ? 'ثبت شد' : 'در حال انجام' }}</p>
                      </div>
                    </div>

                    <div
                      class="flex items-center gap-2 rounded-[11px] px-2.5 py-2 transition duration-300"
                      :class="step === 2 ? 'bg-brand/[0.06]' : ''"
                    >
                      <span
                        class="grid size-6 shrink-0 place-items-center rounded-full border text-[10px] font-extrabold transition"
                        :class="step === 2 ? 'border-brand/35 bg-brand/10 text-brand' : 'border-white/10 text-faint'"
                      >
                        ۲
                      </span>
                      <div class="min-w-0">
                        <p class="truncate text-[10px] font-bold" :class="step === 2 ? 'text-ink' : 'text-mute'">تأیید کد</p>
                        <p class="truncate text-[8.5px] text-faint">{{ otpSent ? 'کد ۴ رقمی' : 'مرحلهٔ بعد' }}</p>
                      </div>
                    </div>
                  </div>

                  <form class="mt-4 space-y-3.5" novalidate @submit.prevent="handlePrimary">
                    <!-- موبایل -->
                    <div>
                      <div class="mb-2 flex items-center justify-between gap-2">
                        <label for="phone" class="block text-[11.5px] font-semibold text-mute">شماره موبایل</label>
                        <button
                          v-if="phoneLocked"
                          type="button"
                          class="text-[10.5px] font-semibold text-brand/90 transition hover:text-brand"
                          @click="resetOtp"
                        >
                          ویرایش شماره
                        </button>
                      </div>

                      <div
                        class="field field-wrap flex h-[56px] items-center !px-0 transition"
                        :class="{ 'is-invalid': fieldErrors.phone, 'opacity-65': phoneLocked }"
                      >
                        <span class="grid h-full w-[46px] shrink-0 place-items-center border-e border-white/[0.06] text-faint" aria-hidden="true">
                          <AppIcon name="phone" :size="17" />
                        </span>
                        <input
                          id="phone"
                          :value="form.phone"
                          class="h-full min-w-0 flex-1 bg-transparent px-4 text-[15px] font-semibold tabular-nums tracking-[0.05em] text-ink outline-none placeholder:tracking-normal placeholder:text-faint disabled:cursor-not-allowed"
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
                      <p v-if="fieldErrors.phone" class="mt-1.5 text-[10.5px] text-bad">{{ fieldErrors.phone }}</p>
                      <p v-else class="mt-1.5 text-[9.5px] leading-5 text-faint">
                        کد تأیید فقط به همین شماره ارسال می‌شود.
                      </p>
                    </div>

                    <!-- کد یکبار مصرف -->
                    <Transition name="collapse">
                      <div v-if="otpSent" class="overflow-hidden">
                        <div class="rounded-[16px] border border-white/[0.08] bg-white/[0.02] p-3.5">
                          <div class="mb-3 flex items-center justify-between gap-2">
                            <div>
                              <p class="text-[11.5px] font-bold text-ink">کد یکبار مصرف</p>
                              <p class="mt-0.5 text-[9.5px] text-faint">کد ۴ رقمی پیامک‌شده را وارد کنید.</p>
                            </div>
                            <span class="rounded-md border border-brand/20 bg-brand/[0.06] px-2 py-1 text-[8.5px] font-semibold text-brand/90">
                              ۴ رقم
                            </span>
                          </div>

                          <OtpInput
                            v-model="otpCode"
                            :length="4"
                            :invalid="otpInvalid"
                            :disabled="pending"
                            @update:model-value="otpInvalid = false"
                          />

                          <p v-if="fieldErrors.code" class="mt-2 text-[10.5px] text-bad">{{ fieldErrors.code }}</p>

                          <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[9.5px] text-faint">
                            <span>
                              ارسال به <span class="num font-semibold text-mute">{{ fa(form.phone) }}</span>
                            </span>
                            <button
                              type="button"
                              class="font-semibold transition"
                              :class="countdown > 0 || pending ? 'text-faint' : 'text-brand/90 hover:text-brand'"
                              :disabled="countdown > 0 || pending"
                              @click="handleSendOtp"
                            >
                              {{ countdown > 0 ? `ارسال مجدد تا ${fa(countdown)} ثانیه` : 'ارسال مجدد کد' }}
                            </button>
                          </div>

                          <span v-if="otpHint" class="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-brand/20 bg-brand/[0.06] px-2 py-1 text-[9px] text-brand/90">
                            کد آزمایشی: <span class="num">{{ fa(otpHint) }}</span>
                          </span>
                        </div>
                      </div>
                    </Transition>

                    <!-- مرا به خاطر بسپار -->
                    <div class="flex items-center justify-between gap-3 rounded-[12px] border border-white/[0.06] bg-white/[0.015] px-3.5 py-2.5">
                      <div>
                        <p class="text-[10.5px] font-semibold text-mute">مرا به خاطر بسپار</p>
                        <p class="text-[8.5px] text-faint">نشست شما روی این دستگاه باز می‌ماند.</p>
                      </div>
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
                        class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.08] px-3.5 py-3 text-[11px] leading-6 text-bad"
                        role="alert"
                      >
                        <AppIcon name="alert" :size="14" class="mt-0.5 shrink-0" />
                        {{ error }}
                      </div>
                    </Transition>

                    <button
                      type="submit"
                      class="btn btn-primary btn-shine relative h-[52px] w-full"
                      :disabled="pending || success"
                    >
                      <span class="btn-progress" :style="{ width: `${readiness}%` }" aria-hidden="true" />
                      <svg v-if="pending" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
                        <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
                      </svg>
                      <template v-else>
                        <span>{{ otpSent ? 'تأیید و ورود' : 'دریافت کد ورود' }}</span>
                        <AppIcon name="arrow-left" :size="15" class="arrow-nudge" />
                      </template>
                    </button>

                    <p class="text-center text-[9px] leading-5 text-faint">
                      با ورود، <a href="#" class="text-mute transition hover:text-brand">قوانین و مقررات</a> و
                      <a href="#" class="text-mute transition hover:text-brand">سیاست حریم خصوصی</a> نووکس را می‌پذیرید.
                    </p>
                  </form>

                  <div class="my-4 flex items-center gap-3">
                    <span class="hairline flex-1" />
                    <span class="text-[9.5px] text-faint">امنیت و اعتماد</span>
                    <span class="hairline flex-1" />
                  </div>

                  <div class="grid grid-cols-2 gap-2">
                    <span class="flex items-center gap-1.5 rounded-[10px] border border-white/[0.07] bg-white/[0.02] px-2.5 py-2 text-[9.5px] text-mute">
                      <AppIcon name="lock" :size="12" class="text-brand/80" />
                      رمزنگاری سرتاسری
                    </span>
                    <span class="flex items-center gap-1.5 rounded-[10px] border border-white/[0.07] bg-white/[0.02] px-2.5 py-2 text-[9.5px] text-mute">
                      <AppIcon name="shield" :size="12" class="text-ok/80" />
                      احراز هویت دو مرحله‌ای
                    </span>
                  </div>
                </div>

                <!-- لایهٔ موفقیت -->
                <Transition name="success">
                  <div
                    v-if="success"
                    class="absolute inset-0 z-40 grid place-items-center rounded-[26px] bg-bg/90 backdrop-blur-md"
                  >
                    <div class="text-center">
                      <div class="success-ring mx-auto">
                        <AppIcon name="check" :size="34" class="text-ok" :stroke-width="2.6" />
                      </div>
                      <p class="mt-4 text-[16px] font-extrabold text-ink">ورود موفق</p>
                      <p class="mt-1 text-[11.5px] text-mute">در حال انتقال به داشبورد…</p>
                    </div>
                  </div>
                </Transition>
              </div>

              <!-- <span
                class="auth-float-badge absolute -top-3.5 end-7 z-20 hidden items-center gap-1.5 rounded-full border border-brand/20 bg-panel/95 px-2.5 py-1 text-[8.5px] font-semibold text-mute shadow-[0_10px_30px_-12px_rgba(0,0,0,0.9)] backdrop-blur sm:inline-flex anim-float"
                style="animation-delay: 0.35s"
              >
                <span class="live-dot" />
                ۲۴ کاربر آنلاین
              </span> -->
              <span
                class="auth-float-badge absolute -bottom-3.5 start-6 z-20 hidden items-center gap-1.5 rounded-full border border-white/10 bg-panel/95 px-2.5 py-1 text-[8.5px] font-semibold text-mute shadow-[0_10px_30px_-12px_rgba(0,0,0,0.9)] backdrop-blur sm:inline-flex anim-float"
                style="animation-delay: 1.2s"
              >
                <AppIcon name="clock" :size="10" class="text-brand" />
                پاسخ میانگین ۳۰ ثانیه
              </span>
            </div>

            <p class="mt-4 text-center text-[10.5px] leading-6 text-faint">
              حساب تجاری ندارید؟
              <a href="mailto:info@novex.app" class="font-semibold text-brand/90 transition hover:text-brand">درخواست افتتاح حساب</a>
            </p>

            <div class="mt-3 grid grid-cols-3 gap-2 lg:hidden">
              <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] px-2 py-2 text-center">
                <p class="text-[11px] font-extrabold text-ink">۲۴/۷</p>
                <p class="mt-0.5 text-[8.5px] text-faint">دسترسی به پنل</p>
              </div>
              <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] px-2 py-2 text-center">
                <p class="text-[11px] font-extrabold text-ink">۴ رقم</p>
                <p class="mt-0.5 text-[8.5px] text-faint">کد ورود</p>
              </div>
              <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] px-2 py-2 text-center">
                <p class="text-[11px] font-extrabold text-ink">۳ گام</p>
                <p class="mt-0.5 text-[8.5px] text-faint">تا تسویه</p>
              </div>
            </div>
          </section>

          <!-- ستون معرفی -->
          <section class="anim-rise relative order-2 hidden flex-col lg:order-1 lg:flex" style="animation-delay: 0.14s">
            <div class="pointer-events-none absolute -top-8 end-0 z-0 hidden h-36 w-36 opacity-50 xl:block" aria-hidden="true">
              <span class="hero-orbit absolute inset-0 rounded-full border border-dashed border-brand/20" />
              <span class="hero-orbit absolute inset-5 rounded-full border border-white/[0.06]" style="animation-direction: reverse; animation-duration: 34s" />
              <span class="absolute inset-0 grid place-items-center">
                <BrandMark :size="38" />
              </span>
            </div>

            <span class="eyebrow relative z-10">NOVEX · پلتفرم هوشمند تبادل ارز</span>

            <h2 class="relative z-10 mt-4 max-w-[22ch] text-[34px] font-extrabold leading-[1.5] text-ink xl:text-[40px]">
              <span class="hero-line"><span>تبادل هوشمند ارز،</span></span>
              <span class="hero-line mt-1"><span class="headline-gradient">سریع، آسان، قابل اعتماد</span></span>
            </h2>

            <p class="anim-fade relative z-10 mt-3 max-w-[52ch] text-[12.5px] leading-8 text-mute" style="animation-delay: 0.24s">
              از ثبت درخواست عرضه و تقاضا تا بررسی کارشناسی و تسویهٔ نهایی؛ همهٔ مراحل در یک مسیر یکپارچه، با گزارش لحظه‌ای و کنترل‌های امنیتی.
            </p>

            <div class="anim-fade relative z-10 mt-4 flex flex-wrap items-center gap-2" style="animation-delay: 0.32s">
              <span class="chip !h-[26px] border-ok/20 bg-ok/[0.05] text-ok/90">
                <span class="live-dot" />
                سامانه فعال
              </span>
              <span class="chip !h-[26px] border-brand/15 bg-brand/[0.04] text-brand/80">میانگین بررسی ۳۰ دقیقه</span>
              <span class="chip !h-[26px]">پشتیبانی ۲۴/۷</span>
            </div>

            <div class="relative z-10 mt-6 grid max-w-[560px] grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div class="stat-tile rounded-[15px] border border-white/10 bg-white/[0.025] p-3 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]">
                <div class="flex items-center gap-1.5 text-brand/90">
                  <span class="stat-ico"><AppIcon name="bolt" :size="14" /></span>
                  <p class="text-[12px] font-extrabold text-ink">سرعت بالا</p>
                </div>
                <p class="mt-1 text-[9px] text-faint">ثبت و پردازش سریع</p>
              </div>
              <div class="stat-tile rounded-[15px] border border-white/10 bg-white/[0.025] p-3 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]">
                <div class="flex items-center gap-1.5 text-buy/90">
                  <span class="stat-ico"><AppIcon name="spark" :size="14" /></span>
                  <p class="text-[12px] font-extrabold text-ink">تجربه آسان</p>
                </div>
                <p class="mt-1 text-[9px] text-faint">رابط ساده و روان</p>
              </div>
              <div class="stat-tile rounded-[15px] border border-white/10 bg-white/[0.025] p-3 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]">
                <div class="flex items-center gap-1.5 text-ok/90">
                  <span class="stat-ico"><AppIcon name="shield" :size="14" /></span>
                  <p class="text-[12px] font-extrabold text-ink">امنیت و اعتماد</p>
                </div>
                <p class="mt-1 text-[9px] text-faint">کنترل چندلایه</p>
              </div>
              <div class="stat-tile rounded-[15px] border border-white/10 bg-white/[0.025] p-3 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]">
                <div class="flex items-center gap-1.5 text-brand/90">
                  <span class="stat-ico"><AppIcon name="scale" :size="14" /></span>
                  <p class="text-[12px] font-extrabold text-ink">قانون‌مندی</p>
                </div>
                <p class="mt-1 text-[9px] text-faint">شفافیت کامل</p>
              </div>
            </div>

            <div class="anim-fade mt-5 max-w-[560px]" style="animation-delay: 0.4s">
              <MarketPulse />
            </div>

            <div class="anim-fade mt-5 grid max-w-[560px] gap-2" style="animation-delay: 0.48s">
              <div class="trust-row flex items-center gap-3 rounded-[13px] border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 transition hover:border-white/15">
                <span class="grid size-8 shrink-0 place-items-center rounded-[10px] border border-buy/20 bg-buy/[0.06] text-buy">
                  <AppIcon name="users" :size="14" />
                </span>
                <div class="min-w-0">
                  <p class="text-[10.5px] font-bold text-ink">حساب‌های تجاری احرازشده</p>
                  <p class="text-[9px] text-faint">ورود امن با مالکیت شمارهٔ موبایل</p>
                </div>
                <AppIcon name="check" :size="13" class="ms-auto text-ok/80" />
              </div>
              <div class="trust-row flex items-center gap-3 rounded-[13px] border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5 transition hover:border-white/15">
                <span class="grid size-8 shrink-0 place-items-center rounded-[10px] border border-brand/20 bg-brand/[0.06] text-brand">
                  <AppIcon name="files" :size="14" />
                </span>
                <div class="min-w-0">
                  <p class="text-[10.5px] font-bold text-ink">مسیر قابل پیگیری برای هر درخواست</p>
                  <p class="text-[9px] text-faint">از ثبت تا تأیید و تسویه</p>
                </div>
                <AppIcon name="check" :size="13" class="ms-auto text-ok/80" />
              </div>
            </div>

            <div class="anim-fade mt-5 flex max-w-[560px] items-start gap-2.5 rounded-[14px] border border-brand/15 bg-brand/[0.035] px-3.5 py-3" style="animation-delay: 0.54s">
              <AppIcon name="info" :size="14" class="mt-0.5 shrink-0 text-brand/80" />
              <p class="text-[9.5px] leading-6 text-mute">
                برای ورود فقط به کد یکبارمصرف ۴ رقمی نیاز دارید. رمز عبور فعلاً در سامانه فعال نیست.
              </p>
            </div>
          </section>
        </div>
      </main>

      <!-- پانویس -->
      <footer class="anim-fade flex flex-col items-center gap-2 text-center" style="animation-delay: 0.3s">
        <div class="flex items-center gap-2 text-[9.5px] text-faint">
          <span>© ۱۴۰۵ نووکس</span>
          <span class="size-1 rounded-full bg-white/20" />
          <span>سریع، آسان، قابل اعتماد</span>
        </div>
        <div class="flex items-center gap-4 text-[9.5px] text-faint/80">
          <a href="#" class="transition hover:text-mute">قوانین و مقررات</a>
          <a href="#" class="transition hover:text-mute">حریم خصوصی</a>
          <a href="mailto:info@novex.app" class="transition hover:text-mute">پشتیبانی</a>
        </div>
      </footer>
    </div>
  </div>
</template>
