<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import type { Paginated, Permission, Role } from '~/types/api'

definePageMeta({ middleware: ['auth', 'admin'], layout: 'app', title: 'مدیریت نقش‌ها' })

useHead({ title: 'مدیریت نقش‌ها | کامکس' })

const api = useApi()
const toast = useToast()
const { faNum, formatDate, roleLabel } = useFormat()

const searchInput = ref('')
const search = ref('')
const page = ref(1)
let searchTimer: ReturnType<typeof setTimeout> | null = null

const { data: roleStats, refresh: refreshStats } = await useAsyncData('admin-role-stats', () =>
  api
    .request<Paginated<Role>>('/roles', { method: 'POST', body: { per_page: 100 } })
    .catch(() => null),
)

const { data, pending, error, refresh } = await useAsyncData(
  'admin-roles',
  () =>
    api.request<Paginated<Role>>('/roles', {
      method: 'POST',
      body: {
        search: search.value,
        sorts: [{ field: 'id', direction: 'asc' }],
        per_page: 10,
        page: page.value,
      },
    }),
  { watch: [page, search] },
)

watch(searchInput, (value) => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    search.value = value.trim()
    page.value = 1
  }, 420)
})

const allRoles = computed(() => roleStats.value?.items ?? [])
const totalAssignedUsers = computed(() => allRoles.value.reduce((sum, role) => sum + (role.users_count ?? 0), 0))
const unusedRoles = computed(() => allRoles.value.filter((role) => (role.users_count ?? 0) === 0).length)
const uniquePermissions = computed(() => {
  const ids = new Set<number>()
  allRoles.value.forEach((role) => role.permissions?.forEach((permission) => ids.add(permission.id)))
  return ids.size
})

const systemRoles = ['super_admin', 'customer', 'expert']

function isSystem(role: Role | null | undefined) {
  return Boolean(role && systemRoles.includes(role.name))
}

async function refreshAll() {
  await Promise.all([refresh(), refreshStats()])
}

const dialogOpen = ref(false)
const dialogMode = ref<'create' | 'edit'>('create')
const editingRole = ref<Role | null>(null)
const saving = ref(false)
const submitted = ref(false)
const formError = ref('')

const form = reactive({ name: '', title: '' })

const nameValid = computed(() => /^[a-z][a-z0-9_]{1,30}$/.test(form.name.trim()))
const titleValid = computed(() => form.title.trim().length >= 2)
const formValid = computed(() => nameValid.value && titleValid.value)
const isEdit = computed(() => dialogMode.value === 'edit')

const errors = computed(() => ({
  name: submitted.value && !nameValid.value ? 'شناسهٔ نقش باید با حرف انگلیسی شروع شود و فقط شامل حروف کوچک، عدد و _ باشد.' : '',
  title: submitted.value && !titleValid.value ? 'عنوان نقش را وارد کنید.' : '',
}))

function resetForm() {
  form.name = ''
  form.title = ''
  submitted.value = false
  formError.value = ''
  editingRole.value = null
}

function openCreate() {
  dialogMode.value = 'create'
  resetForm()
  dialogOpen.value = true
}

function openEdit(role: Role) {
  dialogMode.value = 'edit'
  resetForm()
  editingRole.value = role
  form.name = role.name
  form.title = role.title
  dialogOpen.value = true
}

function onNameInput(event: Event) {
  const target = event.target as HTMLInputElement
  form.name = target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30)
  target.value = form.name
}

async function saveRole() {
  submitted.value = true
  formError.value = ''
  if (!formValid.value || saving.value) return

  saving.value = true

  try {
    if (isEdit.value && editingRole.value) {
      await api.request<Role>(`/roles/${editingRole.value.id}`, {
        method: 'PUT',
        body: { name: form.name.trim(), title: form.title.trim() },
      })
      toast.success('نقش به‌روزرسانی شد', 'عنوان و شناسهٔ نقش ذخیره شد.')
    } else {
      const created = await api.request<Role>('/roles/insert', {
        method: 'POST',
        body: { name: form.name.trim(), title: form.title.trim() },
      })
      toast.success('نقش جدید ساخته شد', `${created.title} آمادهٔ تخصیص مجوز است.`)
    }

    dialogOpen.value = false
    resetForm()
    await Promise.all([refresh(), refreshStats()])
  } catch (err) {
    formError.value = extractApiError(err, 'ذخیرهٔ نقش انجام نشد.')
    toast.error('ذخیرهٔ نقش ناموفق بود', formError.value)
  } finally {
    saving.value = false
  }
}

