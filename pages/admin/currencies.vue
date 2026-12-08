<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import type { Currency, Paginated, UploadFile } from '~/types/api'

definePageMeta({ middleware: ['auth', 'admin'], layout: 'app', title: 'مدیریت ارزها' })

useHead({ title: 'مدیریت ارزها | کامکس' })

const api = useApi()
const toast = useToast()
const { faNum, formatDate } = useFormat()

const addOpen = ref(false)
const saving = ref(false)
const uploading = ref(false)
const submitted = ref(false)
const formError = ref('')
const updatingId = ref<number | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const previewUrl = ref('')
const uploadName = ref('')

const form = reactive({
  code: '',
  name: '',
  imageId: null as number | null,
  isActive: true,
  sortOrder: 1,
})

const draftSort = reactive<Record<number, number>>({})

const { data, pending, error, refresh } = await useAsyncData('admin-currencies', () =>
  api.request<Paginated<Currency>>('/currencies', {
    method: 'POST',
    body: { per_page: 100, sorts: [{ field: 'sort_order', direction: 'asc' }] },
  }),
)

const items = computed(() => data.value?.items ?? [])
const activeCount = computed(() => items.value.filter((item) => item.is_active).length)
const inactiveCount = computed(() => items.value.filter((item) => !item.is_active).length)
const nextSort = computed(() => (items.value.length ? Math.max(...items.value.map((item) => item.sort_order || 0)) + 1 : 1))

watch(
  items,
  (value) => {
    value.forEach((item) => {
      draftSort[item.id] = item.sort_order
    })
  },
  { immediate: true },
)

const codeValid = computed(() => /^[A-Za-z]{2,10}$/.test(form.code.trim()))
const formValid = computed(() => codeValid.value && form.name.trim().length >= 2)

const errors = computed(() => ({
  code: submitted.value && !codeValid.value ? 'کد ارز را با ۲ تا ۱۰ حرف انگلیسی وارد کنید.' : '',
  name: submitted.value && form.name.trim().length < 2 ? 'نام ارز را وارد کنید.' : '',
}))

function imageUrl(currency: Currency): string | null {
  if (!currency.image) return null
  if (typeof currency.image === 'string') return currency.image
  return currency.image.url || null
}

function resetForm() {
  form.code = ''
  form.name = ''
  form.imageId = null
  form.isActive = true
  form.sortOrder = nextSort.value
  submitted.value = false
  formError.value = ''
  uploadName.value = ''
  revokePreview()
}

function revokePreview() {
  if (previewUrl.value && previewUrl.value.startsWith('blob:')) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = ''
}

function openAdd() {
  resetForm()
  addOpen.value = true
}

function onCodeInput(event: Event) {
  const target = event.target as HTMLInputElement
  form.code = target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10)
  target.value = form.code
}

function pickFile() {
  fileInput.value?.click()
}

async function handleFile(event: Event) {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  target.value = ''
  if (!file) return

  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
    toast.error('فرمت فایل مجاز نیست', 'فقط تصویر jpeg، png، webp یا gif قابل بارگذاری است.')
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    toast.error('حجم فایل زیاد است', 'حداکثر حجم تصویر ۵ مگابایت است.')
    return
  }

  uploading.value = true
  revokePreview()
  previewUrl.value = URL.createObjectURL(file)
  uploadName.value = file.name

  try {
    const formData = new FormData()
    formData.append('file', file)
    const upload = await api.request<UploadFile>('/uploads', { method: 'POST', body: formData })
    form.imageId = upload.id
    previewUrl.value = upload.url
    toast.success('تصویر بارگذاری شد', 'تصویر با موفقیت به ارز متصل می‌شود.')
  } catch (err) {
    revokePreview()
    form.imageId = null
    uploadName.value = ''
    toast.error('بارگذاری تصویر ناموفق بود', extractApiError(err))
  } finally {
    uploading.value = false
  }
}

