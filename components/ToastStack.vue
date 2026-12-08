<script setup lang="ts">
import { computed } from 'vue'

const { toasts, remove } = useToast()

const toneMap: Record<string, { icon: string; classes: string; bar: string }> = {
  success: { icon: 'check', classes: 'text-ok', bar: 'bg-ok' },
  error: { icon: 'alert', classes: 'text-bad', bar: 'bg-bad' },
  warning: { icon: 'alert', classes: 'text-warn', bar: 'bg-warn' },
  info: { icon: 'info', classes: 'text-brand', bar: 'bg-brand' },
  progress: { icon: 'clock', classes: 'text-brand', bar: 'bg-brand' },
}

const visible = computed(() => toasts.value)
</script>

<template>
  <Teleport to="body">
    <TransitionGroup
      name="toast"
      tag="div"
      class="fixed bottom-4 end-4 z-[120] flex w-[calc(100%-2rem)] max-w-[360px] flex-col gap-2 max-lg:bottom-[86px]"
    >
      <div
        v-for="item in visible"
        :key="item.id"
        class="glass-card relative overflow-hidden rounded-[18px] border border-white/10 !shadow-[0_24px_60px_-20px_rgba(0,0,0,0.95)]"
      >
        <span class="absolute inset-y-0 start-0 w-[3px]" :class="toneMap[item.tone]?.bar ?? 'bg-brand'" />
        <div class="flex items-start gap-3 p-3.5 ps-4">
          <span
            class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border border-current/20 bg-current/10"
            :class="toneMap[item.tone]?.classes"
          >
            <AppIcon :name="toneMap[item.tone]?.icon ?? 'info'" :size="14" :stroke-width="2" />
          </span>

          <div class="min-w-0 flex-1">
            <p class="text-[12px] font-bold text-ink">{{ item.title }}</p>
            <p v-if="item.message" class="mt-0.5 text-[10.5px] leading-5 text-mute">{{ item.message }}</p>
          </div>

          <button
            type="button"
            class="grid size-6 shrink-0 place-items-center rounded-md text-faint transition hover:bg-white/5 hover:text-ink"
            aria-label="بستن پیام"
            @click="remove(item.id)"
          >
            <AppIcon name="close" :size="12" />
          </button>
        </div>
      </div>
    </TransitionGroup>
  </Teleport>
</template>