const permissionOpen = ref(false)
const permissionRole = ref<Role | null>(null)
const permissionLoading = ref(false)
const permissionSaving = ref(false)
const permissionError = ref('')
const permissionSearch = ref('')
const allPermissions = ref<Permission[]>([])
const selectedPermissionIds = ref<number[]>([])

const permissionGroupMeta: Record<string, { label: string; icon: string; tone: string }> = {
  users: { label: 'کاربران', icon: 'users', tone: 'text-buy bg-buy/10 border-buy/25' },
  roles: { label: 'نقش‌ها', icon: 'shield', tone: 'text-brand bg-brand/10 border-brand/25' },
  permissions: { label: 'مجوزها', icon: 'key', tone: 'text-warn bg-warn/10 border-warn/25' },
  requests: { label: 'درخواست‌ها', icon: 'files', tone: 'text-sell bg-sell/10 border-sell/25' },
  currencies: { label: 'ارزها', icon: 'coins', tone: 'text-ok bg-ok/10 border-ok/25' },
}

function permissionGroup(name: string) {
  const prefix = name.split('.')[0] || 'other'
  return permissionGroupMeta[prefix] ?? { label: prefix, icon: 'key', tone: 'text-mute bg-white/[0.04] border-white/10' }
}

const permissionGroups = computed(() => {
  const query = permissionSearch.value.trim().toLowerCase()
  const filtered = allPermissions.value.filter(
    (permission) => !query || permission.name.toLowerCase().includes(query) || permission.title.toLowerCase().includes(query),
  )

  const map = new Map<string, Permission[]>()
  filtered.forEach((permission) => {
    const key = permission.name.split('.')[0] || 'other'
    const items = map.get(key) ?? []
    items.push(permission)
    map.set(key, items)
  })

  const order = ['users', 'roles', 'permissions', 'requests', 'currencies']
  return [...map.entries()]
    .sort(([a], [b]) => {
      const indexA = order.indexOf(a)
      const indexB = order.indexOf(b)
      return (indexA === -1 ? 99 : indexA) - (indexB === -1 ? 99 : indexB)
    })
    .map(([key, permissions]) => ({ key, permissions, meta: permissionGroup(key) }))
})

const permissionReadOnly = computed(() => permissionRole.value?.name === 'super_admin')

async function ensurePermissionCatalog() {
  if (allPermissions.value.length) return
  const result = await api.request<Paginated<Permission>>('/permissions', {
    method: 'POST',
    body: { per_page: 100, sorts: [{ field: 'name', direction: 'asc' }] },
  })
  allPermissions.value = result.items ?? []
}

async function openPermissions(role: Role) {
  permissionRole.value = role
  permissionOpen.value = true
  permissionLoading.value = true
  permissionError.value = ''
  permissionSearch.value = ''
  selectedPermissionIds.value = []

  try {
    const [catalog, assigned] = await Promise.all([
      ensurePermissionCatalog().then(() => allPermissions.value),
      api.request<Paginated<Permission>>(`/roles/${role.id}/permissions`, {
        method: 'POST',
        body: { per_page: 100, sorts: [{ field: 'name', direction: 'asc' }] },
      }),
    ])

    if (!allPermissions.value.length) allPermissions.value = catalog
    selectedPermissionIds.value = (assigned.items ?? []).map((permission) => permission.id)
  } catch (err) {
    permissionError.value = extractApiError(err, 'دریافت مجوزهای نقش ناموفق بود.')
    toast.error('دریافت مجوزها ناموفق بود', permissionError.value)
  } finally {
    permissionLoading.value = false
  }
}

