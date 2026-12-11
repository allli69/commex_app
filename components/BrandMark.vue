<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
    animated?: boolean
  }>(),
  { size: 64, animated: false },
)
</script>

<template>
  <span
    class="brand-mark shrink-0"
    :class="{ 'is-live': animated }"
    :style="{ width: `${size}px`, height: `${size}px` }"
    aria-hidden="true"
  >
    <img
      src="/images/brand/novex-symbol-transparent.png"
      alt=""
      class="brand-mark__img"
      draggable="false"
    >

    <template v-if="animated">
      <span class="brand-orbit" />
      <span class="brand-orbit reverse" />
    </template>
  </span>
</template>
