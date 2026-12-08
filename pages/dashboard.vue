<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  Currency,
  CurrencyRequest,
  CustomerDashboard,
  Paginated,
  StaffDashboard,
} from '~/types/api'

definePageMeta({ middleware: 'auth', layout: 'app', title: 'داشبورد' })

useHead({ title: 'داشبورد | کامکس' })

const api = useApi()
const { user } = useAuth()
const { isStaff, isAdmin, hasCustomerRole, displayName, primaryRole } = useSession()
const { faNum, roleLabel } = useFormat()

const composerOpen = ref(false)

const staffMode = isStaff.value

const { data, pending, error, refresh } = await useAsyncData(`dashboard:${staffMode ? 'staff' : 'customer'}`, async () => {
  const currenciesPromise = api
    .request<Paginated<Currency>>('/currencies', {
      method: 'POST',
      body: { per_page: 100, sorts: [{ field: 'sort_order', direction: 'asc' }] },
    })
    .catch(() => ({ items: [] } as unknown as Paginated<Currency>))

  if (staffMode) {
    const [summary, list, currencies] = await Promise.all([
      api.request<StaffDashboard>('/staff/requests/dashboard'),
      api.request<Paginated<CurrencyRequest>>('/staff/requests', {
        method: 'POST',
        body: { per_page: 6, page: 1, sorts: [{ field: 'created_at', direction: 'desc' }] },
      }),
      currenciesPromise,
    ])

    return {
      mode: 'staff' as const,
      counts: summary.status_counts ?? {},
      requests: list.items ?? [],
      total: list.meta?.total ?? 0,
      currencies: currencies.items ?? [],
    }
  }

  const [summary, list, currencies] = await Promise.all([
    api.request<CustomerDashboard>('/customer/dashboard'),
    api
      .request<Paginated<CurrencyRequest>>('/requests', {
        method: 'POST',
        body: { per_page: 1, page: 1, sorts: [{ field: 'created_at', direction: 'desc' }] },
      })
      .catch(() => null),
    currenciesPromise,
  ])

  return {
    mode: 'customer' as const,
    counts: {},
    pendingCount: summary.pending_count ?? 0,
    pendingRequests: summary.pending_requests ?? [],
    requests: summary.latest_requests ?? [],
    total: list?.meta?.total ?? summary.latest_requests?.length ?? 0,
    currencies: currencies.items ?? [],
  }
})

const activeCurrencies = computed(() => (data.value?.currencies ?? []).filter((item) => item.is_active))
const pendingCount = computed(() => {
  if (!data.value) return 0
  if (data.value.mode === 'staff') return data.value.counts.pending ?? 0
  return data.value.pendingCount ?? 0
})
const approvedCount = computed(() => (data.value?.mode === 'staff' ? data.value.counts.approved ?? 0 : 0))
const rejectedCount = computed(() => (data.value?.mode === 'staff' ? data.value.counts.rejected ?? 0 : 0))
const closedCount = computed(() => (data.value?.mode === 'staff' ? data.value.counts.closed ?? 0 : 0))

const greeting = computed(() => {
  const name = displayName.value
  return `سلام، ${name}`
})

const roleText = computed(() => roleLabel(primaryRole.value))

const quickActions = computed(() => {
  if (isAdmin.value) {
    return [
      { label: 'صف درخواست‌ها', desc: `${faNum(pendingCount.value)} پرونده در انتظار`, icon: 'shield', to: '/staff/requests', tone: 'brand' },
      { label: 'مدیریت کاربران', desc: 'کاربران و دسترسی‌ها', icon: 'users', to: '/admin/users', tone: 'buy' },
      { label: 'ارزهای فعال', desc: `${faNum(activeCurrencies.value.length)} ارز`, icon: 'coins', to: '/admin/currencies', tone: 'sell' },
    ]
  }

  if (isStaff.value) {
    return [
      { label: 'صف درخواست‌ها', desc: `${faNum(pendingCount.value)} پرونده در انتظار`, icon: 'shield', to: '/staff/requests', tone: 'brand' },
      ...(hasCustomerRole.value
        ? [{ label: 'درخواست‌های من', desc: 'پیگیری پرونده‌ها', icon: 'files', to: '/requests', tone: 'buy' }]
        : []),
      { label: 'پروفایل', desc: 'اطلاعات حساب', icon: 'user', to: '/profile', tone: 'sell' },
    ]
  }

  return [
    { label: 'ثبت درخواست جدید', desc: 'عرضه یا تقاضای ارز', icon: 'plus', action: 'composer', tone: 'brand' },
    { label: 'درخواست‌های من', desc: 'پیگیری وضعیت', icon: 'files', to: '/requests', tone: 'buy' },
    { label: 'پروفایل', desc: 'تکمیل اطلاعات', icon: 'user', to: '/profile', tone: 'sell' },
  ]
})

