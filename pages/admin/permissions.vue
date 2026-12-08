<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Paginated, Permission } from '~/types/api'

definePageMeta({ middleware: ['auth', 'admin'], layout: 'app', title: 'مجوزهای سامانه' })

useHead({ title: 'مجوزهای سامانه | کامکس' })

const api = useApi()
const { faNum } = useFormat()

const searchInput = ref('')
const search = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

const { data, pending, error, refresh } = await useAsyncData(
  'admin-permissions',
  () =>
    api.request<Paginated<Permission>>('/permissions', {
      method: 'POST',
      body: {
        search: search.value,
        sorts: [{ field: 'name', direction: 'asc' }],
        per_page: 100,
        page: 1,
      },
    }),
  { watch: [search] },
)

watch(searchInput, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    search.value = value.trim()
  }, 380)
})

const items = computed(() => data.value?.items ?? [])

const groupMeta: Record<string, { label: string; icon: string; tone: string; description: string }> = {
  users: { label: 'مدیریت کاربران', icon: 'users', tone: 'text-buy bg-buy/10 border-buy/25', description: 'مشاهده، ساخت، ویرایش و حذف حساب‌های کاربری' },
  roles: { label: 'مدیریت نقش‌ها', icon: 'shield', tone: 'text-brand bg-brand/10 border-brand/25', description: 'تعریف نقش و تغییر مشخصات آن' },
  permissions: { label: 'مدیریت مجوزها', icon: 'key', tone: 'text-warn bg-warn/10 border-warn/25', description: 'مشاهده و تخصیص مجوز به نقش‌ها' },
  requests: { label: 'درخواست‌ها', icon: 'files', tone: 'text-sell bg-sell/10 border-sell/25', description: 'مشاهده و بررسی پرونده‌های ارزی' },
  currencies: { label: 'ارزها', icon: 'coins', tone: 'text-ok bg-ok/10 border-ok/25', description: 'مشاهده، ساخت و ویرایش ارزهای تجاری' },
}

function metaFor(name: string) {
  const key = name.split('.')[0] || 'other'
  return groupMeta[key] ?? { label: key, icon: 'key', tone: 'text-mute bg-white/[0.04] border-white/10', description: '' }
}

const groups = computed(() => {
  const map = new Map<string, Permission[]>()
  items.value.forEach((permission) => {
    const key = permission.name.split('.')[0] || 'other'
    const list = map.get(key) ?? []
    list.push(permission)
    map.set(key, list)
  })

  const order = ['users', 'roles', 'permissions', 'requests', 'currencies']
  return [...map.entries()]
    .sort(([a], [b]) => {
      const indexA = order.indexOf(a)
      const indexB = order.indexOf(b)
      return (indexA === -1 ? 99 : indexA) - (indexB === -1 ? 99 : indexB)
    })
    .map(([key, permissions]) => ({ key, permissions, meta: metaFor(key) }))
})

const groupCount = computed(() => groups.value.length)

