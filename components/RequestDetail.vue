<script setup lang="ts">
import type { CurrencyRequest } from '~/types/api'

const props = withDefaults(
  defineProps<{
    request: CurrencyRequest
    staff?: boolean
    canClose?: boolean
    canReopen?: boolean
    pending?: boolean
    compact?: boolean
  }>(),
  { staff: false, canClose: false, canReopen: false, pending: false, compact: false },
)

const emit = defineEmits<{
  approve: []
  reject: []
  close: []
  reopen: []
}>()

const { formatAmount, formatRate, formatDate, formatDateTime, statusMeta, typeMeta } = useFormat()
const toast = useToast()
const history = computed(() => props.request.status_history ?? [])

const customerName = computed(() => {
  const customer = props.request.customer
  if (!customer) return '—'
  return customer.name || customer.company_name || 'بدون نام'
})

async function copyCode() {
  if (!import.meta.client) return
  try {
    await navigator.clipboard.writeText(props.request.tracking_code)
    toast.success('کد پیگیری کپی شد', props.request.tracking_code)
  } catch {
    toast.error('کپی انجام نشد', 'به‌صورت دستی کد را انتخاب کنید.')
  }
}
</script>

<template>
  <div :class="compact ? 'space-y-4' : 'grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.8fr)]'">
    <div class="space-y-4">
      <section class="glass-card overflow-hidden">
        <div class="relative z-10 p-5 sm:p-6">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-1.5">
                <TypeBadge :type="request.type" :label="request.type_label" />
                <StatusBadge :status="request.status" :label="request.status_label" pulse />
              </div>

              <button
                type="button"
                class="group mt-3 flex items-center gap-2 text-start"
                :aria-label="`کپی کد پیگیری ${request.tracking_code}`"
                @click="copyCode"
              >
                <span class="num text-[20px] font-extrabold tracking-wide text-ink">{{ request.tracking_code }}</span>
                <span class="grid size-7 place-items-center rounded-lg border border-white/10 text-faint transition group-hover:border-brand/30 group-hover:text-brand">
                  <AppIcon name="copy" :size="13" />
                </span>
              </button>
              <p class="mt-1 text-[10.5px] text-faint">ثبت‌شده در <span class="num">{{ formatDateTime(request.created_at) }}</span></p>
            </div>

            <div class="text-end">
              <p class="text-[10px] text-mute">مبلغ درخواست</p>
              <p class="num mt-1 text-[23px] font-extrabold leading-none text-ink">{{ formatAmount(request.amount) }}</p>
              <p class="mt-1 text-[10.5px] text-faint">{{ request.currency?.name }} ({{ request.currency?.code }})</p>
            </div>
          </div>

          <div class="my-5 hairline" />

          <dl class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div class="rounded-[13px] border border-white/[0.07] bg-white/[0.02] p-3">
              <dt class="text-[9.5px] text-faint">وضعیت</dt>
              <dd class="mt-1 text-[11.5px] font-bold text-ink">{{ request.status_label || statusMeta(request.status).label }}</dd>
            </div>
            <div class="rounded-[13px] border border-white/[0.07] bg-white/[0.02] p-3">
              <dt class="text-[9.5px] text-faint">نوع معامله</dt>
              <dd class="mt-1 text-[11.5px] font-bold text-ink">{{ request.type_label || typeMeta(request.type).label }}</dd>
            </div>
            <div class="rounded-[13px] border border-white/[0.07] bg-white/[0.02] p-3">
              <dt class="text-[9.5px] text-faint">نرخ اعلامی</dt>
              <dd class="num mt-1 text-[11.5px] font-bold" :class="request.rate ? 'text-ok' : 'text-faint'">
                {{ request.rate ? formatRate(request.rate) : 'در انتظار تعیین' }}
              </dd>
            </div>
            <div class="rounded-[13px] border border-white/[0.07] bg-white/[0.02] p-3">
              <dt class="text-[9.5px] text-faint">آخرین به‌روزرسانی</dt>
              <dd class="num mt-1 text-[10.5px] font-semibold text-ink">{{ formatDate(request.updated_at) }}</dd>
            </div>
          </dl>

          <div v-if="request.description" class="mt-4 rounded-[14px] border border-white/[0.07] bg-well/70 p-4">
            <p class="text-[10px] font-semibold text-mute">توضیحات درخواست</p>
            <p class="mt-1.5 text-[11.5px] leading-7 text-ink/90">{{ request.description }}</p>
          </div>

          <div
            v-if="request.rejection_reason"
            class="mt-3 flex items-start gap-2 rounded-[14px] border border-bad/25 bg-bad/[0.07] p-4 text-bad"
          >
            <AppIcon name="alert" :size="16" class="mt-0.5 shrink-0" />
            <div>
              <p class="text-[10.5px] font-bold">دلیل رد درخواست</p>
              <p class="mt-1 text-[11.5px] leading-6 text-bad/90">{{ request.rejection_reason }}</p>
            </div>
          </div>
        </div>
      </section>

      <section v-if="staff && request.customer" class="panel p-5">
        <div class="flex items-center gap-2">
          <span class="grid size-8 place-items-center rounded-[10px] border border-brand/20 bg-brand/[0.06] text-brand">
            <AppIcon name="user" :size="15" />
          </span>
          <div>
            <p class="text-[11.5px] font-bold text-ink">اطلاعات مشتری</p>
            <p class="text-[9.5px] text-faint">تماس مستقیم برای پیگیری پرونده</p>
          </div>
        </div>

        <div class="mt-4 grid gap-2 sm:grid-cols-3">
          <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-3">
            <p class="text-[9.5px] text-faint">نام / شرکت</p>
            <p class="mt-1 truncate text-[11.5px] font-semibold text-ink">{{ customerName }}</p>
          </div>
          <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-3">
            <p class="text-[9.5px] text-faint">موبایل</p>
            <a :href="`tel:${request.customer.mobile}`" class="num mt-1 block text-[11.5px] font-semibold text-brand hover:underline">
              {{ request.customer.mobile }}
            </a>
          </div>
          <div class="rounded-[12px] border border-white/[0.07] bg-white/[0.02] p-3">
            <p class="text-[9.5px] text-faint">شناسه مشتری</p>
            <p class="num mt-1 text-[11.5px] font-semibold text-ink">#{{ request.customer.id }}</p>
          </div>
        </div>
      </section>

      <section v-if="staff" class="panel p-4 sm:p-5">
        <p class="text-[11px] font-bold text-mute">اقدامات بررسی</p>

        <div class="mt-3 flex flex-wrap gap-2">
          <template v-if="request.status === 'pending'">
            <button type="button" class="btn h-11 flex-1 bg-ok text-[#04120b] hover:brightness-110 sm:flex-none sm:px-5" :disabled="pending" @click="emit('approve')">
              <AppIcon name="check" :size="16" :stroke-width="2.2" />
              تأیید و ثبت نرخ
            </button>
            <button type="button" class="btn h-11 flex-1 border border-bad/30 bg-bad/10 text-[12px] text-bad hover:bg-bad/15 sm:flex-none sm:px-5" :disabled="pending" @click="emit('reject')">
              <AppIcon name="close" :size="15" />
              رد درخواست
            </button>
          </template>

          <template v-else-if="(request.status === 'approved' || request.status === 'rejected') && canClose">
            <button type="button" class="btn btn-ghost h-11 text-[12px]" :disabled="pending" @click="emit('close')">
              <AppIcon name="lock" :size="15" />
              بستن پرونده
            </button>
          </template>

          <template v-else-if="request.status === 'closed' && canReopen">
            <button type="button" class="btn btn-ghost h-11 text-[12px]" :disabled="pending" @click="emit('reopen')">
              <AppIcon name="refresh" :size="15" />
              بازگشایی پرونده
            </button>
          </template>

          <span v-else class="text-[10.5px] text-faint">در وضعیت فعلی اقدام بررسی در دسترس نیست.</span>
        </div>
      </section>
    </div>

    <aside class="space-y-4">
      <section class="panel p-5">
        <div class="flex items-center gap-2">
          <span class="grid size-8 place-items-center rounded-[10px] border border-white/10 bg-white/[0.03] text-mute">
            <AppIcon name="clock" :size="15" />
          </span>
          <div>
            <p class="text-[11.5px] font-bold text-ink">تاریخچهٔ وضعیت</p>
            <p class="text-[9.5px] text-faint">مسیر حرکت پرونده</p>
          </div>
        </div>

        <div v-if="history.length" class="relative mt-5 space-y-4">
          <span class="absolute bottom-2 top-2 start-[13px] w-px bg-[linear-gradient(180deg,rgba(98,249,252,0.45),rgba(255,255,255,0.06))]" />

          <div v-for="(item, index) in history" :key="item.id" class="relative flex gap-3">
            <span
              class="relative z-10 mt-0.5 grid size-[27px] shrink-0 place-items-center rounded-full border text-[10px]"
              :class="
                index === history.length - 1
                  ? 'border-brand/40 bg-brand/10 text-brand shadow-[0_0_18px_-5px_rgba(98,249,252,0.8)]'
                  : 'border-white/12 bg-panel text-mute'
              "
            >
              <AppIcon
                :name="statusMeta(item.to_status).icon"
                :size="12"
                :stroke-width="2.2"
              />
            </span>

            <div class="min-w-0 flex-1 pb-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <p class="text-[11px] font-bold text-ink">{{ item.to_status_label }}</p>
                <span v-if="item.from_status_label" class="text-[9px] text-faint">از {{ item.from_status_label }}</span>
              </div>
              <p class="num mt-0.5 text-[9.5px] text-faint">{{ formatDateTime(item.changed_at) }}</p>

              <p v-if="item.description" class="mt-1.5 rounded-[9px] border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5 text-[10px] leading-5 text-mute">
                {{ item.description }}
              </p>

              <div class="mt-1 flex flex-wrap gap-2 text-[9.5px]">
                <span v-if="item.rate" class="text-ok">نرخ: <span class="num">{{ formatRate(item.rate) }}</span></span>
                <span v-if="item.rejection_reason" class="text-bad">دلیل رد ثبت شد</span>
                <span v-if="item.changed_by?.name" class="text-faint">توسط {{ item.changed_by.name }}</span>
              </div>
            </div>
          </div>
        </div>

        <p v-else class="mt-5 rounded-[12px] border border-dashed border-white/10 px-3 py-6 text-center text-[10.5px] text-faint">
          تاریخچه‌ای برای این درخواست ثبت نشده است.
        </p>
      </section>

      <section class="rounded-[20px] border border-brand/15 bg-[linear-gradient(150deg,rgba(98,249,252,0.07),rgba(10,11,14,0.6))] p-4">
        <div class="flex items-center gap-2 text-brand">
          <AppIcon name="shield" :size="15" />
          <p class="text-[10.5px] font-bold">یادآوری امنیتی</p>
        </div>
        <p class="mt-1.5 text-[10px] leading-6 text-mute">
          تغییر وضعیت پرونده‌ها فقط توسط کارشناسان مجاز انجام می‌شود و در تاریخچه ثبت می‌گردد.
        </p>
      </section>
    </aside>
  </div>
</template>
