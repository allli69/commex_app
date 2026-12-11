<script setup lang="ts">
withDefaults(
  defineProps<{
    open: boolean
    title: string
    message?: string
    confirmLabel?: string
    cancelLabel?: string
    tone?: 'danger' | 'brand'
    pending?: boolean
    confirmDisabled?: boolean
  }>(),
  {
    message: '',
    confirmLabel: 'تأیید',
    cancelLabel: 'انصراف',
    tone: 'danger',
    pending: false,
    confirmDisabled: false,
  },
)

const emit = defineEmits<{ confirm: []; close: [] }>()
</script>

<template>
  <AppModal :open="open" size="sm" close-on-overlay @close="emit('close')">
    <div class="p-5 text-center sm:p-6">
      <div
        class="mx-auto grid size-14 place-items-center rounded-full border"
        :class="
          tone === 'danger'
            ? 'border-bad/30 bg-bad/10 text-bad shadow-[0_0_36px_-8px_rgba(255,100,100,0.55)]'
            : 'border-brand/30 bg-brand/10 text-brand shadow-[0_0_36px_-8px_rgba(34,211,238,0.55)]'
        "
      >
        <AppIcon :name="tone === 'danger' ? 'alert' : 'info'" :size="24" />
      </div>

      <h2 class="mt-4 text-[15px] font-extrabold text-ink">{{ title }}</h2>
      <p v-if="message" class="mx-auto mt-2 max-w-[36ch] text-[11.5px] leading-6 text-mute">{{ message }}</p>

      <slot />

      <div class="mt-5 grid grid-cols-2 gap-2">
        <button type="button" class="btn btn-ghost h-11 text-[12.5px]" :disabled="pending" @click="emit('close')">
          {{ cancelLabel }}
        </button>
        <button
          type="button"
          class="btn h-11 text-[12.5px]"
          :class="tone === 'danger' ? 'bg-bad text-[#fff] hover:brightness-110' : 'btn-primary'"
          :disabled="pending || confirmDisabled"
          @click="emit('confirm')"
        >
          <svg v-if="pending" class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" stroke-width="3" stroke-linecap="round" />
          </svg>
          <span v-else>{{ confirmLabel }}</span>
        </button>
      </div>
    </div>
  </AppModal>
</template>
