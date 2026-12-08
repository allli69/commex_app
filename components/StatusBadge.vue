<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    status?: string | null
    label?: string
    size?: 'sm' | 'md'
    pulse?: boolean
  }>(),
  { status: null, label: '', size: 'md', pulse: false },
)

const { statusMeta } = useFormat()

const meta = computed(() => statusMeta(props.status))

const toneClass = computed(() => {
  switch (meta.value.tone) {
    case 'warn':
      return 'border-warn/25 bg-warn/10 text-warn'
    case 'ok':
      return 'border-ok/25 bg-ok/10 text-ok'
    case 'bad':
      return 'border-bad/25 bg-bad/10 text-bad'
    default:
      return 'border-white/12 bg-white/[0.04] text-mute'
  }
})

const dotClass = computed(() => {
  switch (meta.value.tone) {
    case 'warn':
      return 'bg-warn shadow-[0_0_8px_rgba(242,193,78,0.9)]'
    case 'ok':
      return 'bg-ok shadow-[0_0_8px_rgba(70,217,147,0.9)]'
    case 'bad':
      return 'bg-bad shadow-[0_0_8px_rgba(255,100,100,0.9)]'
    default:
      return 'bg-mute'
  }
})
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 rounded-full border font-semibold"
    :class="[toneClass, size === 'sm' ? 'h-[23px] px-2 text-[10px]' : 'h-[27px] px-2.5 text-[10.5px]']"
  >
    <span class="relative flex size-1.5 items-center justify-center">
      <span class="size-1.5 rounded-full" :class="dotClass" />
      <span v-if="pulse && status === 'pending'" class="absolute inset-0 rounded-full border border-warn/70 animate-[pulse-ring_2s_ease-out_infinite]" />
    </span>
    {{ label || meta.label }}
  </span>
</template>
