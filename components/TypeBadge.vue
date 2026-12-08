<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    type?: string | null
    label?: string
    size?: 'sm' | 'md'
  }>(),
  { type: null, label: '', size: 'md' },
)

const { typeMeta } = useFormat()

const meta = computed(() => typeMeta(props.type))

const toneClass = computed(() => {
  switch (meta.value.tone) {
    case 'sell':
      return 'border-sell/25 bg-sell/10 text-sell'
    case 'buy':
      return 'border-buy/25 bg-buy/10 text-buy'
    default:
      return 'border-white/12 bg-white/[0.04] text-mute'
  }
})
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full border font-semibold"
    :class="[toneClass, size === 'sm' ? 'h-[23px] px-2 text-[10px]' : 'h-[27px] px-2.5 text-[10.5px]']"
  >
    <AppIcon :name="meta.icon" :size="size === 'sm' ? 11 : 12" :stroke-width="2" />
    {{ label || meta.label }}
  </span>
</template>