function clearSearch() {
  searchInput.value = ''
  search.value = ''
}

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      eyebrow="مدیریت سامانه"
      title="مجوزهای سامانه"
      description="فهرست کامل کلیدهای دسترسی سامانه را مرور کنید. تخصیص مجوز به هر نقش از صفحهٔ نقش‌ها انجام می‌شود."
    >
      <template #actions>
        <NuxtLink to="/admin/roles" class="btn btn-primary h-10 text-[11.5px]">
          <AppIcon name="shield" :size="14" />
          مدیریت نقش‌ها
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="کل مجوزها" :value="data?.meta?.total ?? items.length" icon="key" tone="brand" hint="کلیدهای دسترسی تعریف‌شده" :delay="20" />
      <StatCard label="گروه‌های دسترسی" :value="groupCount" icon="grid" tone="buy" hint="دسته‌بندی عملکردی" :delay="60" />
      <StatCard label="مجوز مشاهده" :value="items.filter((item) => item.name.endsWith('.view')).length" icon="eye" tone="ok" hint="سطوح خواندن" :delay="100" />
      <StatCard label="مجوز تغییر" :value="items.filter((item) => !item.name.endsWith('.view')).length" icon="edit" tone="warn" hint="ایجاد، ویرایش و حذف" :delay="140" />
    </div>

    <section class="panel p-3.5 sm:p-4">
      <div class="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div class="field field-wrap flex h-11 flex-1 items-center gap-2 !px-3">
          <AppIcon name="search" :size="16" class="text-faint" />
          <input
            v-model="searchInput"
            type="search"
            class="h-full min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-faint"
            placeholder="جست‌وجو در نام یا عنوان مجوز…"
          >
          <button v-if="searchInput" type="button" class="grid size-6 place-items-center rounded-md text-faint hover:bg-white/5 hover:text-ink" aria-label="پاک کردن جست‌وجو" @click="clearSearch">
            <AppIcon name="close" :size="12" />
          </button>
        </div>

        <div class="flex items-center gap-2 rounded-[11px] border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
          <AppIcon name="info" :size="14" class="text-brand" />
          <p class="text-[9.5px] text-mute">مجوزها فقط از طریق نقش‌ها تخصیص می‌یابند.</p>
        </div>
      </div>
    </section>

    <div v-if="error" class="panel p-5">
      <EmptyState icon="alert" title="دریافت مجوزها ناموفق بود" :description="extractApiError(error)">
        <button type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="refresh()">تلاش دوباره</button>
      </EmptyState>
    </div>

    <div v-else-if="pending" class="space-y-3">
      <div v-for="index in 3" :key="index" class="skeleton h-[190px] rounded-[20px]" />
    </div>

    <div v-else-if="groups.length" class="grid gap-3 xl:grid-cols-2">
      <section
        v-for="(group, index) in groups"
        :key="group.key"
        class="panel overflow-hidden"
        :style="{ animation: 'rise .6s cubic-bezier(0.22,1,0.36,1) both', animationDelay: `${index * 55}ms` }"
      >
        <div class="flex items-start justify-between gap-3 border-b border-white/[0.06] bg-white/[0.015] px-4 py-3.5">
          <div class="flex items-start gap-2.5">
            <span class="grid size-9 shrink-0 place-items-center rounded-[11px] border" :class="group.meta.tone">
              <AppIcon :name="group.meta.icon" :size="16" />
            </span>
            <div>
              <p class="text-[12px] font-extrabold text-ink">{{ group.meta.label }}</p>
              <p class="mt-0.5 text-[9px] leading-5 text-faint">{{ group.meta.description }}</p>
            </div>
          </div>
          <span class="num shrink-0 rounded-full border border-white/10 bg-white/[0.03] px-2 py-1 text-[9px] font-bold text-mute">
            {{ faNum(group.permissions.length) }}
          </span>
        </div>

        <div class="divide-y divide-white/[0.055]">
          <div v-for="permission in group.permissions" :key="permission.id" class="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-white/[0.02]">
            <div class="min-w-0">
              <p class="text-[11px] font-semibold text-ink">{{ permission.title }}</p>
              <p class="num mt-0.5 truncate text-[9px] text-faint">{{ permission.name }}</p>
            </div>
            <span class="shrink-0 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[8px] text-mute">
              {{ permission.name.endsWith('.view') ? 'خواندن' : 'نوشتن' }}
            </span>
          </div>
        </div>
      </section>
    </div>

    <div v-else class="panel">
      <EmptyState icon="key" :title="search ? 'مجوزی با این عبارت پیدا نشد' : 'مجوزی ثبت نشده'" :description="search ? 'عبارت جست‌وجو را تغییر دهید.' : 'مجوزهای پایه معمولاً همراه با راه‌اندازی سامانه ایجاد می‌شوند.'">
        <button v-if="search" type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="clearSearch">پاک کردن جست‌وجو</button>
      </EmptyState>
    </div>

    <section class="rounded-[20px] border border-brand/15 bg-[linear-gradient(120deg,rgba(98,249,252,0.06),rgba(10,11,14,0.35))] p-4">
      <div class="flex items-start gap-2.5">
        <span class="grid size-8 shrink-0 place-items-center rounded-[10px] border border-brand/25 bg-brand/10 text-brand">
          <AppIcon name="shield" :size="15" />
        </span>
        <div>
          <p class="text-[11px] font-bold text-ink">اصل کمترین دسترسی</p>
          <p class="mt-0.5 text-[10px] leading-6 text-mute">
            به هر نقش فقط مجوزهای لازم برای انجام وظایفش را بدهید. تغییر مجوزهای یک نقش بلافاصله روی همهٔ کاربران آن نقش اثر می‌گذارد.
          </p>
        </div>
      </div>
    </section>
  </div>
</template>
