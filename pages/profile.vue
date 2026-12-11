<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { User } from '~/types/api'

definePageMeta({ middleware: 'auth', layout: 'app', title: 'پروفایل' })

useHead({ title: 'پروفایل | نووکس' })

const api = useApi()
const toast = useToast()
const { user, logout } = useAuth()
const { setMode } = useTheme()
const { formatDate, roleLabel, toFa } = useFormat()

const saving = ref(false)
const deleteOpen = ref(false)
const deleting = ref(false)
const deleteConfirm = ref('')
const saveError = ref('')

const { data: profile, pending, error, refresh } = await useAsyncData('profile', () => api.request<User>('/profile'))

const form = reactive({
  firstName: '',
  lastName: '',
  companyName: '',
  displayMode: 'auto',
})

function syncForm(data: User | null | undefined) {
  if (!data) return
  form.firstName = data.first_name ?? ''
  form.lastName = data.last_name ?? ''
  form.companyName = data.company_name ?? ''
  form.displayMode = data.display_mode || 'auto'
  setMode(form.displayMode as 'auto' | 'day' | 'night')
}

watch(profile, syncForm, { immediate: true })

const displayName = computed(() => {
  const full = [form.firstName, form.lastName].filter(Boolean).join(' ').trim()
  return full || profile.value?.mobile || 'کاربر نووکس'
})

const completion = computed(() => {
  if (profile.value?.profile_completed) return 100
  let score = 20
  if (form.firstName.trim()) score += 30
  if (form.lastName.trim()) score += 30
  if (form.companyName.trim()) score += 20
  return Math.min(95, score)
})

const displayModes = [
  { value: 'auto', label: 'خودکار', desc: 'هماهنگ با تنظیمات دستگاه', icon: 'spark' },
  { value: 'day', label: 'روشن', desc: 'پس‌زمینهٔ روشن و خوانا', icon: 'sun' },
  { value: 'night', label: 'تیره', desc: 'پس‌زمینهٔ تیره و کم‌نور', icon: 'moon' },
]

function selectMode(value: string) {
  form.displayMode = value
  setMode(value as 'auto' | 'day' | 'night')
}

const deleteValid = computed(() => deleteConfirm.value.trim() === 'حذف')

async function save() {
  if (saving.value) return
  saveError.value = ''
  saving.value = true

  try {
    const updated = await api.request<User>('/profile', {
      method: 'PUT',
      body: {
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        company_name: form.companyName.trim(),
        display_mode: form.displayMode,
      },
    })

    profile.value = updated
    syncForm(updated)

    const fullName = [updated.first_name, updated.last_name].filter(Boolean).join(' ').trim()
    if (user.value) {
      user.value = {
        ...user.value,
        name: fullName || user.value.name,
        firstName: updated.first_name ?? '',
        lastName: updated.last_name ?? '',
        companyName: updated.company_name ?? '',
        profileCompleted: Boolean(updated.profile_completed),
        displayMode: updated.display_mode,
      }
    }

    toast.success('پروفایل ذخیره شد', 'اطلاعات حساب شما با موفقیت به‌روزرسانی شد.')
  } catch (err) {
    saveError.value = extractApiError(err, 'ذخیرهٔ پروفایل انجام نشد.')
    toast.error('ذخیرهٔ پروفایل ناموفق بود', saveError.value)
  } finally {
    saving.value = false
  }
}

