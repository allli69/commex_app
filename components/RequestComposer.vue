<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Currency, CurrencyRequest, Paginated } from '~/types/api'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: []; created: [request: CurrencyRequest] }>()

const api = useApi()
const toast = useToast()
const { formatAmount, toLatin } = useFormat()

const currencies = ref<Currency[]>([])
const loadingCurrencies = ref(false)
const loaded = ref(false)
const pending = ref(false)
const submitted = ref(false)
const error = ref('')
const created = ref<CurrencyRequest | null>(null)

const form = reactive({
  type: 'supply' as 'supply' | 'demand',
  currencyId: null as number | null,
  amount: '',
  description: '',
  commitment: false,
})

const selectedCurrency = computed(() => currencies.value.find((item) => item.id === form.currencyId) ?? null)

const activeCurrencies = computed(() => currencies.value.filter((item) => item.is_active))

const amountLatin = computed(() => toLatin(form.amount).replace(/[^\d.]/g, ''))
const amountNumber = computed(() => Number(amountLatin.value))
const amountValid = computed(() => /^\d+(\.\d+)?$/.test(amountLatin.value) && amountNumber.value > 0)
const descriptionLength = computed(() => form.description.trim().length)

const formValid = computed(() => Boolean(form.currencyId) && amountValid.value && form.commitment)

const errors = computed(() => ({
  currency: submitted.value && !form.currencyId ? 'یک ارز را انتخاب کنید.' : '',
  amount: submitted.value && !amountValid.value ? 'مبلغ را به‌صورت عددی و بزرگ‌تر از صفر وارد کنید.' : '',
  commitment: submitted.value && !form.commitment ? 'پذیرش تعهدنامه الزامی است.' : '',
}))

async function loadCurrencies() {
  if (loaded.value || loadingCurrencies.value) return
  loadingCurrencies.value = true

  try {
    const result = await api.request<Paginated<Currency>>('/currencies', {
      method: 'POST',
      body: { per_page: 100, sorts: [{ field: 'sort_order', direction: 'asc' }] },
    })
    currencies.value = result.items ?? []
    loaded.value = true

    if (!form.currencyId && activeCurrencies.value.length) {
      form.currencyId = activeCurrencies.value[0]!.id
    }
  } catch (err) {
    toast.error('دریافت ارزها ناموفق بود', extractApiError(err))
  } finally {
    loadingCurrencies.value = false
  }
}

function onAmountInput(event: Event) {
  const target = event.target as HTMLInputElement
  let value = toLatin(target.value).replace(/[^\d.]/g, '')
  const [integer = '', ...rest] = value.split('.')
  value = rest.length ? `${integer.slice(0, 18)}.${rest.join('').slice(0, 18)}` : integer.slice(0, 18)
  form.amount = value
  target.value = value
}

function reset() {
  form.type = 'supply'
  form.currencyId = activeCurrencies.value[0]?.id ?? null
  form.amount = ''
  form.description = ''
  form.commitment = false
  submitted.value = false
  error.value = ''
  created.value = null
}

function close() {
  emit('close')
}

async function submit() {
  submitted.value = true
  error.value = ''

  if (!formValid.value || pending.value) return

  pending.value = true

  try {
    const result = await api.request<CurrencyRequest>('/requests/insert', {
      method: 'POST',
      body: {
        type: form.type,
        currency_id: form.currencyId,
        amount: amountLatin.value,
        commitment_accepted: true,
        description: form.description.trim() || null,
      },
    })

    created.value = result
    emit('created', result)
    toast.success('درخواست ثبت شد', `کد پیگیری: ${result.tracking_code}`)
  } catch (err) {
    error.value = extractApiError(err, 'ثبت درخواست انجام نشد.')
    toast.error('ثبت درخواست ناموفق بود', error.value)
  } finally {
    pending.value = false
  }
}