async function createCurrency() {
  submitted.value = true
  formError.value = ''
  if (!formValid.value || saving.value || uploading.value) return

  saving.value = true

  try {
    await api.request<Currency>('/currencies/insert', {
      method: 'POST',
      body: {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        image_id: form.imageId,
        is_active: form.isActive,
        sort_order: Number(form.sortOrder) || 1,
      },
    })

    toast.success('ارز جدید ثبت شد', `${form.name} به فهرست ارزها اضافه شد.`)
    addOpen.value = false
    resetForm()
    await refresh()
  } catch (err) {
    formError.value = extractApiError(err, 'ثبت ارز انجام نشد.')
    toast.error('ثبت ارز ناموفق بود', formError.value)
  } finally {
    saving.value = false
  }
}

async function updateCurrency(currency: Currency, payload: { is_active?: boolean; sort_order?: number }) {
  if (updatingId.value) return
  updatingId.value = currency.id

  try {
    const updated = await api.request<Currency>(`/currencies/${currency.id}`, {
      method: 'PUT',
      body: payload,
    })

    const index = items.value.findIndex((item) => item.id === currency.id)
    if (index >= 0 && data.value) {
      const next = [...data.value.items]
      next[index] = { ...next[index]!, ...updated }
      data.value = { ...data.value, items: next }
    }

    if (payload.is_active !== undefined) {
      toast.success(payload.is_active ? 'ارز فعال شد' : 'ارز غیرفعال شد', currency.name)
    } else {
      toast.success('ترتیب نمایش ذخیره شد', currency.name)
    }
  } catch (err) {
    toast.error('به‌روزرسانی ارز ناموفق بود', extractApiError(err))
  } finally {
    updatingId.value = null
  }
}

function toggleActive(currency: Currency) {
  updateCurrency(currency, { is_active: !currency.is_active })
}

function saveSort(currency: Currency) {
  const value = Number(draftSort[currency.id])
  if (!Number.isFinite(value) || value < 0) {
    draftSort[currency.id] = currency.sort_order
    return
  }
  if (value === currency.sort_order) return
  updateCurrency(currency, { sort_order: value })
}