async function deleteAccount() {
  if (!deleteValid.value || deleting.value) return
  deleting.value = true

  try {
    await api.request<null>('/profile', { method: 'DELETE' })
    toast.success('حساب حذف شد', 'در حال خروج از حساب کاربری…')
    await logout()
  } catch (err) {
    toast.error('حذف حساب ناموفق بود', extractApiError(err))
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      eyebrow="حساب کاربری"
      title="پروفایل"
      description="اطلاعات هویتی و تجاری خود را کامل نگه دارید تا بررسی درخواست‌ها سریع‌تر انجام شود."
    >
      <template #actions>
        <button type="button" class="btn btn-primary btn-shine h-10 text-[11.5px]" :disabled="saving || pending" @click="save">
          <svg v-if="saving" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          </svg>
          <AppIcon v-else name="check" :size="15" />
          ذخیرهٔ تغییرات
        </button>
      </template>
    </PageHeader>

    <div v-if="pending" class="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.8fr)]">
      <div class="skeleton h-[520px] rounded-[24px]" />
      <div class="skeleton h-[360px] rounded-[20px]" />
    </div>

    <div v-else-if="error" class="panel p-6">
      <EmptyState icon="alert" title="دریافت پروفایل ناموفق بود" :description="extractApiError(error)">
        <button type="button" class="btn btn-ghost h-9 text-[10.5px]" @click="refresh()">تلاش دوباره</button>
      </EmptyState>
    </div>

    <div v-else class="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.8fr)]">
      <div class="space-y-4">
        <section class="glass-card overflow-hidden">
          <div class="relative z-10 p-5 sm:p-6">
            <div class="flex items-center gap-2">
              <span class="grid size-8 place-items-center rounded-[10px] border border-brand/20 bg-brand/[0.06] text-brand">
                <AppIcon name="user" :size="15" />
              </span>
              <div>
                <p class="text-[12px] font-bold text-ink">اطلاعات شخصی و تجاری</p>
                <p class="text-[9.5px] text-faint">این اطلاعات در پرونده‌های شما نمایش داده می‌شود.</p>
              </div>
            </div>

            <form class="mt-5 space-y-4" @submit.prevent="save">
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label for="first-name" class="mb-2 block text-[11px] font-semibold text-mute">نام</label>
                  <input id="first-name" v-model="form.firstName" class="field" type="text" autocomplete="given-name" placeholder="مثلاً آوا">
                </div>
                <div>
                  <label for="last-name" class="mb-2 block text-[11px] font-semibold text-mute">نام خانوادگی</label>
                  <input id="last-name" v-model="form.lastName" class="field" type="text" autocomplete="family-name" placeholder="مثلاً رضایی">
                </div>
              </div>

              <div>
                <label for="company" class="mb-2 block text-[11px] font-semibold text-mute">نام شرکت</label>
                <div class="field field-wrap flex items-center gap-2 !px-0">
                  <span class="ps-4 text-faint"><AppIcon name="building" :size="17" /></span>
                  <input
                    id="company"
                    v-model="form.companyName"
                    class="h-full min-w-0 flex-1 bg-transparent pe-3 text-[14px] text-ink outline-none placeholder:text-faint"
                    type="text"
                    autocomplete="organization"
                    placeholder="نام شرکت یا برند تجاری"
                  >
                </div>
              </div>

              <div>
                <label class="mb-2 block text-[11px] font-semibold text-mute">تم رنگی سامانه</label>
                <div class="grid gap-2 sm:grid-cols-3">
                  <button
                    v-for="mode in displayModes"
                    :key="mode.value"
                    type="button"
                    class="rounded-[13px] border p-3 text-start transition duration-300"
                    :class="
                      form.displayMode === mode.value
                        ? 'border-brand/40 bg-brand/[0.06] shadow-[0_0_24px_-14px_rgba(34,211,238,0.9)]'
                        : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                    "
                    @click="selectMode(mode.value)"
                  >
                    <div class="flex items-center justify-between">
                      <AppIcon :name="mode.icon" :size="15" :class="form.displayMode === mode.value ? 'text-brand' : 'text-mute'" />
                      <span class="grid size-3.5 place-items-center rounded-full border" :class="form.displayMode === mode.value ? 'border-brand bg-brand text-brand-ink' : 'border-white/20'">
                        <AppIcon v-if="form.displayMode === mode.value" name="check" :size="8" :stroke-width="3.5" />
                      </span>
                    </div>
                    <span
                      class="theme-preview mt-2.5 block"
                      :class="`is-${mode.value}`"
                      aria-hidden="true"
                    >
                      <span class="theme-preview-bar" />
                      <span class="theme-preview-bar short" />
                    </span>
                    <p class="mt-2 text-[11px] font-bold" :class="form.displayMode === mode.value ? 'text-brand' : 'text-ink'">{{ mode.label }}</p>
                    <p class="mt-0.5 text-[9px] text-faint">{{ mode.desc }}</p>
                  </button>
                </div>
                <p class="mt-2 text-[9.5px] leading-5 text-faint">
                  تغییر تم بلافاصله روی کل سامانه اعمال می‌شود و با ذخیره، برای حساب شما نگه داشته می‌شود.
                </p>
              </div>

              <Transition name="collapse">
                <div v-if="saveError" class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.07] px-3.5 py-3 text-[11px] leading-6 text-bad">
                  <AppIcon name="alert" :size="14" class="mt-0.5 shrink-0" />
                  {{ saveError }}
                </div>
              </Transition>

              <div class="flex justify-end pt-1">
                <button type="submit" class="btn btn-primary h-10 text-[11.5px]" :disabled="saving">
                  <AppIcon v-if="!saving" name="check" :size="14" />
                  ذخیرهٔ اطلاعات
                </button>
              </div>
            </form>
          </div>
        </section>

        <section class="panel p-5">
          <div class="flex items-center gap-2">
            <span class="grid size-8 place-items-center rounded-[10px] border border-white/10 bg-white/[0.03] text-mute">
              <AppIcon name="lock" :size="15" />
            </span>
            <div>
              <p class="text-[12px] font-bold text-ink">اطلاعات هویتی</p>
              <p class="text-[9.5px] text-faint">برای تغییر این موارد با پشتیبانی در ارتباط باشید.</p>
            </div>
          </div>

          <dl class="mt-4 grid gap-2 sm:grid-cols-3">
            <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-3">
              <dt class="text-[9.5px] text-faint">شماره موبایل</dt>
              <dd class="num mt-1 text-[11.5px] font-semibold text-ink">{{ profile?.mobile }}</dd>
            </div>
            <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-3">
              <dt class="text-[9.5px] text-faint">کد ملی</dt>
              <dd class="num mt-1 text-[11.5px] font-semibold text-ink">{{ profile?.national_code || 'ثبت نشده' }}</dd>
            </div>
            <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-3">
              <dt class="text-[9.5px] text-faint">تاریخ تولد</dt>
              <dd class="num mt-1 text-[11.5px] font-semibold text-ink">{{ profile?.birth_date ? formatDate(profile.birth_date) : 'ثبت نشده' }}</dd>
            </div>
          </dl>
        </section>

        <section class="rounded-[20px] border border-bad/20 bg-bad/[0.035] p-5">
          <div class="flex items-center gap-2 text-bad">
            <AppIcon name="alert" :size="15" />
            <p class="text-[11.5px] font-bold">حذف حساب کاربری</p>
          </div>
          <p class="mt-1.5 text-[10.5px] leading-6 text-mute">
            با حذف حساب، دسترسی شما به سامانه قطع می‌شود و همهٔ توکن‌های فعال ابطال می‌گردند. این عملیات غیرقابل بازگشت است.
          </p>
          <button type="button" class="btn mt-3 h-9 border border-bad/30 bg-bad/10 text-[10.5px] text-bad hover:bg-bad/15" @click="deleteOpen = true">
            <AppIcon name="trash" :size="13" />
            درخواست حذف حساب
          </button>
        </section>
      </div>

      <aside class="space-y-4">
        <section class="glass-card overflow-hidden">
          <div class="relative z-10 p-5 text-center">
            <div class="relative mx-auto w-fit">
              <UserAvatar :src="profile?.avatar" :name="displayName" :size="78" online />
              <span class="absolute -bottom-1 -start-1 grid size-6 place-items-center rounded-full border border-bg bg-ok text-[#04120b]">
                <AppIcon name="check" :size="11" :stroke-width="3" />
              </span>
            </div>

            <p class="mt-3 text-[15px] font-extrabold text-ink">{{ displayName }}</p>
            <p class="mt-1 text-[10.5px] text-mute">{{ form.companyName || 'بدون نام شرکت' }}</p>

            <div class="mt-3 flex flex-wrap justify-center gap-1.5">
              <span v-for="role in profile?.roles" :key="role.id" class="chip !h-[22px] !px-2.5 text-[9.5px]">
                {{ roleLabel(role.name) }}
              </span>
            </div>

            <div class="mt-4 rounded-[13px] border border-white/[0.07] bg-white/[0.02] p-3 text-start">
              <div class="flex items-center justify-between text-[10px]">
                <span class="text-mute">تکمیل پروفایل</span>
                <span class="num font-bold text-brand">{{ toFa(completion) }}٪</span>
              </div>
              <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div class="bar-brand h-full rounded-full transition-all duration-700" :style="{ width: `${completion}%` }" />
              </div>
            </div>
          </div>
        </section>

        <section class="panel p-4">
          <div class="flex items-center justify-between border-b border-white/[0.06] pb-3">
            <span class="text-[10px] text-faint">شماره موبایل</span>
            <span class="num text-[10.5px] font-semibold text-ink">{{ profile?.mobile }}</span>
          </div>
          <div class="flex items-center justify-between border-b border-white/[0.06] py-3">
            <span class="text-[10px] text-faint">وضعیت حساب</span>
            <span class="inline-flex items-center gap-1 text-[10px] font-semibold" :class="profile?.is_active ? 'text-ok' : 'text-bad'">
              <span class="size-1.5 rounded-full" :class="profile?.is_active ? 'bg-ok' : 'bg-bad'" />
              {{ profile?.is_active ? 'فعال' : 'غیرفعال' }}
            </span>
          </div>
          <div class="flex items-center justify-between border-b border-white/[0.06] py-3">
            <span class="text-[10px] text-faint">تأیید موبایل</span>
            <span class="text-[10px] font-semibold" :class="profile?.mobile_verified_at ? 'text-ok' : 'text-warn'">
              {{ profile?.mobile_verified_at ? 'تأییدشده' : 'تأییدنشده' }}
            </span>
          </div>
          <div class="flex items-center justify-between pt-3">
            <span class="text-[10px] text-faint">تاریخ عضویت</span>
            <span class="num text-[10.5px] font-semibold text-ink">{{ formatDate(profile?.created_at) }}</span>
          </div>
        </section>

        <section class="rounded-[20px] border border-brand/15 panel-tint p-4">
          <div class="flex items-center gap-2 text-brand">
            <AppIcon name="shield" :size="14" />
            <p class="text-[10px] font-bold">حریم خصوصی</p>
          </div>
          <p class="mt-1.5 text-[9.5px] leading-6 text-mute">
            اطلاعات تماس شما فقط برای بررسی و پیگیری پرونده‌ها در اختیار کارشناسان مجاز قرار می‌گیرد.
          </p>
        </section>
      </aside>
    </div>

    <ConfirmDialog
      :open="deleteOpen"
      title="حذف حساب کاربری"
      message="برای تأیید، عبارت «حذف» را وارد کنید. این عملیات غیرقابل بازگشت است."
      confirm-label="حذف نهایی حساب"
      :pending="deleting"
      :confirm-disabled="!deleteValid"
      @close="deleteOpen = false"
      @confirm="deleteAccount"
    >
      <input
        v-model="deleteConfirm"
        type="text"
        class="field mt-4 text-center text-[13px]"
        placeholder="حذف"
        aria-label="تأیید حذف حساب"
      >
    </ConfirmDialog>
  </div>
</template>
