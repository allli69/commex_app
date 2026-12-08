<script setup lang="ts">
import { computed } from 'vue'
import type { PaginationMeta } from '~/types/api'

const props = defineProps<{
  meta: PaginationMeta | null | undefined
  pending?: boolean
}>()

const emit = defineEmits<{ change: [page: number] }>()

const { toFa } = useFormat()

const pageItems = computed<(number | 'ellipsis')[]>(() => {
  const meta = props.meta
  if (!meta || meta.last_page <= 1) return []

  const total = meta.last_page
  const current = meta.current_page
  const pages = new Set<number>([1, total, current, current - 1, current + 1])
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page))
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((page) => pages.add(page))

  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b)
  const items: (number | 'ellipsis')[] = []

  sorted.forEach((page, index) => {
    if (index > 0 && page - (sorted[index - 1] ?? 0) > 1) items.push('ellipsis')
    items.push(page)
  })

  return items
})

const rangeLabel = computed(() => {
  const meta = props.meta
  if (!meta || !meta.total) return 'موردی برای نمایش نیست'
  return `نمایش ${toFa(meta.from ?? 0)} تا ${toFa(meta.to ?? 0)} از ${toFa(meta.total)} مورد`
})
</script>

<template>
  <div v-if="meta" class="flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3.5 sm:flex-row">
    <p class="text-[10.5px] text-faint">{{ rangeLabel }}</p>

    <div v-if="pageItems.length" class="flex items-center gap-1">
      <button
        type="button"
        class="grid size-8 place-items-center rounded-[9px] border border-white/10 text-mute transition hover:border-white/20 hover:text-ink disabled:opacity-30"
        :disabled="meta.current_page <= 1 || pending"
        aria-label="صفحهٔ قبل"
        @click="emit('change', meta.current_page - 1)"
      >
        <AppIcon name="chevron-right" :size="14" />
      </button>

      <template v-for="(item, index) in pageItems" :key="`${item}-${index}`">
        <span v-if="item === 'ellipsis'" class="px-1 text-[11px] text-faint">…</span>
        <button
          v-else
          type="button"
          class="num grid size-8 place-items-center rounded-[9px] border text-[11px] font-bold transition"
          :class="
            item === meta.current_page
              ? 'border-brand/40 bg-brand/10 text-brand shadow-[0_0_18px_-8px_rgba(98,249,252,0.9)]'
              : 'border-transparent text-mute hover:border-white/10 hover:bg-white/[0.04] hover:text-ink'
          "
          :disabled="pending"
          @click="emit('change', item)"
        >
          {{ toFa(item) }}
        </button>
      </template>

      <button
        type="button"
        class="grid size-8 place-items-center rounded-[9px] border border-white/10 text-mute transition hover:border-white/20 hover:text-ink disabled:opacity-30"
        :disabled="meta.current_page >= meta.last_page || pending"
        aria-label="صفحهٔ بعد"
        @click="emit('change', meta.current_page + 1)"
      >
        <AppIcon name="chevron-left" :size="14" />
      </button>
    </div>
  </div>
</template>
