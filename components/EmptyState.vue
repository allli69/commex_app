<script setup lang="ts">
withDefaults(
  defineProps<{
    icon?: string
    title: string
    description?: string
    compact?: boolean
  }>(),
  { icon: 'spark', description: '', compact: false },
)
</script>

<template>
  <div class="flex flex-col items-center justify-center px-5 text-center" :class="compact ? 'py-8' : 'py-14'">
    <div class="relative grid size-[74px] place-items-center">
      <span class="absolute inset-0 rounded-full border border-brand/15" />
      <span class="absolute inset-2 rounded-full border border-dashed border-white/10 anim-[orbit_22s_linear_infinite]" />
      <span class="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.13),transparent_68%)]" />
      <span class="relative grid size-11 place-items-center rounded-2xl border border-brand/25 bg-brand/[0.07] text-brand shadow-[0_0_26px_-6px_rgba(34,211,238,0.5)]">
        <AppIcon :name="icon" :size="21" />
      </span>
    </div>

    <p class="mt-4 text-[14px] font-extrabold text-ink">{{ title }}</p>
    <p v-if="description" class="mt-1.5 max-w-[42ch] text-[11.5px] leading-6 text-mute">{{ description }}</p>

    <div v-if="$slots.default" class="mt-4">
      <slot />
    </div>
  </div>
</template>
