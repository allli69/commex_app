<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { CurrencyRequest } from '~/types/api'

type ActionMode = 'approve' | 'reject' | 'close' | 'reopen'

const props = defineProps<{
  open: boolean
  mode: ActionMode
  request: CurrencyRequest | null
  pending?: boolean
}>()

const emit = defineEmits<{
  close: []
  confirm: [payload: { rate?: string; description?: string; rejection_reason?: string }]
}>()

const { formatAmount, toLatin } = useFormat()
const submitted = ref(false)

const form = reactive({
  rate: '',
  description: '',
  rejectionReason: '',
})

const meta = computed(() => {
  switch (props.mode) {
    case 'approve':
      return {
        title: 'تأیید درخواست',
        description: 'نرخ نهایی معامله را ثبت کنید. پس از تأیید، امکان تغییر نرخ از این مسیر وجود ندارد.',
        confirm: 'تأیید و ثبت نرخ',
        icon: 'check',
        tone: 'ok',
      }
    case 'reject':
      return {
        title: 'رد درخواست',
        description: 'دلیل رد برای مشتری نمایش داده می‌شود. لطفاً توضیح شفاف و قابل پیگیری بنویسید.',
        confirm: 'ثبت رد درخواست',
        icon: 'close',
        tone: 'bad',
      }
    case 'close':
      return {
        title: 'بستن پرونده',
        description: 'پرونده پس از انجام معامله بسته می‌شود و در وضعیت بسته‌شده قرار می‌گیرد.',
        confirm: 'بستن پرونده',
        icon: 'lock',
        tone: 'mute',
      }
    default:
      return {
        title: 'بازگشایی پرونده',
        description: 'پرونده به وضعیت در انتظار بررسی برمی‌گردد و نرخ و دلیل رد قبلی پاک می‌شود.',
        confirm: 'بازگشایی پرونده',
        icon: 'refresh',
        tone: 'brand',
      }
  }
})

const rateLatin = computed(() => toLatin(form.rate).replace(/[^\d.]/g, ''))
const rateValid = computed(() => /^\d+(\.\d+)?$/.test(rateLatin.value) && Number(rateLatin.value) > 0)

const canConfirm = computed(() => {
  if (props.pending) return false
  if (props.mode === 'approve') return rateValid.value
  if (props.mode === 'reject') return form.rejectionReason.trim().length >= 3
  return true
})

const fieldError = computed(() => {
  if (!submitted.value) return ''
  if (props.mode === 'approve' && !rateValid.value) return 'نرخ باید عددی و بزرگ‌تر از صفر باشد.'
  if (props.mode === 'reject' && form.rejectionReason.trim().length < 3) return 'دلیل رد را وارد کنید (حداقل ۳ کاراکتر).'
  return ''
})

function reset() {
  form.rate = ''
  form.description = ''
  form.rejectionReason = ''
  submitted.value = false
}

function close() {
  emit('close')
}

function submit() {
  submitted.value = true
  if (!canConfirm.value) return

  const payload: { rate?: string; description?: string; rejection_reason?: string } = {}

  if (props.mode === 'approve') {
    payload.rate = rateLatin.value
    if (form.description.trim()) payload.description = form.description.trim()
  } else if (props.mode === 'reject') {
    payload.rejection_reason = form.rejectionReason.trim()
  } else if (form.description.trim()) {
    payload.description = form.description.trim()
  }

  emit('confirm', payload)
}

watch(
  () => props.open,
  (open) => {
    if (open) reset()
  },
)
</script>

