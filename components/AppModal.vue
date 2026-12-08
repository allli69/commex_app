<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title?: string
    description?: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
    variant?: 'center' | 'sheet'
    closeOnOverlay?: boolean
  }>(),
  { title: '', description: '', size: 'md', variant: 'center', closeOnOverlay: true },
)

const emit = defineEmits<{ close: [] }>()

const sizeClass = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'max-w-[420px]'
    case 'lg':
      return 'max-w-[720px]'
    case 'xl':
      return 'max-w-[920px]'
    default:
      return 'max-w-[560px]'
  }
})

let previousOverflow = ''

function lockScroll(lock: boolean) {
  if (!import.meta.client) return

  if (lock) {
    previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = previousOverflow
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && props.open) emit('close')
}

function onOverlay() {
  if (props.closeOnOverlay) emit('close')
}

watch(
  () => props.open,
  (open) => {
    lockScroll(open)
    if (!import.meta.client) return

    if (open) window.addEventListener('keydown', onKeydown)
    else window.removeEventListener('keydown', onKeydown)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener('keydown', onKeydown)
    lockScroll(false)
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open"
        class="fixed inset-0 z-[90] flex bg-[#03040588] backdrop-blur-[6px]"
        :class="variant === 'sheet' ? 'items-stretch justify-start' : 'items-center justify-center p-4'"
        role="presentation"
        @click.self="onOverlay"
      >
        <section
          class="modal-panel relative flex w-full flex-col overflow-hidden border border-white/10 bg-[linear-gradient(180deg,rgba(20,23,27,0.98),rgba(9,10,13,0.99))] shadow-[0_40px_120px_-30px_rgba(0,0,0,1)]"
          :class="
            variant === 'sheet'
              ? 'modal-sheet ms-auto h-full max-w-[600px] rounded-s-[26px] sm:rounded-s-[30px]'
              : ['rounded-[24px]', sizeClass]
          "
          role="dialog"
          aria-modal="true"
        >
          <span class="pointer-events-none absolute inset-x-8 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(98,249,252,0.55),transparent)]" />

          <header v-if="title || $slots.header" class="relative z-10 flex items-start justify-between gap-3 border-b border-white/[0.07] px-5 py-4 sm:px-6">
            <slot name="header">
              <div class="min-w-0">
                <h2 class="text-[16px] font-extrabold leading-7 text-ink">{{ title }}</h2>
                <p v-if="description" class="mt-0.5 text-[11.5px] leading-5 text-mute">{{ description }}</p>
              </div>
            </slot>

            <button
              type="button"
              class="grid size-9 shrink-0 place-items-center rounded-[10px] border border-white/10 bg-white/[0.03] text-mute transition hover:border-white/20 hover:bg-white/[0.07] hover:text-ink"
              aria-label="بستن"
              @click="emit('close')"
            >
              <AppIcon name="close" :size="16" />
            </button>
          </header>

          <div class="relative z-10 min-h-0 flex-1 overflow-y-auto">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="relative z-10 border-t border-white/[0.07] bg-black/20 px-5 py-4 sm:px-6">
            <slot name="footer" />
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
