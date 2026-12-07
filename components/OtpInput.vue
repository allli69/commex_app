<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: string
    length?: number
    invalid?: boolean
    disabled?: boolean
  }>(),
  { length: 6, invalid: false, disabled: false },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  complete: [value: string]
}>()

const boxes = ref<HTMLInputElement[]>([])
const shaking = ref(false)
let shakeTimer: ReturnType<typeof setTimeout> | null = null

const chars = computed(() =>
  Array.from({ length: props.length }, (_, index) => props.modelValue[index] ?? ''),
)

function toLatin(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

function focusBox(index: number) {
  const target = boxes.value[Math.max(0, Math.min(props.length - 1, index))]
  target?.focus()
  target?.select()
}

function setBox(el: Element | ComponentPublicInstance | null, index: number) {
  if (el instanceof HTMLInputElement) boxes.value[index] = el
}

function emitValue(value: string) {
  const clean = value.replace(/\D/g, '').slice(0, props.length)
  emit('update:modelValue', clean)
  if (clean.length === props.length) emit('complete', clean)
}

function onInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement
  const digits = toLatin(input.value).replace(/\D/g, '')
  input.value = ''

  if (!digits) return

  const current = props.modelValue.split('')
  const start = Math.min(index, current.length)

  digits.split('').forEach((digit, offset) => {
    if (start + offset < props.length) current[start + offset] = digit
  })

  emitValue(current.join(''))
  focusBox(start + digits.length)
}

function onKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace') {
    event.preventDefault()
    const current = props.modelValue.split('')

    if (current[index]) {
      current.splice(index, 1)
      emitValue(current.join(''))
      focusBox(Math.max(0, current.length - 1))
    } else if (index > 0) {
      current.splice(index - 1, 1)
      emitValue(current.join(''))
      focusBox(index - 1)
    }
    return
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    focusBox(index - 1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    focusBox(index + 1)
  }
}

function onPaste(event: ClipboardEvent) {
  event.preventDefault()
  const text = toLatin(event.clipboardData?.getData('text') ?? '').replace(/\D/g, '').slice(0, props.length)
  if (!text) return

  emitValue(text)
  focusBox(text.length)
}

function triggerShake() {
  if (shakeTimer) clearTimeout(shakeTimer)
  shaking.value = false
  requestAnimationFrame(() => {
    shaking.value = true
    shakeTimer = setTimeout(() => {
      shaking.value = false
    }, 520)
  })
}

watch(
  () => props.invalid,
  (invalid) => {
    if (invalid) triggerShake()
  },
)

onMounted(() => {
  nextTick(() => focusBox(props.modelValue.length))
})

onBeforeUnmount(() => {
  if (shakeTimer) clearTimeout(shakeTimer)
})
</script>

<template>
  <div
    class="flex items-center gap-2"
    :class="{ 'otp-shake': shaking }"
    dir="ltr"
    @paste="onPaste"
  >
    <input
      v-for="(char, index) in chars"
      :key="index"
      :ref="(el) => setBox(el, index)"
      :value="char"
      class="otp-box"
      :class="{ 'is-filled': Boolean(char), 'is-invalid': invalid }"
      :disabled="disabled"
      type="text"
      inputmode="numeric"
      autocomplete="one-time-code"
      maxlength="1"
      :aria-label="`رقم ${index + 1} کد یکبار مصرف`"
      @input="onInput(index, $event)"
      @keydown="onKeydown(index, $event)"
      @focus="($event.target as HTMLInputElement).select()"
    >
  </div>
</template>
