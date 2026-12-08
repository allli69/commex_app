<script setup lang="ts">
import { computed } from 'vue'
import type { CurrencyRequest } from '~/types/api'

const props = withDefaults(
  defineProps<{
    request: CurrencyRequest
    to?: string
    staff?: boolean
    delay?: number
    compact?: boolean
  }>(),
  { to: '', staff: false, delay: 0, compact: false },
)

const { formatAmount, formatRate, formatDate, typeMeta } = useFormat()

const tag = computed(() => (props.to ? 'NuxtLink' : 'div'))
const customerName = computed(() => props.request.customer?.name || props.request.customer?.company_name || 'مشتری')
</script>

<template>
  <component
    :is="tag"
    :to="to || undefined"
    class="panel group relative block overflow-hidden p-4 transition duration-300 hover:-translate-y-0.5 hover:border-brand/25 hover:bg-white/[0.035]"
    :style="{ animation: 'rise .6s cubic-bezier(0.22,1,0.36,1) both', animationDelay: `${delay}ms` }"
  >
    <span class="pointer-events-none absolute -end-6 -top-8 size-24 rounded-full bg-brand/[0.04] blur-2xl transition group-hover:bg-brand/[0.1]" />

    <div class="relative z-10 flex items-start justify-between gap-3">
      <div class="flex min-w-0 items-start gap-3">
        <span
          class="grid size-11 shrink-0 place-items-center rounded-[13px] border border-white/10 bg-[linear-gradient(150deg,rgba(98,249,252,0.14),rgba(20,23,27,0.9))] text-[11px] font-extrabold tracking-wide text-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]"
        >
          {{ request.currency?.code || '—' }}
        </span>

        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-1.5">
            <TypeBadge :type="request.type" :label="request.type_label" size="sm" />
            <StatusBadge :status="request.status" :label="request.status_label" size="sm" pulse />
          </div>

          <p class="mt-1.5 truncate text-[12px] font-bold text-ink">
            {{ request.currency?.name || request.currency?.code || 'ارز' }}
            <span class="mx-1 text-faint">·</span>
            <span class="num text-[10.5px] font-medium text-mute">{{ request.tracking_code }}</span>
          </p>

          <p v-if="staff" class="mt-1 truncate text-[10.5px] text-mute">
            {{ customerName }}
            <span class="mx-1 text-faint">·</span>
            <span class="num">{{ request.customer?.mobile }}</span>
          </p>
        </div>
      </div>

      <div class="shrink-0 text-end">
        <p class="num text-[15px] font-extrabold leading-tight text-ink">{{ formatAmount(request.amount) }}</p>
        <p class="mt-0.5 text-[9.5px] text-faint">{{ request.currency?.code }}</p>
      </div>
    </div>

    <div v-if="!compact" class="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
      <div class="flex items-center gap-3 text-[9.5px] text-faint">
        <span class="inline-flex items-center gap-1">
          <AppIcon name="calendar" :size="11" />
          <span class="num">{{ formatDate(request.created_at) }}</span>
        </span>
        <span v-if="request.rate" class="inline-flex items-center gap-1 text-ok/90">
          <AppIcon name="trend" :size="11" />
          نرخ <span class="num">{{ formatRate(request.rate) }}</span>
        </span>
      </div>

      <span v-if="to" class="inline-flex items-center gap-1 text-[10px] font-semibold text-brand/80 transition group-hover:text-brand">
        جزئیات
        <AppIcon name="arrow-left" :size="12" class="transition group-hover:-translate-x-0.5" />
      </span>
    </div>

    <div v-else class="relative z-10 mt-2 flex items-center justify-between text-[9.5px] text-faint">
      <span class="num">{{ formatDate(request.created_at) }}</span>
      <span class="inline-flex items-center gap-1">
        <span class="size-1 rounded-full" :class="typeMeta(request.type).tone === 'sell' ? 'bg-sell' : 'bg-buy'" />
        {{ typeMeta(request.type).label }}
      </span>
    </div>
  </component>
</template>
