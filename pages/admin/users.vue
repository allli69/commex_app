<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Paginated, Role, User } from '~/types/api'

definePageMeta({ middleware: ['auth', 'admin'], layout: 'app', title: 'مدیریت کاربران' })

useHead({ title: 'مدیریت کاربران | نووکس' })

const api = useApi()
const toast = useToast()
const { user: currentUser } = useAuth()
const { faNum, formatDate, roleLabel, toLatin } = useFormat()

const searchInput = ref('')
const search = ref('')
const roleFilter = ref('')
const statusFilter = ref('')
const page = ref(1)
let searchTimer: ReturnType<typeof setTimeout> | null = null

const { data: roleData } = await useAsyncData('admin-user-role-options', () =>
  api
    .request<Paginated<Role>>('/roles', { method: 'POST', body: { per_page: 100, sorts: [{ field: 'id', direction: 'asc' }] } })
    .catch(() => null),
)

const roleOptions = computed(() => roleData.value?.items ?? [])

const filters = computed(() => {
  const items: Array<{ field: string; operator: string; value: string | boolean | number }> = []
  if (roleFilter.value) items.push({ field: 'roles.name', operator: 'eq', value: roleFilter.value })
  if (statusFilter.value) items.push({ field: 'is_active', operator: 'eq', value: statusFilter.value === 'active' })
  return items
})

const hasFilter = computed(() => Boolean(search.value || roleFilter.value || statusFilter.value))

const { data: statsData } = await useAsyncData('admin-users-stats', () =>
  api
    .request<Paginated<User>>('/users', { method: 'POST', body: { per_page: 100 } })
    .catch(() => null),
)

const statsUsers = computed(() => statsData.value?.items ?? [])
const activeUsers = computed(() => statsUsers.value.filter((item) => item.is_active).length)
const staffUsers = computed(() => statsUsers.value.filter((item) => item.roles.some((role) => role.name !== 'customer')).length)

const { data: list, pending, error, refresh } = await useAsyncData(
  'admin-users',
  () =>
    api.request<Paginated<User>>('/users', {
      method: 'POST',
      body: {
        filters: filters.value,
        search: search.value,
        sorts: [{ field: 'created_at', direction: 'desc' }],
        per_page: 10,
        page: page.value,
      },
    }),
  { watch: [page, roleFilter, statusFilter, search] },
)

watch(searchInput, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    search.value = value.trim()
    page.value = 1
  }, 420)
})

watch([roleFilter, statusFilter], () => {
  page.value = 1
})

const dialogOpen = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const editingUser = ref<User | null>(null)
const saving = ref(false)
const submitted = ref(false)
const formError = ref('')
const selectedRoleIds = ref<number[]>([])
const updatingId = ref<number | null>(null)

const form = reactive({
  firstName: '',
  lastName: '',
  companyName: '',
  nationalCode: '',
  mobile: '',
  birthDate: '',
  password: '',
  passwordConfirmation: '',
  isActive: true,
})

const isEdit = computed(() => dialogMode.value === 'edit')
const dialogTitle = computed(() => (isEdit.value ? 'ویرایش کاربر' : 'افزودن کاربر جدید'))

const mobileLatin = computed(() => toLatin(form.mobile).replace(/\D/g, '').slice(0, 11))
const nationalCodeLatin = computed(() => toLatin(form.nationalCode).replace(/\D/g, '').slice(0, 10))

const mobileValid = computed(() => /^09\d{9}$/.test(mobileLatin.value))
const nationalCodeValid = computed(() => !nationalCodeLatin.value || nationalCodeLatin.value.length === 10)
const passwordValid = computed(() => {
  if (isEdit.value && !form.password) return true
  return form.password.length >= 8
})
const confirmationValid = computed(() => !form.password || form.password === form.passwordConfirmation)
const rolesValid = computed(() => selectedRoleIds.value.length > 0)

const formValid = computed(
  () => mobileValid.value && nationalCodeValid.value && passwordValid.value && confirmationValid.value && rolesValid.value,
)

