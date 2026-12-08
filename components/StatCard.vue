<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    value: number | string
    hint?: string
    icon?: string
    tone?: 'brand' | 'ok' | 'warn' | 'buy' | 'sell' | 'mute' | 'bad'
    to?: string
    delay?: number
  }>(),
  { hint: '', icon: 'trend', tone: 'brand', to: '', delay: 0 },
)

const toneClass = computed(() => {
  switch (props.tone) {
    case 'ok':
      return 'border-ok/20 bg-ok/[0.07] text-ok shadow-[0_0_30px_-14px_rgba(70,217,147,0.75)]'
    case 'warn':
      return 'border-warn/20 bg-warn/[0.07] text-warn shadow-[0_0_30px_-14px_rgba(242,193,78,0.75)]'
    case 'buy':
      return 'border-buy/20 bg-buy/[0.07] text-buy shadow-[0_0_30px_-14px_rgba(90,169,255,0.75)]'
    case 'sell':
      return 'border-sell/20 bg-sell/[0.07] text-sell shadow-[0_0_30px_-14px_rgba(255,138,60,0.75)]'
    case 'bad':
      return 'border-bad/20 bg-bad/[0.07] text-bad shadow-[0_0_30px_-14px_rgba(255,100,100,0.75)]'
    case 'mute':
      return 'border-white/12 bg-white/[0.04] text-mute'
    default:
      return 'border-brand/20 bg-brand/[0.07] text-brand shadow-[0_0_30px_-14px_rgba(98,249,252,0.75)]'
  }
})

const tag = computed(() => (props.to ? 'NuxtLink' : 'div'))
</script>

<template>
  <component
    :is="tag"
    :to="to || undefined"
    class="panel group relative overflow-hidden p-4 transition duration-300 hover:-translate-y-1 hover:border-brand/25 sm:p-5"
    :class="to ? 'cursor-pointer' : ''"
    :style="{ animation: 'rise 0.6s cubic-bezier(0.22,1,0.36,1) both', animationDelay: `${delay}ms` }"
  >
    <span class="pointer-events-none absolute -left-8 -top-10 size-24 rounded-full bg-brand/[0.05] blur-2xl transition group-hover:bg-brand/[0.11]" />

    <div class="relative z-10 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-[11.5px] font-semibold text-mute">{{ label }}</p>
        <p class="mt-2 text-[25px] font-extrabold leading-none text-ink">
          <AnimatedNumber v-if="typeof value === 'number'" :value="value" />
          <span v-else class="num">{{ value }}</span>
        </p>
        <p v-if="hint" class="mt-2 text-[10.5px] leading-5 text-faint">{{ hint }}</p>
      </div>

      <span class="grid size-10 shrink-0 place-items-center rounded-[13px] border" :class="toneClass">
        <AppIcon :name="icon" :size="18" />
      </span>
    </div>

    <span class="absolute inset-x-4 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgba(98,249,252,0.18),transparent)] opacity-0 transition group-hover:opacity-100" />
  </component>
</template>