function hasPermission(id: number) {
  return selectedPermissionIds.value.includes(id)
}

function togglePermission(id: number) {
  if (permissionReadOnly.value) return
  selectedPermissionIds.value = hasPermission(id)
    ? selectedPermissionIds.value.filter((permissionId) => permissionId !== id)
    : [...selectedPermissionIds.value, id]
}

function groupSelectedCount(permissions: Permission[]) {
  return permissions.filter((permission) => hasPermission(permission.id)).length
}

function allGroupSelected(permissions: Permission[]) {
  return permissions.length > 0 && permissions.every((permission) => hasPermission(permission.id))
}

function toggleGroup(permissions: Permission[]) {
  if (permissionReadOnly.value) return
  const ids = permissions.map((permission) => permission.id)
  if (allGroupSelected(permissions)) {
    selectedPermissionIds.value = selectedPermissionIds.value.filter((id) => !ids.includes(id))
  } else {
    selectedPermissionIds.value = [...new Set([...selectedPermissionIds.value, ...ids])]
  }
}

async function savePermissions() {
  if (!permissionRole.value || permissionSaving.value || permissionReadOnly.value) return
  permissionSaving.value = true

  try {
    await api.request<Role>(`/roles/${permissionRole.value.id}/permissions`, {
      method: 'PUT',
      body: { permission_ids: selectedPermissionIds.value },
    })
    toast.success('مجوزها ذخیره شد', `${faNum(selectedPermissionIds.value.length)} مجوز برای نقش ${permissionRole.value.title} ثبت شد.`)
    permissionOpen.value = false
    await Promise.all([refresh(), refreshStats()])
  } catch (err) {
    toast.error('ذخیرهٔ مجوزها ناموفق بود', extractApiError(err))
  } finally {
    permissionSaving.value = false
  }
}

const deleteTarget = ref<Role | null>(null)
const deleting = ref(false)

const deleteOpen = computed({
  get: () => Boolean(deleteTarget.value),
  set: (value) => {
    if (!value) deleteTarget.value = null
  },
})

function canDelete(role: Role) {
  return !isSystem(role) && (role.users_count ?? 0) === 0
}

function askDelete(role: Role) {
  if (!canDelete(role)) {
    if (isSystem(role)) {
      toast.error('نقش سیستمی قابل حذف نیست', 'نقش‌های پیش‌فرض سامانه محافظت‌شده هستند.')
    } else {
      toast.error('این نقش کاربر دارد', 'ابتدا نقش کاربران را تغییر دهید و سپس نقش را حذف کنید.')
    }
    return
  }
  deleteTarget.value = role
}

async function confirmDelete() {
  if (!deleteTarget.value || deleting.value) return
  deleting.value = true

  try {
    await api.request<null>(`/roles/${deleteTarget.value.id}`, { method: 'DELETE' })
    toast.success('نقش حذف شد', deleteTarget.value.title)
    deleteTarget.value = null
    await Promise.all([refresh(), refreshStats()])
  } catch (err) {
    toast.error('حذف نقش ناموفق بود', extractApiError(err))
  } finally {
    deleting.value = false
  }
}