<template>
  <AppModal :open="open" size="sm" :close-on-overlay="!pending" @close="pending ? null : close()">
    <div class="p-5 sm:p-6">
      <div class="flex items-start gap-3">
        <span
          class="grid size-11 shrink-0 place-items-center rounded-[13px] border"
          :class="{
            'border-ok/25 bg-ok/10 text-ok': meta.tone === 'ok',
            'border-bad/25 bg-bad/10 text-bad': meta.tone === 'bad',
            'border-white/15 bg-white/[0.04] text-mute': meta.tone === 'mute',
            'border-brand/25 bg-brand/10 text-brand': meta.tone === 'brand',
          }"
        >
          <AppIcon :name="meta.icon" :size="20" />
        </span>

        <div class="min-w-0">
          <h2 class="text-[15px] font-extrabold text-ink">{{ meta.title }}</h2>
          <p class="mt-1 text-[10.5px] leading-5 text-mute">{{ meta.description }}</p>
        </div>
      </div>

      <div v-if="request" class="mt-4 rounded-[13px] border border-white/[0.07] bg-white/[0.02] p-3">
        <div class="flex items-center justify-between gap-2">
          <div class="min-w-0">
            <p class="truncate text-[11px] font-bold text-ink">{{ request.currency?.name }} — {{ request.type_label }}</p>
            <p class="num mt-0.5 text-[9.5px] text-faint">{{ request.tracking_code }}</p>
          </div>
          <p class="num shrink-0 text-[11.5px] font-bold text-ink">{{ formatAmount(request.amount) }} <span class="text-[9px] text-faint">{{ request.currency?.code }}</span></p>
        </div>
      </div>

      <form class="mt-4 space-y-3.5" @submit.prevent="submit">
        <div v-if="mode === 'approve'">
          <label for="action-rate" class="mb-2 block text-[11px] font-semibold text-mute">نرخ نهایی (به ازای هر واحد)</label>
          <div class="field flex items-center gap-2 !px-3" :class="{ 'is-invalid': fieldError }">
            <AppIcon name="trend" :size="16" class="text-faint" />
            <input
              id="action-rate"
              v-model="form.rate"
              dir="ltr"
              type="text"
              inputmode="decimal"
              class="h-full min-w-0 flex-1 bg-transparent text-left text-[15px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-faint"
              placeholder="45000.00"
              autocomplete="off"
            >
            <span class="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[9px] font-bold text-mute">ریال</span>
          </div>
        </div>

        <div v-if="mode === 'reject'">
          <label for="action-reason" class="mb-2 block text-[11px] font-semibold text-mute">دلیل رد درخواست</label>
          <textarea
            id="action-reason"
            v-model="form.rejectionReason"
            rows="3"
            maxlength="1000"
            class="field h-auto resize-none !py-3 leading-6"
            :class="{ 'is-invalid': fieldError }"
            placeholder="مثلاً: مدارک ارائه‌شده برای بررسی کافی نیست."
          />
        </div>

        <div v-if="mode !== 'reject'">
          <label for="action-description" class="mb-2 flex items-center justify-between text-[11px] font-semibold text-mute">
            توضیح تکمیلی
            <span class="text-[9px] font-normal text-faint">اختیاری</span>
          </label>
          <textarea
            id="action-description"
            v-model="form.description"
            rows="2"
            maxlength="1000"
            class="field h-auto resize-none !py-3 leading-6"
            :placeholder="mode === 'approve' ? 'نرخ پس از بررسی مدارک تعیین شد…' : 'توضیح کوتاه برای تاریخچهٔ پرونده…'"
          />
        </div>

        <p v-if="fieldError" class="text-[10.5px] text-bad">{{ fieldError }}</p>
      </form>
    </div>

    <template #footer>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost h-11 flex-1 text-[12px]" :disabled="pending" @click="close">انصراف</button>
        <button
          type="button"
          class="btn h-11 flex-[1.5] text-[12px]"
          :class="{
            'bg-ok text-[#04120b] hover:brightness-110': meta.tone === 'ok',
            'bg-bad text-[#fff] hover:brightness-110': meta.tone === 'bad',
            'btn-ghost': meta.tone === 'mute',
            'btn-primary': meta.tone === 'brand',
          }"
          :disabled="pending"
          @click="submit"
        >
          <svg v-if="pending" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          </svg>
          <span v-else>{{ meta.confirm }}</span>
        </button>
      </div>
    </template>
  </AppModal>
</template>
