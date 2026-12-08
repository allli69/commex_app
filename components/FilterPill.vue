<script setup lang="ts">
withDefaults(
  defineProps<{
    active?: boolean
    label: string
    count?: number | null
    tone?: 'brand' | 'warn' | 'ok' | 'bad' | 'mute' | 'buy' | 'sell'
  }>(),
  { active: false, count: null, tone: 'brand' },
)

const toneClass: Record<string, string> = {
  brand: 'border-brand/40 bg-brand/10 text-brand',
  warn: 'border-warn/40 bg-warn/10 text-warn',
  ok: 'border-ok/40 bg-ok/10 text-ok',
  bad: 'border-bad/40 bg-bad/10 text-bad',
  mute: 'border-white/20 bg-white/[0.07] text-ink',
  buy: 'border-buy/40 bg-buy/10 text-buy',
  sell: 'border-sell/40 bg-sell/10 text-sell',
}
</script>

<template>
  <button
    type="button"
    class="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold transition duration-300"
    :class="active ? toneClass[tone] : 'border-white/10 bg-white/[0.025] text-mute hover:border-white/20 hover:text-ink'"
  >
    {{ label }}
    <span v-if="count !== null && count !== undefined" class="num rounded-full bg-black/25 px-1.5 text-[9.5px]" :class="active ? '' : 'text-faint'">
      {{ count.toLocaleString('fa-IR') }}
    </span>
  </button>
</template>