const errors = computed(() => ({
  mobile: submitted.value && !mobileValid.value ? 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد.' : '',
  nationalCode:
    submitted.value && !nationalCodeValid.value ? 'کد ملی باید ۱۰ رقم باشد یا خالی بماند.' : '',
  password:
    submitted.value && !passwordValid.value ? 'رمز عبور باید حداقل ۸ کاراکتر باشد.' : '',
  confirmation:
    submitted.value && !confirmationValid.value ? 'تکرار رمز عبور با رمز یکسان نیست.' : '',
  roles: submitted.value && !rolesValid.value ? 'حداقل یک نقش برای کاربر انتخاب کنید.' : '',
}))

function resetForm() {
  form.firstName = ''
  form.lastName = ''
  form.companyName = ''
  form.nationalCode = ''
  form.mobile = ''
  form.birthDate = ''
  form.password = ''
  form.passwordConfirmation = ''
  form.isActive = true
  selectedRoleIds.value = []
  submitted.value = false
  formError.value = ''
  editingUser.value = null
}

function openCreate() {
  dialogMode.value = 'create'
  resetForm()
  const customer = roleOptions.value.find((role) => role.name === 'customer')
  if (customer) selectedRoleIds.value = [customer.id]
  dialogOpen.value = true
}

function openEdit(item: User) {
  dialogMode.value = 'edit'
  resetForm()
  editingUser.value = item
  form.firstName = item.first_name ?? ''
  form.lastName = item.last_name ?? ''
  form.companyName = item.company_name ?? ''
  form.nationalCode = item.national_code ?? ''
  form.mobile = item.mobile ?? ''
  form.birthDate = item.birth_date ? item.birth_date.slice(0, 10) : ''
  form.isActive = item.is_active
  selectedRoleIds.value = item.roles?.map((role) => role.id) ?? []
  dialogOpen.value = true
}

function toggleRole(id: number) {
  if (selectedRoleIds.value.includes(id)) {
    selectedRoleIds.value = selectedRoleIds.value.filter((roleId) => roleId !== id)
  } else {
    selectedRoleIds.value = [...selectedRoleIds.value, id]
  }
}

function onMobileInput(event: Event) {
  const target = event.target as HTMLInputElement
  form.mobile = toLatin(target.value).replace(/\D/g, '').slice(0, 11)
  target.value = form.mobile
}

function onNationalCodeInput(event: Event) {
  const target = event.target as HTMLInputElement
  form.nationalCode = toLatin(target.value).replace(/\D/g, '').slice(0, 10)
  target.value = form.nationalCode
}

async function saveUser() {
  submitted.value = true
  formError.value = ''
  if (!formValid.value || saving.value) return

  saving.value = true
  const payload: Record<string, unknown> = {
    first_name: form.firstName.trim() || null,
    last_name: form.lastName.trim() || null,
    company_name: form.companyName.trim() || null,
    national_code: nationalCodeLatin.value || null,
    mobile: mobileLatin.value,
    birth_date: form.birthDate || null,
    is_active: form.isActive,
  }

  if (form.password) {
    payload.password = form.password
    payload.password_confirmation = form.passwordConfirmation
  }

  try {
    if (isEdit.value && editingUser.value) {
      await api.request<User>(`/users/${editingUser.value.id}`, { method: 'PUT', body: payload })
      await api.request<unknown>(`/users/${editingUser.value.id}/roles`, {
        method: 'POST',
        body: { role_ids: selectedRoleIds.value },
      })
      toast.success('کاربر به‌روزرسانی شد', 'اطلاعات و نقش‌های کاربر ذخیره شد.')
    } else {
      await api.request<User>('/users/insert', {
        method: 'POST',
        body: { ...payload, role_ids: selectedRoleIds.value },
      })
      toast.success('کاربر جدید ساخته شد', 'کاربر می‌تواند با شماره موبایل خود وارد شود.')
    }

    dialogOpen.value = false
    resetForm()
    await Promise.all([refresh(), refreshNuxtData('admin-users-stats')])
  } catch (err) {
    formError.value = extractApiError(err, 'ذخیرهٔ کاربر انجام نشد.')
    toast.error('ذخیرهٔ کاربر ناموفق بود', formError.value)
  } finally {
    saving.value = false
  }
}