onBeforeUnmount(revokePreview)
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      eyebrow="مدیریت سامانه"
      title="ارزهای تجاری"
      description="ارزهای قابل انتخاب در فرم ثبت درخواست را مدیریت کنید، ترتیب نمایش را تغییر دهید و وضعیت آن‌ها را کنترل کنید."
    >
      <template #actions>
        <button type="button" class="btn btn-ghost h-10 text-[11.5px]" :disabled="pending" @click="refresh()">
          <AppIcon name="refresh" :size="14" :class="pending ? 'animate-spin' : ''" />
          به‌روزرسانی
        </button>
        <button type="button" class="btn btn-primary btn-shine h-10 text-[11.5px]" @click="openAdd">
          <AppIcon name="plus" :size="15" />
          افزودن ارز
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-3 gap-3">
      <StatCard label="کل ارزها" :value="items.length" icon="coins" tone="brand" hint="ثبت‌شده در سامانه" :delay="20" />
      <StatCard label="ارزهای فعال" :value="activeCount" icon="check" tone="ok" hint="قابل انتخاب برای مشتری" :delay="60" />
      <StatCard label="غیرفعال" :value="inactiveCount" icon="lock" tone="mute" hint="پنهان از مشتری" :delay="100" />
    </div>

    <div v-if="error" class="panel p-5">
      <EmptyState icon="alert" title="دریافت ارزها ناموفق بود" :description="extractApiError(error)">
        <button type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="refresh()">تلاش دوباره</button>
      </EmptyState>
    </div>

    <div v-else-if="pending" class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="index in 6" :key="index" class="skeleton h-[132px] rounded-[20px]" />
    </div>

    <div v-else-if="items.length" class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <article
        v-for="(currency, index) in items"
        :key="currency.id"
        class="panel group relative overflow-hidden p-4 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25"
        :style="{ animation: 'rise .6s cubic-bezier(0.22,1,0.36,1) both', animationDelay: `${index * 45}ms` }"
      >
        <span class="pointer-events-none absolute -end-8 -top-10 size-28 rounded-full bg-brand/[0.04] blur-2xl" />

        <div class="relative z-10 flex items-start justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <span class="grid size-12 shrink-0 place-items-center overflow-hidden rounded-[14px] border border-white/10 bg-[linear-gradient(150deg,rgba(98,249,252,0.12),rgba(20,23,27,0.9))] text-[12px] font-extrabold tracking-wide text-brand">
              <img v-if="imageUrl(currency)" :src="imageUrl(currency)!" :alt="currency.name" class="h-full w-full object-cover">
              <template v-else>{{ currency.code }}</template>
            </span>
            <div class="min-w-0">
              <p class="truncate text-[13px] font-extrabold text-ink">{{ currency.name }}</p>
              <div class="mt-1 flex items-center gap-1.5">
                <span class="chip !h-[20px] !px-2 text-[9px]">{{ currency.code }}</span>
                <span class="text-[9px] text-faint">#{{ faNum(currency.id) }}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="switch mt-1"
            :class="{ 'is-on': currency.is_active }"
            role="switch"
            :aria-checked="currency.is_active"
            :aria-label="currency.is_active ? 'غیرفعال‌کردن ارز' : 'فعال‌کردن ارز'"
            :disabled="updatingId === currency.id"
            @click="toggleActive(currency)"
          />
        </div>

        <div class="relative z-10 mt-4 flex items-end justify-between gap-3 border-t border-white/[0.06] pt-3">
          <div>
            <p class="text-[9px] text-faint">ترتیب نمایش</p>
            <div class="mt-1 flex items-center gap-1.5">
              <input
                v-model.number="draftSort[currency.id]"
                type="number"
                min="0"
                class="num h-8 w-14 rounded-[9px] border border-white/10 bg-well px-2 text-center text-[11px] text-ink outline-none focus:border-brand/50"
                aria-label="ترتیب نمایش"
                @change="saveSort(currency)"
                @keyup.enter="saveSort(currency)"
              >
              <button
                type="button"
                class="grid size-8 place-items-center rounded-[9px] border border-white/10 text-faint transition hover:border-brand/30 hover:text-brand disabled:opacity-40"
                :disabled="updatingId === currency.id"
                aria-label="ذخیرهٔ ترتیب"
                @click="saveSort(currency)"
              >
                <AppIcon :name="updatingId === currency.id ? 'refresh' : 'check'" :size="13" :class="updatingId === currency.id ? 'animate-spin' : ''" />
              </button>
            </div>
          </div>

          <div class="text-end">
            <p class="text-[9px] text-faint">وضعیت</p>
            <p class="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold" :class="currency.is_active ? 'text-ok' : 'text-mute'">
              <span class="size-1.5 rounded-full" :class="currency.is_active ? 'bg-ok shadow-[0_0_6px_#46d993]' : 'bg-mute'" />
              {{ currency.is_active ? 'فعال' : 'غیرفعال' }}
            </p>
            <p class="mt-1 text-[8.5px] text-faint">{{ formatDate(currency.updated_at) }}</p>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="panel">
      <EmptyState icon="coins" title="هنوز ارزی ثبت نشده" description="برای شروع، اولین ارز تجاری را با کد و نام مشخص اضافه کنید.">
        <button type="button" class="btn btn-primary h-9 text-[10.5px]" @click="openAdd">
          <AppIcon name="plus" :size="14" />
          افزودن اولین ارز
        </button>
      </EmptyState>
    </div>

    <AppModal
      :open="addOpen"
      size="md"
      title="افزودن ارز جدید"
      description="کد و نام ارز پس از ثبت قابل ویرایش نیستند؛ با دقت انتخاب کنید."
      :close-on-overlay="!saving"
      @close="saving ? null : (addOpen = false)"
    >
      <form class="space-y-4 p-5" @submit.prevent="createCurrency">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="currency-code" class="mb-2 block text-[11px] font-semibold text-mute">کد ارز</label>
            <input
              id="currency-code"
              :value="form.code"
              dir="ltr"
              class="field text-left font-bold tracking-widest"
              :class="{ 'is-invalid': errors.code }"
              type="text"
              maxlength="10"
              placeholder="USD"
              autocomplete="off"
              @input="onCodeInput"
            >
            <p v-if="errors.code" class="mt-1.5 text-[10px] text-bad">{{ errors.code }}</p>
          </div>

          <div>
            <label for="currency-name" class="mb-2 block text-[11px] font-semibold text-mute">نام نمایشی</label>
            <input
              id="currency-name"
              v-model="form.name"
              class="field"
              :class="{ 'is-invalid': errors.name }"
              type="text"
              placeholder="مثلاً دلار آمریکا"
              autocomplete="off"
            >
            <p v-if="errors.name" class="mt-1.5 text-[10px] text-bad">{{ errors.name }}</p>
          </div>
        </div>

        <div>
          <label class="mb-2 block text-[11px] font-semibold text-mute">تصویر ارز (اختیاری)</label>
          <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="handleFile">

          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-[14px] border border-dashed border-white/15 bg-white/[0.02] p-3 text-start transition hover:border-brand/30 hover:bg-brand/[0.03]"
            :disabled="uploading"
            @click="pickFile"
          >
            <span class="grid size-12 shrink-0 place-items-center overflow-hidden rounded-[11px] border border-white/10 bg-well text-faint">
              <img v-if="previewUrl" :src="previewUrl" alt="پیش‌نمایش" class="h-full w-full object-cover">
              <AppIcon v-else name="upload" :size="19" />
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-[11px] font-semibold text-ink">{{ uploading ? 'در حال بارگذاری…' : uploadName || 'انتخاب تصویر' }}</span>
              <span class="mt-0.5 block text-[9.5px] text-faint">jpeg، png، webp یا gif — حداکثر ۵ مگابایت</span>
            </span>
            <AppIcon v-if="uploading" name="refresh" :size="15" class="animate-spin text-brand" />
            <AppIcon v-else name="plus" :size="15" class="text-brand" />
          </button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="currency-sort" class="mb-2 block text-[11px] font-semibold text-mute">ترتیب نمایش</label>
            <input id="currency-sort" v-model.number="form.sortOrder" class="field num" type="number" min="0">
          </div>

          <div class="flex items-end">
            <button
              type="button"
              class="flex h-[52px] w-full items-center justify-between rounded-[14px] border border-white/10 bg-well px-4 text-[11.5px] font-semibold text-ink transition hover:border-white/20"
              role="switch"
              :aria-checked="form.isActive"
              @click="form.isActive = !form.isActive"
            >
              <span>{{ form.isActive ? 'ارز فعال باشد' : 'ارز غیرفعال باشد' }}</span>
              <span class="switch" :class="{ 'is-on': form.isActive }" />
            </button>
          </div>
        </div>

        <div v-if="formError" class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.07] px-3.5 py-3 text-[11px] leading-6 text-bad">
          <AppIcon name="alert" :size="14" class="mt-0.5 shrink-0" />
          {{ formError }}
        </div>
      </form>

      <template #footer>
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost h-11 flex-1 text-[12px]" :disabled="saving" @click="addOpen = false">انصراف</button>
          <button type="button" class="btn btn-primary h-11 flex-[1.5] text-[12px]" :disabled="saving || uploading" @click="createCurrency">
            <svg v-if="saving" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
            </svg>
            <template v-else>
              <AppIcon name="plus" :size="15" />
              ثبت ارز
            </template>
          </button>
        </div>
      </template>
    </AppModal>
  </div>
</template>
