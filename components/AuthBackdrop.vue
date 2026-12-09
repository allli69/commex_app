<script setup lang="ts">
interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  a: number
}

const canvasEl = ref<HTMLCanvasElement | null>(null)
const pointer = reactive({ x: 50, y: 34, active: false })
const { resolved } = useTheme()

let ctx: CanvasRenderingContext2D | null = null
let particles: Particle[] = []
let frame = 0
let width = 0
let height = 0
let reduced = false
let visible = true
const mouse = { x: -9999, y: -9999 }

function seedParticles() {
  const count = Math.min(88, Math.max(26, Math.round((width * height) / 28000)))

  particles = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.26,
    vy: (Math.random() - 0.5) * 0.26,
    r: Math.random() * 1.5 + 0.55,
    a: Math.random() * 0.4 + 0.12,
  }))
}

function paint() {
  if (!ctx) return

  const light = resolved.value === 'light'
  ctx.clearRect(0, 0, width, height)

  const linkDistance = Math.min(145, Math.max(92, width / 11))

  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i]!

    for (let j = i + 1; j < particles.length; j += 1) {
      const q = particles[j]!
      const dx = p.x - q.x
      const dy = p.y - q.y
      const distance = Math.hypot(dx, dy)

      if (distance < linkDistance) {
        ctx.strokeStyle = light
          ? `rgba(14, 116, 144, ${(1 - distance / linkDistance) * 0.14})`
          : `rgba(98, 249, 252, ${(1 - distance / linkDistance) * 0.1})`
        ctx.lineWidth = 0.6
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(q.x, q.y)
        ctx.stroke()
      }
    }

    const mx = p.x - mouse.x
    const my = p.y - mouse.y
    const mouseDistance = Math.hypot(mx, my)

    if (mouseDistance < 180 && mouseDistance > 0.01) {
      const force = (1 - mouseDistance / 180) * 0.055
      p.vx += (mx / mouseDistance) * force
      p.vy += (my / mouseDistance) * force
    }

    p.vx = Math.max(-0.9, Math.min(0.9, p.vx * 0.995))
    p.vy = Math.max(-0.9, Math.min(0.9, p.vy * 0.995))
    p.x += p.vx
    p.y += p.vy

    if (p.x < -20) p.x = width + 20
    if (p.x > width + 20) p.x = -20
    if (p.y < -20) p.y = height + 20
    if (p.y > height + 20) p.y = -20

    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fillStyle = light ? `rgba(14, 116, 144, ${p.a + 0.1})` : `rgba(190, 252, 255, ${p.a})`
    ctx.fill()
  }

  if (mouse.x > -999) {
    const glow = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 170)
    glow.addColorStop(0, light ? 'rgba(14, 116, 144, 0.08)' : 'rgba(98, 249, 252, 0.06)')
    glow.addColorStop(1, light ? 'rgba(14, 116, 144, 0)' : 'rgba(98, 249, 252, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(mouse.x - 170, mouse.y - 170, 340, 340)
  }
}

function loop() {
  if (!visible || reduced) return
  paint()
  frame = requestAnimationFrame(loop)
}

function resize() {
  const el = canvasEl.value
  if (!el) return

  width = window.innerWidth
  height = window.innerHeight
  const dpr = Math.min(window.devicePixelRatio || 1, 2)

  el.width = Math.floor(width * dpr)
  el.height = Math.floor(height * dpr)
  el.style.width = `${width}px`
  el.style.height = `${height}px`

  ctx = el.getContext('2d')
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  seedParticles()

  if (reduced) paint()
}

function onPointerMove(event: PointerEvent) {
  mouse.x = event.clientX
  mouse.y = event.clientY
  pointer.x = (event.clientX / Math.max(1, window.innerWidth)) * 100
  pointer.y = (event.clientY / Math.max(1, window.innerHeight)) * 100
  pointer.active = true
}

function onVisibilityChange() {
  visible = document.visibilityState === 'visible'
  if (visible && !reduced) {
    cancelAnimationFrame(frame)
    loop()
  }
}

const gridStyle = computed(() => ({
  transform: `translate3d(${(pointer.x - 50) * 0.45}px, ${(pointer.y - 50) * 0.45}px, 0)`,
}))

const spotlightStyle = computed(() => {
  const light = resolved.value === 'light'
  const rgb = light ? '14, 116, 144' : '98, 249, 252'
  const strength = light ? '0.1' : '0.09'

  return {
    background: `radial-gradient(560px circle at ${pointer.x}% ${pointer.y}%, rgba(${rgb}, ${strength}), transparent 62%)`,
    opacity: pointer.active ? '1' : '0.55',
  }
})

watch(resolved, () => {
  if (reduced) paint()
})

onMounted(() => {
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resize()

  window.addEventListener('resize', resize, { passive: true })
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)

  if (!reduced) loop()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<template>
  <div class="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
    <div
      class="dot-grid absolute inset-[-6%] opacity-90 transition-transform duration-500 ease-out [mask-image:radial-gradient(82%_72%_at_50%_34%,#000_18%,transparent_100%)]"
      :style="gridStyle"
    />

    <div class="aurora aurora-cyan anim-drift-a" />
    <div class="aurora aurora-amber anim-drift-b" />
    <div class="aurora aurora-blue anim-drift-c" />

    <div class="absolute inset-0 transition-opacity duration-500" :style="spotlightStyle" />

    <canvas ref="canvasEl" class="absolute inset-0 opacity-80" />

    <div class="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--color-brand),transparent)] opacity-35" />
    <div class="auth-fade-bottom absolute inset-x-0 bottom-0 h-1/3" />
    <div class="grain-overlay absolute inset-0" />
  </div>
</template>
