<script setup lang="ts">
import type { AuthUser } from '~/composables/useAuth'

definePageMeta({ middleware: 'auth', layout: false })

useHead({ title: 'داشبورد | کامکس' })

const { user, logout } = useAuth()
const requestFetch = useRequestFetch()

if (!user.value) {
  const { data } = await useAsyncData('auth:me', () =>
    requestFetch<{ user: AuthUser }>('/api/auth/me').catch(() => null),
  )

  if (data.value?.user) {
    user.value = data.value.user
  } else {
    await navigateTo('/login')
  }
}

const fa = (value: string) => value.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]!)

const nextSteps = [
  'ثبت درخواست خرید و فروش ارز تجاری',
  'مشاهدهٔ بازار و نرخ‌های لحظه‌ای',
  'پیگیری وضعیت درخواست‌ها و اسناد',
]
</script>

<template>
  <div class="relative min-h-svh overflow-hidden bg-bg">
    <AuthBackdrop />

    <div class="relative z-10 mx-auto flex min-h-svh w-full max-w-[1100px] flex-col px-5 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <header class="anim-rise flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <BrandMark :size="34" />
          <span class="wordmark text-[20px] font-extrabold leading-none">کامکس</span>
        </div>

        <div class="flex items-center gap-2">
          <span class="hidden text-[11.5px] text-mute sm:block">
            <span class="num">{{ fa(user?.phone ?? '') }}</span>
          </span>
          <button type="button" class="btn btn-ghost btn-sm h-10 text-[12px]" @click="logout">
            خروج
          </button>
        </div>
      </header>

      <main class="flex flex-1 flex-col items-center justify-center py-12">
        <div class="w-full max-w-[640px]">
          <div class="anim-rise mb-6 flex flex-col items-center text-center" style="animation-delay: 0.08s">
            <span class="eyebrow">داشبورد</span>
            <h1 class="mt-2 text-[26px] font-extrabold leading-9 text-ink">خوش آمدید، {{ user?.name }}</h1>
            <p class="mt-2 max-w-[40ch] text-[13px] leading-7 text-mute">
              احراز هویت با موفقیت انجام شد. این صفحه پایهٔ داشبورد است و در گام بعدی با ماژول‌های واقعی تکمیل می‌شود.
            </p>
          </div>

          <section class="glass-card anim-rise" style="animation-delay: 0.16s">
            <div class="relative z-10 p-6 sm:p-8">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="text-[12px] font-semibold text-mute">وضعیت حساب</p>
                  <p class="mt-1 text-[17px] font-extrabold text-ink">فعال — احراز هویت‌شده</p>
                </div>
                <span class="chip border-ok/30 text-ok">
                  <span class="size-1.5 rounded-full bg-ok shadow-[0_0_8px_#46d993]" />
                  آنلاین
                </span>
              </div>

              <div v-if="user?.roles?.length" class="mt-3 flex flex-wrap gap-1.5">
                <span v-for="role in user.roles" :key="role" class="chip !h-[22px] !px-2.5 text-[10px]">
                  {{ role }}
                </span>
              </div>

              <div class="my-6 hairline" />

              <p class="text-[12px] font-semibold text-mute">گام‌های بعدی</p>
              <ul class="mt-3 space-y-2.5">
                <li
                  v-for="(step, index) in nextSteps"
                  :key="step"
                  class="flex items-center gap-3 rounded-[14px] border border-white/10 bg-well/70 px-4 py-3 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-brand/[0.04]"
                >
                  <span class="grid size-6 shrink-0 place-items-center rounded-full border border-brand/30 bg-brand/10 text-[11px] font-bold text-brand num">
                    {{ fa(String(index + 1)) }}
                  </span>
                  <span class="text-[12.5px] text-ink/90">{{ step }}</span>
                </li>
              </ul>

              <button type="button" class="btn btn-primary mt-6 w-full" @click="logout">
                بازگشت به صفحهٔ ورود
              </button>
            </div>
          </section>
        </div>
      </main>

      <footer class="text-center text-[10.5px] text-faint">
        © ۱۴۰۵ کامکس — بازار عرضه و تقاضای ارز تجاری
      </footer>
    </div>
  </div>
</template>