function changePage(next: number) {
  page.value = next
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

function clearSearch() {
  searchInput.value = ''
  search.value = ''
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
      title="نقش‌ها و سطوح دسترسی"
      description="نقش‌های سازمانی را تعریف کنید و برای هر نقش، مجموعهٔ دقیقی از مجوزهای سامانه را فعال کنید."
    >
      <template #actions>
        <button type="button" class="btn btn-ghost h-10 text-[11.5px]" :disabled="pending" @click="refreshAll()">
          <AppIcon name="refresh" :size="14" :class="pending ? 'animate-spin' : ''" />
          به‌روزرسانی
        </button>
        <button type="button" class="btn btn-primary btn-shine h-10 text-[11.5px]" @click="openCreate">
          <AppIcon name="plus" :size="15" />
          نقش جدید
        </button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatCard label="کل نقش‌ها" :value="roleStats?.meta?.total ?? allRoles.length" icon="shield" tone="brand" hint="سطوح دسترسی تعریف‌شده" :delay="20" />
      <StatCard label="کاربران تخصیص‌یافته" :value="totalAssignedUsers" icon="users" tone="buy" hint="در همهٔ نقش‌ها" :delay="60" />
      <StatCard label="نقش‌های بدون کاربر" :value="unusedRoles" icon="user" tone="warn" hint="آمادهٔ تخصیص" :delay="100" />
      <StatCard label="مجوزهای یکتا" :value="uniquePermissions" icon="key" tone="ok" hint="در حال استفاده" :delay="140" />
    </div>

    <section class="panel p-3.5 sm:p-4">
      <div class="field field-wrap flex h-11 items-center gap-2 !px-3">
        <AppIcon name="search" :size="16" class="text-faint" />
        <input
          v-model="searchInput"
          type="search"
          class="h-full min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none placeholder:text-faint"
          placeholder="جست‌وجو در نام یا عنوان نقش…"
        >
        <button v-if="searchInput" type="button" class="grid size-6 place-items-center rounded-md text-faint hover:bg-white/5 hover:text-ink" aria-label="پاک کردن جست‌وجو" @click="clearSearch">
          <AppIcon name="close" :size="12" />
        </button>
      </div>
    </section>

    <div v-if="error" class="panel p-5">
      <EmptyState icon="alert" title="دریافت نقش‌ها ناموفق بود" :description="extractApiError(error)">
        <button type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="refresh()">تلاش دوباره</button>
      </EmptyState>
    </div>

    <div v-else-if="pending" class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <div v-for="index in 6" :key="index" class="skeleton h-[178px] rounded-[20px]" />
    </div>

    <template v-else-if="data?.items?.length">
      <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <article
          v-for="(role, index) in data.items"
          :key="role.id"
          class="panel group relative overflow-hidden p-4 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25"
          :style="{ animation: 'rise .6s cubic-bezier(0.22,1,0.36,1) both', animationDelay: `${index * 50}ms` }"
        >
          <span class="pointer-events-none absolute -end-8 -top-10 size-28 rounded-full bg-brand/[0.04] blur-2xl" />

          <div class="relative z-10 flex items-start justify-between gap-2">
            <div class="flex min-w-0 items-center gap-2.5">
              <span class="grid size-10 shrink-0 place-items-center rounded-[12px] border border-brand/20 bg-brand/[0.06] text-brand">
                <AppIcon :name="role.name === 'super_admin' ? 'spark' : role.name === 'customer' ? 'user' : 'shield'" :size="18" />
              </span>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <p class="truncate text-[12.5px] font-extrabold text-ink">{{ roleLabel(role.name) }}</p>
                  <span v-if="isSystem(role)" class="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[8px] text-faint">سیستمی</span>
                </div>
                <p class="num mt-0.5 truncate text-[9px] text-faint">{{ role.name }}</p>
              </div>
            </div>

            <div class="flex items-center gap-0.5">
              <button type="button" class="grid size-7 place-items-center rounded-lg border border-white/10 text-faint transition hover:border-brand/30 hover:text-brand" aria-label="مدیریت مجوزها" @click="openPermissions(role)">
                <AppIcon name="key" :size="12" />
              </button>
              <button type="button" class="grid size-7 place-items-center rounded-lg border border-white/10 text-faint transition hover:border-brand/30 hover:text-brand" aria-label="ویرایش نقش" @click="openEdit(role)">
                <AppIcon name="edit" :size="12" />
              </button>
              <button
                type="button"
                class="grid size-7 place-items-center rounded-lg border border-white/10 text-faint transition hover:border-bad/30 hover:text-bad disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-white/10 disabled:hover:text-faint"
                :disabled="!canDelete(role)"
                :title="canDelete(role) ? 'حذف نقش' : 'نقش سیستمی یا دارای کاربر قابل حذف نیست'"
                aria-label="حذف نقش"
                @click="askDelete(role)"
              >
                <AppIcon name="trash" :size="12" />
              </button>
            </div>
          </div>

          <div class="relative z-10 mt-4 grid grid-cols-2 gap-2">
            <div class="rounded-[11px] border border-white/[0.06] bg-white/[0.02] p-2.5">
              <p class="text-[8.5px] text-faint">کاربران</p>
              <p class="num mt-0.5 text-[15px] font-extrabold text-ink">{{ faNum(role.users_count ?? 0) }}</p>
            </div>
            <div class="rounded-[11px] border border-white/[0.06] bg-white/[0.02] p-2.5">
              <p class="text-[8.5px] text-faint">مجوزها</p>
              <p class="num mt-0.5 text-[15px] font-extrabold text-ink">{{ faNum(role.permissions?.length ?? 0) }}</p>
            </div>
          </div>

          <div class="relative z-10 mt-3 flex min-h-6 flex-wrap gap-1">
            <span v-for="permission in (role.permissions ?? []).slice(0, 3)" :key="permission.id" class="chip !h-[20px] !px-2 text-[8px]">
              {{ permission.name }}
            </span>
            <span v-if="(role.permissions?.length ?? 0) > 3" class="chip !h-[20px] !px-2 text-[8px] text-brand/80">
              +{{ faNum((role.permissions?.length ?? 0) - 3) }}
            </span>
            <span v-if="!role.permissions?.length" class="text-[9px] text-faint">هنوز مجوزی تخصیص نیافته است.</span>
          </div>

          <div class="relative z-10 mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[8.5px] text-faint">
            <span class="num">ایجاد: {{ formatDate(role.created_at) }}</span>
            <button type="button" class="font-semibold text-brand/80 transition hover:text-brand" @click="openPermissions(role)">
              مدیریت مجوزها
              <AppIcon name="chevron-left" :size="10" class="inline" />
            </button>
          </div>
        </article>
      </div>

      <section class="panel overflow-hidden">
        <PaginationBar :meta="data.meta" :pending="pending" @change="changePage" />
      </section>
    </template>

    <div v-else class="panel">
      <EmptyState icon="shield" :title="search ? 'نقشی با این عنوان پیدا نشد' : 'هنوز نقشی تعریف نشده'" :description="search ? 'عبارت جست‌وجو را تغییر دهید.' : 'برای تفکیک دسترسی‌ها، اولین نقش سازمانی را بسازید.'">
        <button v-if="search" type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="clearSearch">پاک کردن جست‌وجو</button>
        <button v-else type="button" class="btn btn-primary h-9 text-[10.5px]" @click="openCreate"><AppIcon name="plus" :size="14" /> ساخت نقش</button>
      </EmptyState>
    </div>

    <AppModal
      :open="dialogOpen"
      size="sm"
      :title="isEdit ? 'ویرایش نقش' : 'ساخت نقش جدید'"
      description="شناسهٔ نقش برای API و عنوان آن برای نمایش در رابط کاربری استفاده می‌شود."
      :close-on-overlay="!saving"
      @close="saving ? null : (dialogOpen = false)"
    >
      <form class="space-y-4 p-5" @submit.prevent="saveRole">
        <div>
          <label for="role-title" class="mb-2 block text-[11px] font-semibold text-mute">عنوان نقش</label>
          <input
            id="role-title"
            v-model="form.title"
            class="field"
            :class="{ 'is-invalid': errors.title }"
            type="text"
            autocomplete="off"
            placeholder="مثلاً کارشناس ارزی"
          >
          <p v-if="errors.title" class="mt-1.5 text-[10px] text-bad">{{ errors.title }}</p>
        </div>

        <div>
          <label for="role-name" class="mb-2 flex items-center justify-between text-[11px] font-semibold text-mute">
            شناسهٔ نقش
            <span v-if="isEdit && isSystem(editingRole)" class="text-[9px] font-normal text-warn">شناسهٔ نقش سیستمی قابل تغییر نیست</span>
          </label>
          <input
            id="role-name"
            :value="form.name"
            dir="ltr"
            class="field text-left font-semibold tracking-wide"
            :class="{ 'is-invalid': errors.name }"
            type="text"
            autocomplete="off"
            placeholder="currency_expert"
            :disabled="Boolean(isEdit && editingRole && isSystem(editingRole))"
            @input="onNameInput"
          >
          <p v-if="errors.name" class="mt-1.5 text-[10px] text-bad">{{ errors.name }}</p>
          <p v-else class="mt-1.5 text-[9px] text-faint">فقط حروف کوچک انگلیسی، عدد و زیرخط.</p>
        </div>

        <div v-if="formError" class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.07] px-3.5 py-3 text-[11px] leading-6 text-bad">
          <AppIcon name="alert" :size="14" class="mt-0.5 shrink-0" />
          {{ formError }}
        </div>
      </form>

      <template #footer>
        <div class="flex gap-2">
          <button type="button" class="btn btn-ghost h-11 flex-1 text-[12px]" :disabled="saving" @click="dialogOpen = false">انصراف</button>
          <button type="button" class="btn btn-primary h-11 flex-[1.5] text-[12px]" :disabled="saving" @click="saveRole">
            <svg v-if="saving" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
            </svg>
            <template v-else>
              <AppIcon name="check" :size="15" />
              {{ isEdit ? 'ذخیرهٔ تغییرات' : 'ساخت نقش' }}
            </template>
          </button>
        </div>
      </template>
    </AppModal>

    <AppModal
      :open="permissionOpen"
      variant="sheet"
      size="lg"
      :title="permissionRole ? `مجوزهای ${roleLabel(permissionRole.name)}` : 'مدیریت مجوزها'"
      :description="permissionReadOnly ? 'مجوزهای نقش مدیر ارشد صرفاً برای مشاهده نمایش داده می‌شوند.' : 'مجوزهای موردنیاز این نقش را انتخاب کنید.'"
      :close-on-overlay="!permissionSaving"
      @close="permissionSaving ? null : (permissionOpen = false)"
    >
      <div class="space-y-4 p-4 sm:p-5">
        <div v-if="permissionLoading" class="space-y-2">
          <div v-for="index in 6" :key="index" class="skeleton h-14 rounded-[12px]" />
        </div>

        <template v-else>
          <div v-if="permissionReadOnly" class="flex items-start gap-2 rounded-[12px] border border-warn/25 bg-warn/[0.06] px-3.5 py-3 text-[10.5px] leading-6 text-warn">
            <AppIcon name="lock" :size="14" class="mt-0.5 shrink-0" />
            دسترسی‌های نقش مدیر ارشد سیستمی است و برای جلوگیری از قطع دسترسی، از این بخش قابل تغییر نیست.
          </div>

          <div v-if="permissionError" class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.07] px-3.5 py-3 text-[10.5px] leading-6 text-bad">
            <AppIcon name="alert" :size="14" class="mt-0.5 shrink-0" />
            {{ permissionError }}
          </div>

          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div class="field field-wrap flex h-10 flex-1 items-center gap-2 !px-3">
              <AppIcon name="search" :size="14" class="text-faint" />
              <input v-model="permissionSearch" type="search" class="h-full min-w-0 flex-1 bg-transparent text-[11px] text-ink outline-none placeholder:text-faint" placeholder="جست‌وجوی مجوز…">
            </div>
            <div class="flex items-center gap-2 rounded-[11px] border border-white/[0.07] bg-white/[0.02] px-3 py-2">
              <span class="text-[9.5px] text-faint">انتخاب‌شده</span>
              <span class="num text-[12px] font-extrabold text-brand">{{ faNum(selectedPermissionIds.length) }}</span>
              <span class="text-[9.5px] text-faint">از</span>
              <span class="num text-[11px] font-bold text-ink">{{ faNum(allPermissions.length) }}</span>
            </div>
          </div>

          <div class="space-y-3">
            <section v-for="group in permissionGroups" :key="group.key" class="overflow-hidden rounded-[14px] border border-white/[0.08] bg-white/[0.015]">
              <div class="flex items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                <div class="flex items-center gap-2">
                  <span class="grid size-7 place-items-center rounded-[9px] border" :class="group.meta.tone">
                    <AppIcon :name="group.meta.icon" :size="13" />
                  </span>
                  <div>
                    <p class="text-[11px] font-bold text-ink">{{ group.meta.label }}</p>
                    <p class="num text-[8.5px] text-faint">{{ faNum(groupSelectedCount(group.permissions)) }} از {{ faNum(group.permissions.length) }} مجوز</p>
                  </div>
                </div>

                <button
                  v-if="!permissionReadOnly"
                  type="button"
                  class="text-[9.5px] font-semibold text-brand/80 transition hover:text-brand"
                  @click="toggleGroup(group.permissions)"
                >
                  {{ allGroupSelected(group.permissions) ? 'حذف همه' : 'انتخاب همه' }}
                </button>
              </div>

              <div class="grid gap-1.5 p-2.5 sm:grid-cols-2">
                <button
                  v-for="permission in group.permissions"
                  :key="permission.id"
                  type="button"
                  class="flex items-start gap-2.5 rounded-[10px] border p-2.5 text-start transition"
                  :class="
                    hasPermission(permission.id)
                      ? 'border-brand/25 bg-brand/[0.045]'
                      : 'border-transparent bg-transparent hover:bg-white/[0.03]'
                  "
                  :disabled="permissionReadOnly"
                  @click="togglePermission(permission.id)"
                >
                  <span
                    class="mt-0.5 grid size-4 shrink-0 place-items-center rounded border transition"
                    :class="hasPermission(permission.id) ? 'border-brand bg-brand text-brand-ink' : 'border-white/20'"
                  >
                    <AppIcon v-if="hasPermission(permission.id)" name="check" :size="9" :stroke-width="3.5" />
                  </span>
                  <span class="min-w-0">
                    <span class="block text-[10.5px] font-semibold" :class="hasPermission(permission.id) ? 'text-ink' : 'text-mute'">{{ permission.title }}</span>
                    <span class="mt-0.5 block text-[8.5px] text-faint">{{ permission.name }}</span>
                  </span>
                </button>
              </div>
            </section>

            <p v-if="!permissionGroups.length" class="rounded-[12px] border border-dashed border-white/10 px-4 py-8 text-center text-[10.5px] text-faint">
              مجوزی با این عبارت پیدا نشد.
            </p>
          </div>
        </template>
      </div>

      <template #footer>
        <div class="flex items-center justify-between gap-2">
          <p class="hidden text-[9.5px] text-faint sm:block">
            تغییرات پس از ذخیره روی همهٔ کاربران این نقش اعمال می‌شود.
          </p>
          <div class="flex flex-1 gap-2 sm:flex-none">
            <button type="button" class="btn btn-ghost h-11 flex-1 text-[12px] sm:px-5" :disabled="permissionSaving" @click="permissionOpen = false">بستن</button>
            <button
              v-if="!permissionReadOnly"
              type="button"
              class="btn btn-primary h-11 flex-[1.5] text-[12px] sm:px-5"
              :disabled="permissionSaving || permissionLoading"
              @click="savePermissions"
            >
              <svg v-if="permissionSaving" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
              </svg>
              <template v-else>
                <AppIcon name="check" :size="15" />
                ذخیرهٔ مجوزها
              </template>
            </button>
          </div>
        </div>
      </template>
    </AppModal>

    <ConfirmDialog
      :open="deleteOpen"
      title="حذف نقش"
      :message="deleteTarget ? `آیا از حذف نقش «${deleteTarget.title}» مطمئن هستید؟ این عملیات غیرقابل بازگشت است.` : ''"
      confirm-label="حذف نقش"
      :pending="deleting"
      @close="deleteTarget = null"
      @confirm="confirmDelete"
    />
  </div>
</template>
