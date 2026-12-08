<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { Currency, CurrencyRequest, Paginated, StaffDashboard } from '~/types/api'

definePageMeta({ middleware: ['auth', 'staff'], layout: 'app', title: 'صف درخواست‌ها' })

useHead({ title: 'صف درخواست‌ها | کامکس' })

type ActionMode = 'approve' | 'reject' | 'close' | 'reopen'

const api = useApi()
const route = useRoute()
const router = useRouter()
const toast = useToast()
const { isAdmin } = useSession()
const { faNum, formatAmount, formatDate, formatRate } = useFormat()

const status = ref('pending')
const type = ref('')
const currencyId = ref('')
const dateFrom = ref('')
const dateTo = ref('')
const searchInput = ref('')
const search = ref('')
const page = ref(1)
let searchTimer: ReturnType<typeof setTimeout> | null = null

const statusOptions = [
  { value: '', label: 'همه' },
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

const { data: summary, refresh: refreshSummary } = await useAsyncData('staff-summary', () =>
  api.request<StaffDashboard>('/staff/requests/dashboard'),
)

const { data: currencyList } = await useAsyncData('staff-currencies', () =>
  api
    .request<Paginated<Currency>>('/currencies', { method: 'POST', body: { per_page: 100 } })
    .catch(() => ({ items: [] } as unknown as Paginated<Currency>)),
)

const statusCounts = computed(() => summary.value?.status_counts ?? {})
const currencyItems = computed(() => currencyList.value?.items ?? [])

const filters = computed(() => {
  const items: Array<{ field: string; operator: string; value: string | number }> = []
  if (status.value) items.push({ field: 'status', operator: 'eq', value: status.value })
  if (type.value) items.push({ field: 'type', operator: 'eq', value: type.value })
  if (currencyId.value) items.push({ field: 'currency_id', operator: 'eq', value: Number(currencyId.value) })
  return items
})

const hasFilter = computed(
  () => Boolean(status.value !== 'pending' || type.value || currencyId.value || dateFrom.value || dateTo.value || search.value),
)

const { data: list, pending, error, refresh: refreshList } = await useAsyncData(
  'staff-requests',
  () =>
    api.request<Paginated<CurrencyRequest>>('/staff/requests', {
      method: 'POST',
      body: {
        filters: filters.value,
        date_from: dateFrom.value || undefined,
        date_to: dateTo.value || undefined,
        search: search.value,
        sorts: [{ field: 'created_at', direction: 'desc' }],
        per_page: 10,
        page: page.value,
      },
    }),
  { watch: [page, status, type, currencyId, dateFrom, dateTo, search] },
)

watch(searchInput, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    search.value = value.trim()
    page.value = 1
  }, 420)
})

watch([status, type, currencyId, dateFrom, dateTo], () => {
  page.value = 1
})

const detailOpen = ref(false)
const detailLoading = ref(false)
const detailError = ref('')
const detail = ref<CurrencyRequest | null>(null)
const selectedId = ref<number | null>(null)

const actionOpen = ref(false)
const actionMode = ref<ActionMode>('approve')
const actionPending = ref(false)

function customerName(request: CurrencyRequest) {
  return request.customer?.name || request.customer?.company_name || 'بدون نام'
}

async function openDetail(id: number) {
  selectedId.value = id
  detailOpen.value = true
  detailLoading.value = true
  detailError.value = ''
  detail.value = null

  try {
    detail.value = await api.request<CurrencyRequest>(`/staff/requests/${id}`)
  } catch (err) {
    detailError.value = extractApiError(err, 'دریافت جزئیات پرونده ناموفق بود.')
    toast.error('دریافت جزئیات ناموفق بود', detailError.value)
  } finally {
    detailLoading.value = false
  }
}

function closeDetail() {
  detailOpen.value = false
}

function openAction(mode: ActionMode) {
  if (!detail.value) return
  actionMode.value = mode
  actionOpen.value = true
}

async function confirmAction(payload: { rate?: string; description?: string; rejection_reason?: string }) {
  if (!selectedId.value || actionPending.value) return
  actionPending.value = true

  const mode = actionMode.value

  try {
    await api.request<CurrencyRequest>(`/staff/requests/${selectedId.value}/${mode}`, {
      method: 'POST',
      body: payload,
    })

    const messages: Record<ActionMode, string> = {
      approve: 'درخواست تأیید و نرخ ثبت شد.',
      reject: 'درخواست رد شد و دلیل برای مشتری ثبت گردید.',
      close: 'پرونده با موفقیت بسته شد.',
      reopen: 'پرونده برای بررسی مجدد بازگشایی شد.',
    }

    toast.success('وضعیت پرونده به‌روزرسانی شد', messages[mode])
    actionOpen.value = false

    await Promise.all([refreshList(), refreshSummary()])

    if (selectedId.value) await openDetail(selectedId.value)
  } catch (err) {
    toast.error('ثبت اقدام ناموفق بود', extractApiError(err))
  } finally {
    actionPending.value = false
  }
}