const deleteTarget = ref<User | null>(null)
const deleting = ref(false)

const deleteOpen = computed({
  get: () => Boolean(deleteTarget.value),
  set: (value) => {
    if (!value) deleteTarget.value = null
  },
})

function askDelete(item: User) {
  if (String(item.id) === String(currentUser.value?.id)) {
    toast.error('حذف حساب جاری مجاز نیست', 'برای حذف حساب خود از صفحهٔ پروفایل اقدام کنید.')
    return
  }
  deleteTarget.value = item
}

async function confirmDelete() {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true

  try {
    await api.request<null>(`/users/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success('کاربر حذف شد', `${deleteTarget.value.first_name || deleteTarget.value.mobile} از سامانه حذف شد.`)
    deleteTarget.value = null
    await Promise.all([refresh(), refreshNuxtData('admin-users-stats')])
  } catch (err) {
    toast.error('حذف کاربر ناموفق بود', extractApiError(err))
  } finally {
    deleting.value = false
  }
}

const statusTarget = ref<User | null>(null)
const statusPending = ref(false)

const statusOpen = computed({
  get: () => Boolean(statusTarget.value),
  set: (value) => {
    if (!value) statusTarget.value = null
  },
})

function askToggle(item: User) {
  if (String(item.id) === String(currentUser.value?.id)) {
    toast.error('تغییر وضعیت حساب جاری مجاز نیست')
    return
  }
  statusTarget.value = item
}

async function confirmToggle() {
  if (!statusTarget.value || statusPending.value) return
  statusPending.value = true
  const target = statusTarget.value
  const nextActive = !target.is_active
  updatingId.value = target.id

  try {
    const updated = await api.request<User>(`/users/${target.id}`, {
      method: 'PUT',
      body: { is_active: nextActive },
    })

    const items = list.value?.items ?? []
    const index = items.findIndex((item) => item.id === target.id)
    if (index >= 0 && list.value) {
      const next = [...items]
      next[index] = { ...next[index]!, ...updated }
      list.value = { ...list.value, items: next }
    }

    toast.success(nextActive ? 'کاربر فعال شد' : 'کاربر غیرفعال شد', target.mobile)
    statusTarget.value = null
    await refreshNuxtData('admin-users-stats')
  } catch (err) {
    toast.error('تغییر وضعیت کاربر ناموفق بود', extractApiError(err))
  } finally {
    statusPending.value = false
    updatingId.value = null
  }
}

function changePage(next: number) {
  page.value = next
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function clearFilters() {
  searchInput.value = ''
  search.value = ''
  roleFilter.value = ''
  statusFilter.value = ''
  page.value = 1
}

watch(dialogOpen, (open) => {
  if (!open) submitted.value = false
})

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      eyebrow="مدیریت سامانه"
      title="کاربران"
      description="حساب‌های مشتریان و کارشناسان را بسازید، نقش‌ها را تخصیص دهید و وضعیت دسترسی آن‌ها را مدیریت کنید."
    >
      <template #actions>
        <button type="button" class="btn btn-ghost h-10 text-[11.5px]" :disabled="pending" @click="refresh()">
          <AppIcon name="refresh" :size="14" :class="pending ? 'animate-spin' : ''" />
          به‌روزرسانی
        </button>
        <button type="button" class="btn btn-primary btn-shine h-10 text-[11.5px]" @click="openCreate">
          <AppIcon name="plus" :size="15" />
          افزودن کاربر
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="کل کاربران" :value="list?.meta?.total ?? statsUsers.length" icon="users" tone="brand" hint="ثبت‌شده در سامانه" :delay="20" />
      <StatCard label="کاربران فعال" :value="activeUsers" icon="check" tone="ok" hint="دارای دسترسی به سامانه" :delay="60" />
      <StatCard label="کارشناسان و مدیران" :value="staffUsers" icon="shield" tone="buy" hint="نقش عملیاتی" :delay="100" />
      <StatCard label="نقش‌های تعریف‌شده" :value="roleOptions.length" icon="key" tone="sell" hint="سطح دسترسی" :delay="140" />
    </div>

    <section class="panel p-3.5 sm:p-4">
      <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div class="field field-wrap flex h-11 flex-1 items-center gap-2 !px-3">
          <AppIcon name="search" :size="16" class="text-faint" />
          <input
            v-model="searchInput"
            type="search"
            class="h-full min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-faint"
            placeholder="جست‌وجو در نام، موبایل، کد ملی یا شرکت…"
          >
          <button v-if="searchInput" type="button" class="grid size-6 place-items-center rounded-md text-faint hover:bg-white/5 hover:text-ink" aria-label="پاک کردن جست‌وجو" @click="searchInput = ''">
            <AppIcon name="close" :size="12" />
          </button>
        </div>

        <div class="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <select v-model="roleFilter" class="field h-11 !w-auto min-w-[130px] cursor-pointer text-[11px]">
            <option value="">همه نقش‌ها</option>
            <option v-for="role in roleOptions" :key="role.id" :value="role.name">{{ roleLabel(role.name) }}</option>
          </select>

          <select v-model="statusFilter" class="field h-11 !w-auto min-w-[120px] cursor-pointer text-[11px]">
            <option value="">همه وضعیت‌ها</option>
            <option value="active">فعال</option>
            <option value="inactive">غیرفعال</option>
          </select>

          <button v-if="hasFilter" type="button" class="col-span-2 text-[10px] font-semibold text-brand/80 transition hover:text-brand sm:col-span-1 sm:ms-1" @click="clearFilters">
            پاک کردن فیلترها
          </button>
        </div>
      </div>
    </section>

    <div v-if="error" class="panel p-5">
      <EmptyState icon="alert" title="دریافت کاربران ناموفق بود" :description="extractApiError(error)">
        <button type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="refresh()">تلاش دوباره</button>
      </EmptyState>
    </div>

    <section v-else class="panel overflow-hidden">
      <div class="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
        <div class="flex items-center gap-2">
          <span class="live-dot" />
          <p class="text-[11px] font-bold text-ink">فهرست کاربران</p>
          <span class="num text-[9.5px] text-faint">{{ list?.meta ? `${faNum(list.meta.total)} کاربر` : '—' }}</span>
        </div>
        <span class="chip !h-[22px] !px-2 text-[9px]">دسترسی مدیر ارشد</span>
      </div>

      <div v-if="pending" class="space-y-2 p-3">
        <div v-for="index in 7" :key="index" class="skeleton h-14 rounded-[10px]" />
      </div>

      <template v-else-if="list?.items?.length">
        <div class="hidden overflow-x-auto md:block">
          <table class="data-table">
            <thead>
              <tr>
                <th class="text-start">کاربر</th>
                <th class="text-start">موبایل</th>
                <th class="text-start">نقش‌ها</th>
                <th class="text-start">کد ملی</th>
                <th class="text-start">وضعیت</th>
                <th class="text-start">تاریخ عضویت</th>
                <th class="text-end">اقدامات</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in list.items" :key="item.id">
                <td>
                  <div class="flex items-center gap-2.5">
                    <UserAvatar :src="item.avatar" :name="`${item.first_name || ''} ${item.last_name || ''}`" :size="34" />
                    <div class="min-w-0">
                      <p class="max-w-[190px] truncate font-semibold text-ink">
                        {{ [item.first_name, item.last_name].filter(Boolean).join(' ') || 'بدون نام' }}
                        <span v-if="String(item.id) === String(currentUser?.id)" class="ms-1 rounded bg-brand/10 px-1.5 py-0.5 text-[8px] text-brand">شما</span>
                      </p>
                      <p class="max-w-[190px] truncate text-[9.5px] text-faint">{{ item.company_name || 'حساب شخصی' }}</p>
                    </div>
                  </div>
                </td>
                <td><span class="num text-[10.5px] text-mute">{{ item.mobile }}</span></td>
                <td>
                  <div class="flex max-w-[190px] flex-wrap gap-1">
                    <span v-for="role in item.roles" :key="role.id" class="chip !h-[20px] !px-2 text-[8.5px]">{{ roleLabel(role.name) }}</span>
                  </div>
                </td>
                <td><span class="num text-[10px] text-mute">{{ item.national_code || '—' }}</span></td>
                <td>
                  <button
                    type="button"
                    class="switch"
                    :class="{ 'is-on': item.is_active }"
                    role="switch"
                    :aria-checked="item.is_active"
                    :disabled="updatingId === item.id"
                    :aria-label="item.is_active ? 'غیرفعال کردن کاربر' : 'فعال کردن کاربر'"
                    @click="askToggle(item)"
                  />
                </td>
                <td><span class="num text-[10px] text-mute">{{ formatDate(item.created_at) }}</span></td>
                <td>
                  <div class="flex items-center justify-end gap-1">
                    <button type="button" class="grid size-8 place-items-center rounded-[9px] border border-white/10 text-faint transition hover:border-brand/30 hover:text-brand" aria-label="ویرایش کاربر" @click="openEdit(item)">
                      <AppIcon name="edit" :size="13" />
                    </button>
                    <button type="button" class="grid size-8 place-items-center rounded-[9px] border border-white/10 text-faint transition hover:border-bad/30 hover:bg-bad/[0.06] hover:text-bad" aria-label="حذف کاربر" @click="askDelete(item)">
                      <AppIcon name="trash" :size="13" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="space-y-2 p-3 md:hidden">
          <article v-for="item in list.items" :key="item.id" class="rounded-[15px] border border-white/10 bg-white/[0.02] p-3">
            <div class="flex items-start justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2.5">
                <UserAvatar :src="item.avatar" :name="`${item.first_name || ''} ${item.last_name || ''}`" :size="36" />
                <div class="min-w-0">
                  <p class="truncate text-[11.5px] font-bold text-ink">
                    {{ [item.first_name, item.last_name].filter(Boolean).join(' ') || 'بدون نام' }}
                  </p>
                  <p class="num mt-0.5 text-[9.5px] text-faint">{{ item.mobile }}</p>
                </div>
              </div>
              <button type="button" class="switch" :class="{ 'is-on': item.is_active }" role="switch" :aria-checked="item.is_active" @click="askToggle(item)" />
            </div>

            <div class="mt-2 flex flex-wrap gap-1">
              <span v-for="role in item.roles" :key="role.id" class="chip !h-[20px] !px-2 text-[8.5px]">{{ roleLabel(role.name) }}</span>
            </div>

            <div class="mt-2.5 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
              <span class="num text-[9px] text-faint">{{ formatDate(item.created_at) }}</span>
              <div class="flex gap-1">
                <button type="button" class="grid size-7 place-items-center rounded-lg border border-white/10 text-faint hover:text-brand" aria-label="ویرایش" @click="openEdit(item)">
                  <AppIcon name="edit" :size="12" />
                </button>
                <button type="button" class="grid size-7 place-items-center rounded-lg border border-white/10 text-faint hover:text-bad" aria-label="حذف" @click="askDelete(item)">
                  <AppIcon name="trash" :size="12" />
                </button>
              </div>
            </div>
          </article>
        </div>

        <PaginationBar :meta="list.meta" :pending="pending" @change="changePage" />
      </template>

      <EmptyState
        v-else
        icon="users"
        :title="hasFilter ? 'کاربری با این فیلترها پیدا نشد' : 'هنوز کاربری ثبت نشده'"
        :description="hasFilter ? 'نقش یا وضعیت را تغییر دهید و دوباره تلاش کنید.' : 'اولین کاربر یا کارشناس را به سامانه اضافه کنید.'"
      >
        <button v-if="hasFilter" type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="clearFilters">پاک کردن فیلترها</button>
        <button v-else type="button" class="btn btn-primary h-9 text-[10.5px]" @click="openCreate"><AppIcon name="plus" :size="14" /> افزودن کاربر</button>
      </EmptyState>
    </section>

    <AppModal
      :open="dialogOpen"
      size="lg"
      :title="dialogTitle"
      description="اطلاعات هویتی، تماس و سطح دسترسی کاربر را مشخص کنید."
      :close-on-overlay="!saving"
      @close="saving ? null : (dialogOpen = false)"
    >
      <form class="space-y-4 p-5" @submit.prevent="saveUser">
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="user-first-name" class="mb-2 block text-[11px] font-semibold text-mute">نام</label>
            <input id="user-first-name" v-model="form.firstName" class="field" type="text" autocomplete="off" placeholder="نام">
          </div>
          <div>
            <label for="user-last-name" class="mb-2 block text-[11px] font-semibold text-mute">نام خانوادگی</label>
            <input id="user-last-name" v-model="form.lastName" class="field" type="text" autocomplete="off" placeholder="نام خانوادگی">
          </div>
        </div>

        <div>
          <label for="user-company" class="mb-2 block text-[11px] font-semibold text-mute">نام شرکت (اختیاری)</label>
          <input id="user-company" v-model="form.companyName" class="field" type="text" autocomplete="off" placeholder="نام شرکت یا برند تجاری">
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="user-mobile" class="mb-2 block text-[11px] font-semibold text-mute">شماره موبایل</label>
            <input
              id="user-mobile"
              :value="form.mobile"
              dir="ltr"
              class="field text-left font-semibold tracking-wider"
              :class="{ 'is-invalid': errors.mobile }"
              type="tel"
              inputmode="numeric"
              autocomplete="off"
              placeholder="09xxxxxxxxx"
              @input="onMobileInput"
            >
            <p v-if="errors.mobile" class="mt-1.5 text-[10px] text-bad">{{ errors.mobile }}</p>
          </div>
          <div>
            <label for="user-national-code" class="mb-2 block text-[11px] font-semibold text-mute">کد ملی (اختیاری)</label>
            <input
              id="user-national-code"
              :value="form.nationalCode"
              dir="ltr"
              class="field text-left"
              :class="{ 'is-invalid': errors.nationalCode }"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="۱۰ رقم"
              @input="onNationalCodeInput"
            >
            <p v-if="errors.nationalCode" class="mt-1.5 text-[10px] text-bad">{{ errors.nationalCode }}</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="user-birth-date" class="mb-2 block text-[11px] font-semibold text-mute">تاریخ تولد (اختیاری)</label>
            <JalaliDatePicker id="user-birth-date" v-model="form.birthDate" aria-label="تاریخ تولد" />
          </div>
          <div class="flex items-end">
            <button
              type="button"
              class="flex h-[52px] w-full items-center justify-between rounded-[14px] border border-white/10 bg-well px-4 text-[11.5px] font-semibold text-ink transition hover:border-white/20"
              role="switch"
              :aria-checked="form.isActive"
              @click="form.isActive = !form.isActive"
            >
              <span>{{ form.isActive ? 'کاربر فعال باشد' : 'کاربر غیرفعال باشد' }}</span>
              <span class="switch" :class="{ 'is-on': form.isActive }" />
            </button>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="user-password" class="mb-2 flex items-center justify-between text-[11px] font-semibold text-mute">
              رمز عبور
              <span v-if="isEdit" class="text-[9px] font-normal text-faint">برای عدم تغییر خالی بگذارید</span>
            </label>
            <input
              id="user-password"
              v-model="form.password"
              class="field"
              :class="{ 'is-invalid': errors.password }"
              type="password"
              autocomplete="new-password"
              :placeholder="isEdit ? 'بدون تغییر' : 'حداقل ۸ کاراکتر'"
            >
            <p v-if="errors.password" class="mt-1.5 text-[10px] text-bad">{{ errors.password }}</p>
          </div>
          <div>
            <label for="user-password-confirm" class="mb-2 block text-[11px] font-semibold text-mute">تکرار رمز عبور</label>
            <input
              id="user-password-confirm"
              v-model="form.passwordConfirmation"
              class="field"
              :class="{ 'is-invalid': errors.confirmation }"
              type="password"
              autocomplete="new-password"
              placeholder="تکرار رمز عبور"
            >
            <p v-if="errors.confirmation" class="mt-1.5 text-[10px] text-bad">{{ errors.confirmation }}</p>
          </div>
        </div>

        <div>
          <div class="mb-2 flex items-center justify-between">
            <label class="text-[11px] font-semibold text-mute">نقش‌های کاربر</label>
            <span class="text-[9px] text-faint">{{ faNum(selectedRoleIds.length) }} نقش انتخاب‌شده</span>
          </div>
          <div class="grid gap-2 sm:grid-cols-3">
            <button
              v-for="role in roleOptions"
              :key="role.id"
              type="button"
              class="rounded-[12px] border p-3 text-start transition"
              :class="
                selectedRoleIds.includes(role.id)
                  ? 'border-brand/40 bg-brand/[0.06] shadow-[0_0_24px_-14px_rgba(34,211,238,0.9)]'
                  : 'border-white/10 bg-white/[0.02] hover:border-white/20'
              "
              @click="toggleRole(role.id)"
            >
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold" :class="selectedRoleIds.includes(role.id) ? 'text-brand' : 'text-ink'">{{ roleLabel(role.name) }}</span>
                <span class="grid size-4 place-items-center rounded border" :class="selectedRoleIds.includes(role.id) ? 'border-brand bg-brand text-brand-ink' : 'border-white/20'">
                  <AppIcon v-if="selectedRoleIds.includes(role.id)" name="check" :size="10" :stroke-width="3" />
                </span>
              </div>
              <p class="num mt-1 text-[8.5px] text-faint">{{ role.name }} · {{ faNum(role.permissions?.length ?? 0) }} مجوز</p>
            </button>
          </div>
          <p v-if="errors.roles" class="mt-1.5 text-[10px] text-bad">{{ errors.roles }}</p>
        </div>

        <div v-if="formError" class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.07] px-3.5 py-3 text-[11px] leading-6 text-bad">
          <AppIcon name="alert" :size="14" class="mt-0.5 shrink-0" />
          {{ formError }}
        </div>
      </form>

      <template #footer>
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost h-11 flex-1 text-[12px]" :disabled="saving" @click="dialogOpen = false">انصراف</button>
          <button type="button" class="btn btn-primary h-11 flex-[1.6] text-[12px]" :disabled="saving" @click="saveUser">
            <svg v-if="saving" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
            </svg>
            <template v-else>
              <AppIcon name="check" :size="15" />
              {{ isEdit ? 'ذخیرهٔ تغییرات' : 'ساخت کاربر' }}
            </template>
          </button>
        </div>
      </template>
    </AppModal>

    <ConfirmDialog
      :open="deleteOpen"
      title="حذف کاربر"
      :message="deleteTarget ? `آیا از حذف «${deleteTarget.first_name || deleteTarget.mobile}» مطمئن هستید؟ این عملیات غیرقابل بازگشت است.` : ''"
      confirm-label="حذف کاربر"
      :pending="deleting"
      @close="deleteTarget = null"
      @confirm="confirmDelete"
    />

    <ConfirmDialog
      :open="statusOpen"
      :title="statusTarget?.is_active ? 'غیرفعال‌کردن کاربر' : 'فعال‌کردن کاربر'"
      :message="statusTarget ? `دسترسی «${statusTarget.first_name || statusTarget.mobile}» ${statusTarget.is_active ? 'قطع' : 'برقرار'} می‌شود. ادامه می‌دهید؟` : ''"
      :confirm-label="statusTarget?.is_active ? 'غیرفعال کن' : 'فعال کن'"
      :tone="statusTarget?.is_active ? 'danger' : 'brand'"
      :pending="statusPending"
      @close="statusTarget = null"
      @confirm="confirmToggle"
    />
  </div>
</template>
