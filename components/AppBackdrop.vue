<template>
  <div class="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
    <div
      class="dot-grid absolute inset-[-4%] opacity-50 [mask-image:radial-gradient(88%_80%_at_50%_20%,#000_10%,transparent_100%)]"
    />
    <div class="aurora aurora-cyan anim-drift-a opacity-25" />
    <div class="aurora aurora-amber anim-drift-b opacity-20" />
    <div class="aurora aurora-blue anim-drift-c opacity-20" />
    <div class="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,rgba(98,249,252,0.05),transparent_55%)]" />
    <div class="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--color-brand),transparent)] opacity-30" />
    <div class="grain-overlay absolute inset-0" />
  </div>
</template>
