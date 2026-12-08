<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    description?: string
  }>(),
  { eyebrow: '', description: '' },
)
</script>

<template>
  <div class="anim-rise flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <span v-if="eyebrow" class="eyebrow">{{ eyebrow }}</span>
      <h1 class="mt-2 text-[22px] font-extrabold leading-9 text-ink sm:text-[26px]">{{ title }}</h1>
      <p v-if="description" class="mt-1.5 max-w-[68ch] text-[12px] leading-6 text-mute">{{ description }}</p>
    </div>

    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>
  </div>
</template>
