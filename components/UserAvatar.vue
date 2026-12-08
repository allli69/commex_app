<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    src?: string | null
    name?: string
    size?: number
    online?: boolean
    ring?: boolean
  }>(),
  { src: null, name: 'کاربر کامکس', size: 40, online: false, ring: true },
)

const failed = ref(false)

watch(() => props.src, () => {
  failed.value = false
})

const initials = computed(() => {
  const name = props.name?.trim()
  if (!name || name === 'کاربر کامکس') return 'ک'
  const parts = name.split(/\s+/).filter(Boolean)
  if (!parts.length) return 'ک'
  return parts.slice(0, 2).map((part) => part.charAt(0)).join('')
})
</script>

<template>
  <span
    class="relative inline-grid shrink-0 place-items-center overflow-visible rounded-full"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <span
      class="absolute inset-0 overflow-hidden rounded-full border border-white/15 bg-[linear-gradient(145deg,rgba(98,249,252,0.24),rgba(20,23,27,0.9)_58%,rgba(255,138,60,0.16))]"
      :class="ring ? 'ring-1 ring-brand/20' : ''"
    >
      <img
        v-if="src && !failed"
        :src="src"
        :alt="name"
        class="h-full w-full object-cover"
        referrerpolicy="no-referrer"
        @error="failed = true"
      >
      <span
        v-else
        class="grid h-full w-full place-items-center font-extrabold text-ink"
        :style="{ fontSize: `${Math.max(11, Math.round(size * 0.32))}px` }"
      >
        {{ initials }}
      </span>
    </span>

    <span
      v-if="online"
      class="absolute -bottom-0.5 -start-0.5 size-3 rounded-full border-2 border-bg bg-ok shadow-[0_0_10px_rgba(70,217,147,0.85)]"
    />
  </span>
</template>