function clearFilters() {
  status.value = ''
  type.value = ''
  currencyId.value = ''
  dateFrom.value = ''
  dateTo.value = ''
  searchInput.value = ''
  search.value = ''
  page.value = 1
}

async function refreshAll() {
  await Promise.all([refreshList(), refreshSummary()])
}

function changePage(next: number) {
  page.value = next
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

watch(
  () => route.query.open,
  (value) => {
    if (!value) return
    const id = Number(value)
    if (Number.isFinite(id) && id > 0) openDetail(id)
    router.replace({ path: '/staff/requests' })
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      eyebrow="میز کارشناسی"
      title="صف بررسی درخواست‌ها"
      description="پرونده‌های ارزی مشتریان را بررسی کنید، نرخ نهایی را ثبت کنید و وضعیت هر پرونده را مدیریت کنید."
    >
      <template #actions>
        <button type="button" class="btn btn-ghost h-10 text-[11.5px]" :disabled="pending" @click="refreshAll()">
          <AppIcon name="refresh" :size="14" :class="pending ? 'animate-spin' : ''" />
          به‌روزرسانی صف
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="در انتظار بررسی" :value="statusCounts.pending ?? 0" icon="clock" tone="warn" hint="نیازمند اقدام" :delay="20" />
      <StatCard label="تأییدشده" :value="statusCounts.approved ?? 0" icon="check" tone="ok" hint="آمادهٔ تسویه" :delay="60" />
      <StatCard label="ردشده" :value="statusCounts.rejected ?? 0" icon="close" tone="bad" hint="نیازمند بازبینی" :delay="100" />
      <StatCard label="بسته‌شده" :value="statusCounts.closed ?? 0" icon="lock" tone="mute" hint="پایان‌یافته" :delay="140" />
    </div>

    <section class="panel p-3.5 sm:p-4">
      <div class="space-y-3">
        <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div class="field field-wrap flex h-11 flex-1 items-center gap-2 !px-3">
            <AppIcon name="search" :size="16" class="text-faint" />
            <input
              v-model="searchInput"
              type="search"
              class="h-full min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-faint"
              placeholder="جست‌وجو در کد پیگیری، ارز، نام، شرکت یا موبایل مشتری…"
            >
            <button v-if="searchInput" type="button" class="grid size-6 place-items-center rounded-md text-faint hover:bg-white/5 hover:text-ink" aria-label="پاک کردن جست‌وجو" @click="searchInput = ''">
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

          <select v-model="currencyId" class="field h-11 !w-auto min-w-[130px] cursor-pointer text-[11px]">
            <option value="">همه ارزها</option>
            <option v-for="currency in currencyItems" :key="currency.id" :value="String(currency.id)">
              {{ currency.name }} ({{ currency.code }})
            </option>
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <FilterPill
            v-for="option in statusOptions"
            :key="option.value"
            :active="status === option.value"
            :label="option.label"
            :count="option.value ? statusCounts[option.value] ?? 0 : null"
            :tone="option.value === 'pending' ? 'warn' : option.value === 'approved' ? 'ok' : option.value === 'rejected' ? 'bad' : option.value === 'closed' ? 'mute' : 'brand'"
            @click="status = option.value"
          />

          <span class="mx-1 hidden h-5 w-px bg-white/10 sm:block" />

          <label class="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-[9.5px] text-faint">
            از
            <input v-model="dateFrom" type="date" class="bg-transparent text-[10px] text-ink outline-none" aria-label="از تاریخ">
          </label>
          <label class="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-[9.5px] text-faint">
            تا
            <input v-model="dateTo" type="date" class="bg-transparent text-[10px] text-ink outline-none" aria-label="تا تاریخ">
          </label>

          <button v-if="hasFilter" type="button" class="ms-auto text-[10px] font-semibold text-brand/80 transition hover:text-brand" @click="clearFilters">
            پاک کردن فیلترها
          </button>
        </div>
      </div>
    </section>

    <div v-if="error" class="panel p-5">
      <EmptyState icon="alert" title="دریافت صف درخواست‌ها ناموفق بود" :description="extractApiError(error)">
        <button type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="refreshList()">تلاش دوباره</button>
      </EmptyState>
    </div>

    <section v-else class="panel overflow-hidden">
      <div class="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
        <div class="flex items-center gap-2">
          <span class="live-dot" />
          <p class="text-[11px] font-bold text-ink">پرونده‌های ارزی</p>
          <span class="text-[9.5px] text-faint">
            {{ list?.meta ? `${faNum(list.meta.total)} مورد` : '—' }}
          </span>
        </div>
        <span class="chip !h-[22px] !px-2 text-[9px]">{{ isAdmin ? 'مدیر ارشد' : 'کارشناس' }}</span>
      </div>

      <div v-if="pending" class="space-y-2 p-3">
        <div v-for="index in 6" :key="index" class="skeleton h-12 rounded-[10px]" />
      </div>

      <template v-else-if="list?.items?.length">
        <div class="hidden overflow-x-auto md:block">
          <table class="data-table">
            <thead>
              <tr>
                <th class="text-start">کد پیگیری</th>
                <th class="text-start">مشتری</th>
                <th class="text-start">ارز / مبلغ</th>
                <th class="text-start">نوع</th>
                <th class="text-start">وضعیت</th>
                <th class="text-start">تاریخ ثبت</th>
                <th class="text-start">نرخ</th>
                <th class="text-end">اقدام</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="request in list.items" :key="request.id" class="cursor-pointer" @click="openDetail(request.id)">
                <td><span class="num font-bold text-ink">{{ request.tracking_code }}</span></td>
                <td>
                  <p class="max-w-[170px] truncate font-semibold text-ink">{{ customerName(request) }}</p>
                  <p class="num text-[9.5px] text-faint">{{ request.customer?.mobile }}</p>
                </td>
                <td>
                  <p class="text-[11px] font-semibold text-ink">{{ request.currency?.name }}</p>
                  <p class="num text-[10px] text-mute">{{ formatAmount(request.amount) }} <span class="text-[8.5px] text-faint">{{ request.currency?.code }}</span></p>
                </td>
                <td><TypeBadge :type="request.type" :label="request.type_label" size="sm" /></td>
                <td><StatusBadge :status="request.status" :label="request.status_label" size="sm" pulse /></td>
                <td><span class="num text-[10px] text-mute">{{ formatDate(request.created_at) }}</span></td>
                <td><span class="num text-[10px]" :class="request.rate ? 'text-ok' : 'text-faint'">{{ request.rate ? formatRate(request.rate) : '—' }}</span></td>
                <td class="text-end">
                  <button type="button" class="btn btn-ghost !h-8 !px-3 text-[10px]" @click.stop="openDetail(request.id)">
                    بررسی
                    <AppIcon name="chevron-left" :size="12" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="space-y-2.5 p-3 md:hidden">
          <RequestCard
            v-for="(request, index) in list.items"
            :key="request.id"
            :request="request"
            staff
            :delay="index * 40"
            @click="openDetail(request.id)"
          />
        </div>

        <PaginationBar :meta="list.meta" :pending="pending" @change="changePage" />
      </template>

      <EmptyState
        v-else
        icon="shield"
        :title="hasFilter ? 'پرونده‌ای با این فیلترها پیدا نشد' : 'صف بررسی خالی است'"
        :description="hasFilter ? 'بازهٔ تاریخ یا وضعیت را تغییر دهید و دوباره تلاش کنید.' : 'در حال حاضر پرونده‌ای برای بررسی وجود ندارد.'"
      >
        <button v-if="hasFilter" type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="clearFilters">پاک کردن فیلترها</button>
      </EmptyState>
    </section>

    <AppModal
      :open="detailOpen"
      variant="sheet"
      size="xl"
      title="جزئیات پرونده"
      :description="detail ? `${detail.tracking_code} — ${detail.currency?.name}` : 'در حال دریافت اطلاعات پرونده…'"
      @close="closeDetail"
    >
      <div class="p-4 sm:p-5">
        <div v-if="detailLoading" class="space-y-3">
          <div class="skeleton h-[200px] rounded-[20px]" />
          <div class="skeleton h-[150px] rounded-[20px]" />
          <div class="skeleton h-[200px] rounded-[20px]" />
        </div>

        <EmptyState
          v-else-if="detailError"
          icon="alert"
          title="دریافت جزئیات ناموفق بود"
          :description="detailError"
        >
          <button v-if="selectedId" type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="openDetail(selectedId)">تلاش دوباره</button>
        </EmptyState>

        <RequestDetail
          v-else-if="detail"
          :request="detail"
          staff
          compact
          :can-close="isAdmin"
          :can-reopen="isAdmin"
          :pending="actionPending"
          @approve="openAction('approve')"
          @reject="openAction('reject')"
          @close="openAction('close')"
          @reopen="openAction('reopen')"
        />
      </div>
    </AppModal>

    <StaffActionDialog
      :open="actionOpen"
      :mode="actionMode"
      :request="detail"
      :pending="actionPending"
      @close="actionOpen = false"
      @confirm="confirmAction"
    />
  </div>
</template>
