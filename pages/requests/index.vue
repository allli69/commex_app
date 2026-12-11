<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { CurrencyRequest, Paginated } from '~/types/api'

definePageMeta({ middleware: ['auth', 'customer'], layout: 'app', title: 'درخواست‌های من' })

useHead({ title: 'درخواست‌های من | نووکس' })

const api = useApi()
const route = useRoute()
const router = useRouter()
const { faNum } = useFormat()

const composerOpen = ref(false)
const searchInput = ref('')
const search = ref('')
const status = ref('')
const type = ref('')
const page = ref(1)
let searchTimer: ReturnType<typeof setTimeout> | null = null

const statusOptions = [
  { value: '', label: 'همه وضعیت‌ها' },
  { value: 'pending', label: 'در انتظار' },
  { value: 'approved', label: 'تأییدشده' },
  { value: 'rejected', label: 'ردشده' },
  { value: 'closed', label: 'بسته‌شده' },
]

const typeOptions = [
  { value: '', label: 'همه انواع' },
  { value: 'supply', label: 'عرضه' },
  { value: 'demand', label: 'تقاضا' },
]

const filters = computed(() => {
  const items: Array<{ field: string; operator: string; value: string }> = []
  if (status.value) items.push({ field: 'status', operator: 'eq', value: status.value })
  if (type.value) items.push({ field: 'type', operator: 'eq', value: type.value })
  return items
})

const hasFilter = computed(() => Boolean(search.value || status.value || type.value))

const { data, pending, error, refresh } = await useAsyncData(
  'customer-requests',
  () =>
    api.request<Paginated<CurrencyRequest>>('/requests', {
      method: 'POST',
      body: {
        filters: filters.value,
        search: search.value,
        sorts: [{ field: 'created_at', direction: 'desc' }],
        per_page: 10,
        page: page.value,
      },
    }),
  { watch: [page, status, type, search] },
)

watch(searchInput, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    search.value = value.trim()
    page.value = 1
  }, 420)
})

watch([status, type], () => {
  page.value = 1
})

watch(
  () => route.query.new,
  (value) => {
    if (value) {
      composerOpen.value = true
      router.replace({ path: '/requests' })
    }
  },
  { immediate: true },
)

function clearFilters() {
  searchInput.value = ''
  search.value = ''
  status.value = ''
  type.value = ''
  page.value = 1
}

function changePage(next: number) {
  page.value = next
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function onCreated() {
  page.value = 1
  refresh()
}

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      eyebrow="درخواست‌ها"
      title="درخواست‌های ارز تجاری"
      description="همهٔ درخواست‌های عرضه و تقاضای خود را جست‌وجو، فیلتر و پیگیری کنید."
    >
      <template #actions>
        <button type="button" class="btn btn-primary btn-shine h-10 text-[11.5px]" @click="composerOpen = true">
          <AppIcon name="plus" :size="15" />
          درخواست جدید
        </button>
      </template>
    </PageHeader>

    <section class="panel p-3.5 sm:p-4">
      <div class="flex flex-col gap-3">
        <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div class="field field-wrap flex h-11 flex-1 items-center gap-2 !px-3">
            <AppIcon name="search" :size="16" class="text-faint" />
            <input
              v-model="searchInput"
              type="search"
              class="h-full min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-faint"
              placeholder="جست‌وجو در کد پیگیری، ارز یا توضیحات…"
            >
            <button
              v-if="searchInput"
              type="button"
              class="grid size-6 place-items-center rounded-md text-faint transition hover:bg-white/5 hover:text-ink"
              aria-label="پاک کردن جست‌وجو"
              @click="searchInput = ''"
            >
              <AppIcon name="close" :size="12" />
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <FilterPill
              v-for="option in typeOptions"
              :key="option.value"
              :active="type === option.value"
              :label="option.label"
              :tone="option.value === 'supply' ? 'sell' : option.value === 'demand' ? 'buy' : 'brand'"
              @click="type = option.value"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap gap-1.5">
            <FilterPill
              v-for="option in statusOptions"
              :key="option.value"
              :active="status === option.value"
              :label="option.label"
              :tone="option.value === 'pending' ? 'warn' : option.value === 'approved' ? 'ok' : option.value === 'rejected' ? 'bad' : option.value === 'closed' ? 'mute' : 'brand'"
              @click="status = option.value"
            />
          </div>

          <div class="flex items-center gap-2">
            <span v-if="data?.meta" class="text-[10px] text-faint">
              <span class="num">{{ faNum(data.meta.total) }}</span> درخواست
            </span>
            <button
              v-if="hasFilter"
              type="button"
              class="text-[10px] font-semibold text-brand/80 transition hover:text-brand"
              @click="clearFilters"
            >
              پاک کردن فیلترها
            </button>
          </div>
        </div>
      </div>
    </section>

    <div v-if="error" class="panel p-5">
      <div class="flex flex-col items-center py-8 text-center">
        <span class="grid size-12 place-items-center rounded-full border border-bad/25 bg-bad/10 text-bad">
          <AppIcon name="alert" :size="22" />
        </span>
        <p class="mt-3 text-[13px] font-bold text-ink">دریافت درخواست‌ها ناموفق بود</p>
        <p class="mt-1 text-[11px] text-mute">{{ extractApiError(error) }}</p>
        <button type="button" class="btn btn-ghost mt-4 h-10 text-[11.5px]" @click="refresh()">تلاش دوباره</button>
      </div>
    </div>

    <div v-else-if="pending" class="grid gap-3 md:grid-cols-2">
      <div v-for="index in 4" :key="index" class="skeleton h-[124px] rounded-[20px]" />
    </div>

    <template v-else>
      <div v-if="data?.items?.length" class="grid gap-3 md:grid-cols-2">
        <RequestCard
          v-for="(request, index) in data.items"
          :key="request.id"
          :request="request"
          :to="`/requests/${request.id}`"
          :delay="index * 50"
        />
      </div>

      <div v-else class="panel">
        <EmptyState
          icon="files"
          :title="hasFilter ? 'درخواستی با این فیلترها پیدا نشد' : 'هنوز درخواستی ثبت نکرده‌اید'"
          :description="hasFilter ? 'عبارت جست‌وجو یا فیلترها را تغییر دهید و دوباره تلاش کنید.' : 'اولین درخواست عرضه یا تقاضای ارز تجاری خود را در چند گام ثبت کنید.'"
        >
          <button v-if="hasFilter" type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="clearFilters">
            پاک کردن فیلترها
          </button>
          <button v-else type="button" class="btn btn-primary h-9 text-[10.5px]" @click="composerOpen = true">
            <AppIcon name="plus" :size="14" />
            ثبت اولین درخواست
          </button>
        </EmptyState>
      </div>

      <section v-if="data?.items?.length" class="panel overflow-hidden">
        <PaginationBar :meta="data.meta" :pending="pending" @change="changePage" />
      </section>
    </template>

    <RequestComposer :open="composerOpen" @close="composerOpen = false" @created="onCreated" />
  </div>
</template>
