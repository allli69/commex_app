<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    value: number
    duration?: number
    suffix?: string
  }>(),
  { duration: 900, suffix: '' },
)

const { toFa } = useFormat()
const display = ref(props.value)
let frame = 0

const formatted = computed(() => `${toFa(Math.round(display.value).toLocaleString('en-US'))}${props.suffix}`)

function animate() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || props.value === 0) {
    display.value = props.value
    return
  }

  display.value = 0
  const start = performance.now()

  const tick = (now: number) => {
    const progress = Math.min(1, (now - start) / props.duration)
    const eased = 1 - Math.pow(1 - progress, 3)
    display.value = props.value * eased

    if (progress < 1) frame = requestAnimationFrame(tick)
    else display.value = props.value
  }

  frame = requestAnimationFrame(tick)
}

onMounted(animate)
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <span class="num">{{ formatted }}</span>
</template>