const toneClass: Record<string, string> = {
  brand: 'border-brand/20 bg-brand/[0.06] text-brand',
  buy: 'border-buy/20 bg-buy/[0.06] text-buy',
  sell: 'border-sell/20 bg-sell/[0.06] text-sell',
}

function currencyImage(currency: Currency): string | null {
  if (!currency.image) return null
  if (typeof currency.image === 'string') return currency.image
  return currency.image.url || null
}

function onCreated() {
  refresh()
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      eyebrow="داشبورد"
      :title="greeting"
      :description="staffMode ? 'خلاصهٔ پرونده‌های در انتظار بررسی و فعالیت میز کارشناسی.' : 'وضعیت درخواست‌ها، ارزهای فعال و مسیر پیش روی حساب شما در یک نگاه.'"
    >
      <template #actions>
        <button type="button" class="btn btn-ghost h-10 text-[11.5px]" :disabled="pending" @click="refresh()">
          <AppIcon name="refresh" :size="14" :class="pending ? 'animate-spin' : ''" />
          به‌روزرسانی
        </button>
        <button v-if="!staffMode" type="button" class="btn btn-primary btn-shine relative h-10 text-[11.5px]" @click="composerOpen = true">
          <AppIcon name="plus" :size="15" />
          درخواست جدید
        </button>
      </template>
    </PageHeader>

    <div v-if="error" class="panel p-5">
      <div class="flex flex-col items-center py-8 text-center">
        <span class="grid size-12 place-items-center rounded-full border border-bad/25 bg-bad/10 text-bad">
          <AppIcon name="alert" :size="22" />
        </span>
        <p class="mt-3 text-[13px] font-bold text-ink">دریافت اطلاعات داشبورد ناموفق بود</p>
        <p class="mt-1 text-[11px] text-mute">{{ extractApiError(error) }}</p>
        <button type="button" class="btn btn-ghost mt-4 h-10 text-[11.5px]" @click="refresh()">تلاش دوباره</button>
      </div>
    </div>

    <template v-else>
      <section class="glass-card anim-rise relative overflow-hidden">
        <div class="pointer-events-none absolute inset-0">
          <div class="dot-grid absolute inset-0 opacity-40 [mask-image:radial-gradient(70%_100%_at_20%_30%,#000,transparent)]" />
          <div class="absolute -start-14 -top-20 size-64 rounded-full bg-brand/[0.09] blur-3xl" />
          <div class="absolute -bottom-24 end-10 size-64 rounded-full bg-sell/[0.06] blur-3xl" />
        </div>

        <div class="relative z-10 grid items-center gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_240px] lg:p-8">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="chip border-brand/25 text-brand">
                <span class="live-dot" />
                {{ staffMode ? 'میز کارشناسی' : 'درگاه ارز تجاری' }}
              </span>
              <span class="chip">{{ roleText }}</span>
            </div>

            <h2 class="mt-3 max-w-[24ch] text-[23px] font-extrabold leading-[1.55] text-ink sm:text-[29px]">
              <template v-if="staffMode">
                پرونده‌های در انتظار،
                <span class="headline-gradient">آمادهٔ اقدام شماست</span>
              </template>
              <template v-else>
                ارز تجاری خود را
                <span class="headline-gradient">شفاف و قابل پیگیری</span>
                ثبت کنید
              </template>
            </h2>

            <p class="mt-2 max-w-[54ch] text-[11.5px] leading-7 text-mute">
              <template v-if="staffMode">
                درخواست‌های مشتریان را بررسی کنید، نرخ نهایی را ثبت کنید و مسیر پرونده را تا تسویه پیش ببرید.
              </template>
              <template v-else>
                ثبت درخواست عرضه یا تقاضا کمتر از یک دقیقه زمان می‌برد و وضعیت آن را در هر لحظه می‌توانید پیگیری کنید.
              </template>
            </p>

            <div class="mt-4 flex flex-wrap items-center gap-2">
              <button
                v-if="!staffMode"
                type="button"
                class="btn btn-primary btn-shine h-10 text-[11.5px]"
                @click="composerOpen = true"
              >
                <AppIcon name="plus" :size="15" />
                ثبت درخواست
              </button>
              <NuxtLink
                :to="staffMode ? '/staff/requests' : '/requests'"
                class="btn btn-ghost h-10 text-[11.5px]"
              >
                {{ staffMode ? 'ورود به صف بررسی' : 'مشاهدهٔ درخواست‌ها' }}
                <AppIcon name="arrow-left" :size="14" />
              </NuxtLink>

              <span class="ms-1 hidden items-center gap-1.5 text-[10px] text-faint sm:flex">
                <span class="live-dot" />
                {{ staffMode ? `${faNum(pendingCount)} پرونده در انتظار` : `${faNum(activeCurrencies.length)} ارز فعال` }}
              </span>
            </div>
          </div>

          <div class="relative mx-auto hidden h-[206px] w-[206px] shrink-0 sm:block">
            <div class="absolute inset-0 rounded-full border border-brand/10" />
            <div class="absolute inset-4 rounded-full border border-dashed border-brand/20" style="animation: orbit 30s linear infinite" />
            <div class="absolute inset-9 rounded-full border border-white/[0.07]" />
            <div class="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(98,249,252,0.09),transparent_66%)]" />

            <div class="absolute inset-[58px] grid place-items-center rounded-full border border-brand/25 bg-[#0a0d10]/85 shadow-[0_0_60px_-10px_rgba(98,249,252,0.35)]">
              <BrandMark :size="62" animated />
            </div>

            <span class="absolute -top-1 start-2 inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0b0d10]/90 px-2.5 py-1.5 text-[9px] font-semibold text-mute anim-float" style="animation-delay: 0.4s">
              <AppIcon name="file" :size="11" class="text-brand" />
              ثبت درخواست
            </span>
            <span class="absolute top-1/2 -end-2 inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0b0d10]/90 px-2.5 py-1.5 text-[9px] font-semibold text-mute anim-float" style="animation-delay: 1.1s">
              <AppIcon name="shield" :size="11" class="text-ok" />
              بررسی کارشناس
            </span>
            <span class="absolute -bottom-1 start-8 inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#0b0d10]/90 px-2.5 py-1.5 text-[9px] font-semibold text-mute anim-float" style="animation-delay: 1.8s">
              <AppIcon name="check" :size="11" class="text-sell" />
              تسویهٔ نهایی
            </span>
          </div>
        </div>
      </section>

      <div v-if="pending" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div v-for="index in 4" :key="index" class="skeleton h-[116px] rounded-[20px]" />
      </div>

      <div v-else class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <template v-if="staffMode">
          <StatCard label="در انتظار بررسی" :value="pendingCount" icon="clock" tone="warn" hint="نیازمند اقدام کارشناس" :delay="20" />
          <StatCard label="تأییدشده" :value="approvedCount" icon="check" tone="ok" hint="آمادهٔ تسویه" :delay="60" />
          <StatCard label="ردشده" :value="rejectedCount" icon="close" tone="bad" hint="پرونده‌های بسته‌نشده" :delay="100" />
          <StatCard label="کل پرونده‌ها" :value="data?.total ?? 0" icon="files" tone="brand" hint="در صف و تاریخچه" :delay="140" />
        </template>

        <template v-else>
          <StatCard label="در انتظار بررسی" :value="pendingCount" icon="clock" tone="warn" hint="در صف کارشناسان" :delay="20" />
          <StatCard label="کل درخواست‌ها" :value="data?.total ?? 0" icon="files" tone="brand" hint="از ابتدای فعالیت" :delay="60" />
          <StatCard label="ارزهای فعال" :value="activeCurrencies.length" icon="coins" tone="sell" hint="قابل انتخاب در ثبت درخواست" :delay="100" />
          <StatCard
            label="وضعیت پروفایل"
            :value="user?.profileCompleted ? 'تکمیل' : 'ناقص'"
            icon="user"
            :tone="user?.profileCompleted ? 'ok' : 'warn'"
            :hint="user?.profileCompleted ? 'اطلاعات حساب کامل است' : 'برای تسریع بررسی تکمیل کنید'"
            :delay="140"
          />
        </template>
      </div>

      <div
        v-if="!staffMode && !user?.profileCompleted"
        class="panel anim-rise flex flex-col items-start justify-between gap-3 !border-brand/20 bg-[linear-gradient(120deg,rgba(98,249,252,0.07),rgba(10,11,14,0.7))] p-4 sm:flex-row sm:items-center"
      >
        <div class="flex items-start gap-3">
          <span class="grid size-9 shrink-0 place-items-center rounded-[11px] border border-brand/25 bg-brand/10 text-brand">
            <AppIcon name="spark" :size="17" />
          </span>
          <div>
            <p class="text-[12px] font-bold text-ink">پروفایل شما کامل نیست</p>
            <p class="mt-0.5 text-[10.5px] text-mute">با تکمیل نام و نام شرکت، بررسی درخواست‌ها سریع‌تر انجام می‌شود.</p>
          </div>
        </div>
        <NuxtLink to="/profile" class="btn btn-ghost h-9 shrink-0 text-[10.5px]">
          تکمیل پروفایل
          <AppIcon name="arrow-left" :size="13" />
        </NuxtLink>
      </div>

      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <section class="panel overflow-hidden">
          <div class="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3.5 sm:px-5">
            <div class="flex items-center gap-2">
              <span class="grid size-7 place-items-center rounded-[9px] border border-white/10 bg-white/[0.03] text-mute">
                <AppIcon name="files" :size="14" />
              </span>
              <div>
                <p class="text-[12px] font-bold text-ink">{{ staffMode ? 'آخرین پرونده‌های دریافتی' : 'آخرین درخواست‌ها' }}</p>
                <p class="text-[9.5px] text-faint">{{ staffMode ? 'بر اساس زمان ثبت' : 'وضعیت لحظه‌ای درخواست‌های شما' }}</p>
              </div>
            </div>
            <NuxtLink :to="staffMode ? '/staff/requests' : '/requests'" class="text-[10.5px] font-semibold text-brand/80 transition hover:text-brand">
              مشاهده همه
            </NuxtLink>
          </div>

          <div v-if="data?.requests?.length" class="space-y-2.5 p-3 sm:p-4">
            <RequestCard
              v-for="(request, index) in data.requests"
              :key="request.id"
              :request="request"
              :staff="staffMode"
              :to="staffMode ? `/staff/requests?open=${request.id}` : `/requests/${request.id}`"
              :delay="index * 55"
            />
          </div>

          <EmptyState
            v-else
            icon="files"
            :title="staffMode ? 'پرونده‌ای در صف نیست' : 'هنوز درخواستی ثبت نکرده‌اید'"
            :description="staffMode ? 'با ثبت درخواست جدید توسط مشتریان، پرونده‌ها در این بخش نمایش داده می‌شوند.' : 'اولین درخواست عرضه یا تقاضای ارز تجاری خود را ثبت کنید.'"
            compact
          >
            <button v-if="!staffMode" type="button" class="btn btn-primary h-9 text-[10.5px]" @click="composerOpen = true">
              <AppIcon name="plus" :size="14" />
              ثبت اولین درخواست
            </button>
            <NuxtLink v-else to="/staff/requests" class="btn btn-ghost h-9 text-[10.5px]">ورود به صف بررسی</NuxtLink>
          </EmptyState>
        </section>

        <div class="space-y-4">
          <section class="panel p-4 sm:p-5">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="grid size-7 place-items-center rounded-[9px] border border-white/10 bg-white/[0.03] text-mute">
                  <AppIcon name="coins" :size="14" />
                </span>
                <p class="text-[12px] font-bold text-ink">ارزهای فعال</p>
              </div>
              <NuxtLink v-if="isAdmin" to="/admin/currencies" class="text-[10px] font-semibold text-brand/80 hover:text-brand">مدیریت</NuxtLink>
            </div>

            <div v-if="activeCurrencies.length" class="mt-3 space-y-1.5">
              <div
                v-for="currency in activeCurrencies.slice(0, 5)"
                :key="currency.id"
                class="flex items-center justify-between rounded-[11px] border border-white/[0.06] bg-white/[0.02] px-3 py-2"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <span class="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full border border-white/10 bg-brand/[0.06] text-[8.5px] font-extrabold text-brand">
                    <img v-if="currencyImage(currency)" :src="currencyImage(currency)!" :alt="currency.name" class="h-full w-full object-cover">
                    <template v-else>{{ currency.code }}</template>
                  </span>
                  <div class="min-w-0">
                    <p class="truncate text-[10.5px] font-semibold text-ink">{{ currency.name }}</p>
                    <p class="text-[8.5px] text-faint">{{ currency.code }}</p>
                  </div>
                </div>
                <span class="flex items-center gap-1 text-[8.5px] text-ok">
                  <span class="size-1 rounded-full bg-ok shadow-[0_0_6px_#46d993]" />
                  فعال
                </span>
              </div>
            </div>
            <p v-else class="mt-3 rounded-[10px] border border-dashed border-white/10 px-3 py-4 text-center text-[10px] text-faint">
              ارز فعالی ثبت نشده است.
            </p>
          </section>

          <section class="panel p-4 sm:p-5">
            <p class="text-[12px] font-bold text-ink">دسترسی سریع</p>
            <div class="mt-3 grid gap-2">
              <template v-for="action in quickActions" :key="action.label">
                <button
                  v-if="action.action === 'composer'"
                  type="button"
                  class="group flex items-center gap-2.5 rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-2.5 text-start transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-white/[0.04]"
                  @click="composerOpen = true"
                >
                  <span class="grid size-8 shrink-0 place-items-center rounded-[10px] border" :class="toneClass[action.tone]">
                    <AppIcon :name="action.icon" :size="14" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-[10.5px] font-bold text-ink">{{ action.label }}</span>
                    <span class="block truncate text-[9px] text-faint">{{ action.desc }}</span>
                  </span>
                  <AppIcon name="chevron-left" :size="12" class="text-faint transition group-hover:text-ink" />
                </button>

                <NuxtLink
                  v-else
                  :to="action.to!"
                  class="group flex items-center gap-2.5 rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-2.5 text-start transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-white/[0.04]"
                >
                  <span class="grid size-8 shrink-0 place-items-center rounded-[10px] border" :class="toneClass[action.tone]">
                    <AppIcon :name="action.icon" :size="14" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-[10.5px] font-bold text-ink">{{ action.label }}</span>
                    <span class="block truncate text-[9px] text-faint">{{ action.desc }}</span>
                  </span>
                  <AppIcon name="chevron-left" :size="12" class="text-faint transition group-hover:text-ink" />
                </NuxtLink>
              </template>
            </div>
          </section>

          <section class="rounded-[20px] border border-white/[0.07] bg-[linear-gradient(150deg,rgba(20,23,27,0.7),rgba(10,11,14,0.4))] p-4">
            <div class="flex items-center gap-2 text-mute">
              <AppIcon name="shield" :size="14" class="text-ok" />
              <p class="text-[10px] font-bold">آخرین ورود امن</p>
            </div>
            <p class="num mt-1.5 text-[10.5px] text-ink/90">{{ user?.phone }}</p>
            <p class="mt-0.5 text-[9px] text-faint">نشست شما با رمزنگاری کامل محافظت می‌شود.</p>
          </section>
        </div>
      </div>
    </template>

    <RequestComposer :open="composerOpen" @close="composerOpen = false" @created="onCreated" />
  </div>
</template>