async function copyTracking() {
  if (!created.value || !import.meta.client) return
  try {
    await navigator.clipboard.writeText(created.value.tracking_code)
    toast.success('کد پیگیری کپی شد', created.value.tracking_code)
  } catch {
    toast.error('کپی انجام نشد', 'کد را دستی انتخاب کنید.')
  }
}

watch(
  () => props.open,
  (open) => {
    if (open) {
      reset()
      loadCurrencies()
    }
  },
)

watch(
  () => form.currencyId,
  () => {
    if (submitted.value) submitted.value = false
  },
)
</script>

<template>
  <AppModal
    :open="open"
    variant="sheet"
    title="ثبت درخواست جدید"
    description="خرید یا فروش ارز تجاری را با جزئیات دقیق ثبت کنید."
    :close-on-overlay="!pending"
    @close="pending ? null : close()"
  >
    <div v-if="created" class="flex min-h-full flex-col items-center justify-center p-6 text-center sm:p-10">
      <div class="success-ring">
        <AppIcon name="check" :size="34" :stroke-width="2.5" class="text-ok" />
      </div>

      <p class="mt-5 text-[17px] font-extrabold text-ink">درخواست شما ثبت شد</p>
      <p class="mt-1.5 max-w-[38ch] text-[11.5px] leading-6 text-mute">
        درخواست در صف بررسی کارشناسان قرار گرفت. کد پیگیری را برای مراجعات بعدی نگه دارید.
      </p>

      <button
        type="button"
        class="mt-5 flex items-center gap-2 rounded-[14px] border border-brand/25 bg-brand/[0.07] px-4 py-3 transition hover:border-brand/45 hover:bg-brand/10"
        @click="copyTracking"
      >
        <span class="num text-[17px] font-extrabold tracking-wide text-brand">{{ created.tracking_code }}</span>
        <AppIcon name="copy" :size="14" class="text-brand/80" />
      </button>

      <div class="mt-3 flex flex-wrap justify-center gap-2 text-[10px] text-faint">
        <span class="chip !h-[23px]">{{ created.currency?.name }}</span>
        <span class="chip !h-[23px]">{{ formatAmount(created.amount) }} {{ created.currency?.code }}</span>
        <span class="chip !h-[23px]">{{ created.status_label }}</span>
      </div>

      <div class="mt-7 grid w-full max-w-[340px] gap-2">
        <NuxtLink :to="`/requests/${created.id}`" class="btn btn-primary h-11 text-[12px]" @click="close">
          مشاهدهٔ جزئیات درخواست
          <AppIcon name="arrow-left" :size="15" />
        </NuxtLink>
        <button type="button" class="btn btn-ghost h-11 text-[12px]" @click="reset">
          <AppIcon name="plus" :size="15" />
          ثبت درخواست دیگر
        </button>
        <button type="button" class="mt-1 text-[11px] font-semibold text-faint transition hover:text-ink" @click="close">
          بستن
        </button>
      </div>
    </div>

    <form v-else class="space-y-5 p-5 sm:p-6" @submit.prevent="submit">
      <div>
        <label class="mb-2 block text-[11.5px] font-semibold text-mute">نوع درخواست</label>
        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            class="group relative overflow-hidden rounded-[15px] border p-3.5 text-start transition duration-300"
            :class="
              form.type === 'supply'
                ? 'border-sell/45 bg-sell/[0.08] shadow-[0_0_28px_-14px_rgba(255,138,60,0.8)]'
                : 'border-white/10 bg-white/[0.02] hover:border-white/20'
            "
            @click="form.type = 'supply'"
          >
            <div class="flex items-center justify-between">
              <span class="grid size-9 place-items-center rounded-[10px] border" :class="form.type === 'supply' ? 'border-sell/30 bg-sell/10 text-sell' : 'border-white/10 text-mute'">
                <AppIcon name="arrow-up" :size="17" />
              </span>
              <span class="grid size-4 place-items-center rounded-full border" :class="form.type === 'supply' ? 'border-sell bg-sell text-[#1a0c02]' : 'border-white/20'">
                <AppIcon v-if="form.type === 'supply'" name="check" :size="10" :stroke-width="3" />
              </span>
            </div>
            <p class="mt-2 text-[12.5px] font-extrabold" :class="form.type === 'supply' ? 'text-sell' : 'text-ink'">عرضهٔ ارز</p>
            <p class="mt-0.5 text-[9.5px] leading-4 text-faint">قصد فروش ارز تجاری دارم</p>
          </button>

          <button
            type="button"
            class="group relative overflow-hidden rounded-[15px] border p-3.5 text-start transition duration-300"
            :class="
              form.type === 'demand'
                ? 'border-buy/45 bg-buy/[0.08] shadow-[0_0_28px_-14px_rgba(90,169,255,0.8)]'
                : 'border-white/10 bg-white/[0.02] hover:border-white/20'
            "
            @click="form.type = 'demand'"
          >
            <div class="flex items-center justify-between">
              <span class="grid size-9 place-items-center rounded-[10px] border" :class="form.type === 'demand' ? 'border-buy/30 bg-buy/10 text-buy' : 'border-white/10 text-mute'">
                <AppIcon name="arrow-down" :size="17" />
              </span>
              <span class="grid size-4 place-items-center rounded-full border" :class="form.type === 'demand' ? 'border-buy bg-buy text-[#02101f]' : 'border-white/20'">
                <AppIcon v-if="form.type === 'demand'" name="check" :size="10" :stroke-width="3" />
              </span>
            </div>
            <p class="mt-2 text-[12.5px] font-extrabold" :class="form.type === 'demand' ? 'text-buy' : 'text-ink'">تقاضای ارز</p>
            <p class="mt-0.5 text-[9.5px] leading-4 text-faint">به دنبال خرید ارز تجاری هستم</p>
          </button>
        </div>
      </div>

      <div>
        <div class="mb-2 flex items-center justify-between">
          <label class="text-[11.5px] font-semibold text-mute">انتخاب ارز</label>
          <span v-if="loadingCurrencies" class="text-[10px] text-faint">در حال دریافت…</span>
        </div>

        <div v-if="loadingCurrencies" class="grid grid-cols-2 gap-2">
          <div v-for="index in 4" :key="index" class="skeleton h-[58px] rounded-[13px]" />
        </div>

        <div v-else-if="!activeCurrencies.length" class="rounded-[13px] border border-dashed border-white/12 px-4 py-5 text-center text-[10.5px] text-faint">
          ارز فعالی برای انتخاب وجود ندارد.
        </div>

        <div v-else class="grid max-h-[166px] grid-cols-2 gap-2 overflow-y-auto pe-1">
          <button
            v-for="currency in activeCurrencies"
            :key="currency.id"
            type="button"
            class="flex items-center justify-between gap-2 rounded-[13px] border px-3 py-2.5 text-start transition duration-300"
            :class="
              form.currencyId === currency.id
                ? 'border-brand/40 bg-brand/[0.07] shadow-[0_0_24px_-14px_rgba(98,249,252,0.9)]'
                : 'border-white/10 bg-white/[0.02] hover:border-white/20'
            "
            @click="form.currencyId = currency.id"
          >
            <span class="min-w-0">
              <span class="block text-[11.5px] font-bold text-ink">{{ currency.name }}</span>
              <span class="mt-0.5 block text-[9.5px] text-faint">{{ currency.code }}</span>
            </span>
            <span class="grid size-6 place-items-center rounded-full border" :class="form.currencyId === currency.id ? 'border-brand bg-brand text-brand-ink' : 'border-white/15 text-transparent'">
              <AppIcon name="check" :size="11" :stroke-width="3" />
            </span>
          </button>
        </div>
        <p v-if="errors.currency" class="mt-2 text-[10.5px] text-bad">{{ errors.currency }}</p>
      </div>

      <div>
        <div class="mb-2 flex items-center justify-between">
          <label for="request-amount" class="text-[11.5px] font-semibold text-mute">مبلغ</label>
          <span v-if="amountValid" class="text-[10px] text-brand/80">
            {{ formatAmount(amountLatin) }} {{ selectedCurrency?.code }}
          </span>
        </div>

        <div class="field flex items-center gap-2 !px-3" :class="{ 'is-invalid': errors.amount }">
          <span class="grid size-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.02] text-faint">
            <AppIcon name="coins" :size="15" />
          </span>
          <input
            id="request-amount"
            :value="form.amount"
            type="text"
            inputmode="decimal"
            dir="ltr"
            autocomplete="off"
            class="h-full min-w-0 flex-1 bg-transparent text-left text-[15px] font-semibold text-ink outline-none placeholder:font-normal placeholder:text-faint"
            placeholder="0.00"
            @input="onAmountInput"
          >
          <span class="shrink-0 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[9.5px] font-bold text-mute">
            {{ selectedCurrency?.code || '—' }}
          </span>
        </div>
        <p v-if="errors.amount" class="mt-2 text-[10.5px] text-bad">{{ errors.amount }}</p>
        <p v-else class="mt-2 text-[9.5px] leading-5 text-faint">مبلغ تا ۱۸ رقم اعشار بدون افت دقت نگهداری می‌شود.</p>
      </div>

      <div>
        <label for="request-description" class="mb-2 flex items-center justify-between text-[11.5px] font-semibold text-mute">
          توضیحات
          <span class="text-[9.5px] font-normal text-faint">{{ descriptionLength }} / ۱۰۰۰</span>
        </label>
        <textarea
          id="request-description"
          v-model="form.description"
          rows="3"
          maxlength="1000"
          class="field h-auto resize-none !py-3 leading-6"
          placeholder="جزئیات تکمیلی مانند کوتاژ صادراتی، شرایط تسویه یا مستندات…"
        />
      </div>

      <button
        type="button"
        class="flex w-full items-start gap-3 rounded-[14px] border p-3.5 text-start transition duration-300"
        :class="form.commitment ? 'border-brand/35 bg-brand/[0.05]' : 'border-white/10 bg-white/[0.02] hover:border-white/20'"
        role="checkbox"
        :aria-checked="form.commitment"
        @click="form.commitment = !form.commitment"
      >
        <span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition" :class="form.commitment ? 'border-brand bg-brand text-brand-ink' : 'border-white/25'">
          <AppIcon v-if="form.commitment" name="check" :size="12" :stroke-width="3" />
        </span>
        <span class="text-[10.5px] leading-6 text-mute">
          صحت اطلاعات و تعهدنامهٔ عرضه/تقاضای ارز تجاری را می‌پذیرم و مسئولیت مستندات را بر عهده می‌گیرم.
        </span>
      </button>
      <p v-if="errors.commitment" class="-mt-2 text-[10.5px] text-bad">{{ errors.commitment }}</p>

      <Transition name="collapse">
        <div v-if="error" class="flex items-start gap-2 rounded-[12px] border border-bad/30 bg-bad/[0.07] px-3.5 py-3 text-[11px] leading-6 text-bad" role="alert">
          <AppIcon name="alert" :size="14" class="mt-0.5 shrink-0" />
          {{ error }}
        </div>
      </Transition>

      <div class="hidden" />
    </form>

    <template v-if="!created" #footer>
      <div class="flex gap-2">
        <button type="button" class="btn btn-ghost h-11 flex-1 text-[12px]" :disabled="pending" @click="close">انصراف</button>
        <button type="button" class="btn btn-primary btn-shine h-11 flex-[1.6] text-[12px]" :disabled="pending" @click="submit">
          <svg v-if="pending" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          </svg>
          <template v-else>
            ثبت نهایی درخواست
            <AppIcon name="arrow-left" :size="15" />
          </template>
        </button>
      </div>
    </template>
  </AppModal>
</template>
