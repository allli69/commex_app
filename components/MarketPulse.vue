<script setup lang="ts">
const steps = [
  { title: 'ثبت درخواست', desc: 'خرید یا فروش ارز', x: 34, y: 92 },
  { title: 'تطبیق هوشمند', desc: 'طرف مقابل معتبر', x: 210, y: 28 },
  { title: 'تسویهٔ امن', desc: 'انتقال با نظارت', x: 386, y: 92 },
]

const active = ref(0)
const reduced = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const flowPath = 'M34 92 C 110 92, 118 28, 210 28 S 310 92, 386 92'

onMounted(() => {
  reduced.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced.value) return

  timer = setInterval(() => {
    active.value = (active.value + 1) % steps.length
  }, 2800)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <div class="glass-card overflow-hidden">
    <div class="relative z-10 p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <span class="live-dot" />
          <span class="text-[12px] font-bold text-ink/90">مسیر یک درخواست</span>
        </div>
        <span class="chip !h-[22px] !px-2.5 text-[10px] text-faint">نمایشی</span>
      </div>

      <div class="mt-3">
        <div class="relative h-[104px]">
          <svg viewBox="0 0 420 120" class="absolute inset-0 h-full w-full" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="commex-flow" x1="0" y1="0" x2="420" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0" style="stop-color: var(--color-brand); stop-opacity: 0.18" />
              <stop offset="0.5" style="stop-color: var(--color-brand); stop-opacity: 0.85" />
              <stop offset="1" style="stop-color: var(--color-sell); stop-opacity: 0.55" />
            </linearGradient>
            <filter id="commex-glow" x="-120%" y="-120%" width="340%" height="340%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path :d="flowPath" stroke="url(#commex-flow)" stroke-width="1.4" stroke-dasharray="3 8" class="flow-dash" />

          <g v-for="(step, index) in steps" :key="step.title">
            <circle
              :cx="step.x"
              :cy="step.y"
              r="21"
              class="flow-halo"
              :class="{ 'is-active': active === index }"
            />
            <circle
              :cx="step.x"
              :cy="step.y"
              r="15"
              class="flow-node"
              :class="{ 'is-active': active === index }"
            />
            <circle
              :cx="step.x"
              :cy="step.y"
              r="4.5"
              class="flow-core"
              :class="{ 'is-active': active === index }"
            />
          </g>

          <circle v-if="!reduced" r="3.4" style="fill: var(--color-brand)" filter="url(#commex-glow)">
            <animateMotion :dur="`${6.4}s`" repeatCount="indefinite" :path="flowPath" />
          </circle>
          </svg>
        </div>

        <div class="grid grid-cols-3 gap-2">
          <div
            v-for="(step, index) in steps"
            :key="step.title"
            class="text-center transition-all duration-500"
            :class="active === index ? 'opacity-100' : 'opacity-45'"
          >
            <p class="text-[11.5px] font-bold text-ink">{{ step.title }}</p>
            <p class="mt-0.5 text-[10px] text-faint">{{ step.desc }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
