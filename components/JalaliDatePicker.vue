<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { d2j, j2d, jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** Gregorian date in `YYYY-MM-DD` form (same contract as a native date input). */
    modelValue?: string | null
    placeholder?: string
    variant?: 'field' | 'pill'
    clearable?: boolean
    /** Gregorian `YYYY-MM-DD` lower/upper bounds. */
    min?: string
    max?: string
    ariaLabel?: string
  }>(),
  {
    modelValue: '',
    placeholder: 'انتخاب تاریخ',
    variant: 'field',
    clearable: true,
    min: '',
    max: '',
    ariaLabel: 'انتخاب تاریخ',
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const { toFa } = useFormat()

const monthNames = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
]

const weekDays = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

const open = ref(false)
const mode = ref<'days' | 'months' | 'years'>('days')
const viewYear = ref(1400)
const viewMonth = ref(1)
const triggerRef = ref<HTMLButtonElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const panelStyle = ref<Record<string, string>>({})

function parseIso(value: string | null | undefined): { gy: number; gm: number; gd: number } | null {
  if (!value) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
  if (!match) return null
  const gy = Number(match[1])
  const gm = Number(match[2])
  const gd = Number(match[3])
  if (!gy || gm < 1 || gm > 12 || gd < 1 || gd > 31) return null
  return { gy, gm, gd }
}

function isoFromJalali(jy: number, jm: number, jd: number): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd)
  return `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`
}

function todayJalali() {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const parts = formatter.formatToParts(new Date())
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value)
  return toJalaali(part('year'), part('month'), part('day'))
}

const selectedJalali = computed(() => {
  const iso = parseIso(props.modelValue)
  if (!iso) return null
  try {
    return toJalaali(iso.gy, iso.gm, iso.gd)
  } catch {
    return null
  }
})

const selectedJdn = computed(() => {
  const jalali = selectedJalali.value
  return jalali ? j2d(jalali.jy, jalali.jm, jalali.jd) : null
})

const minJdn = computed(() => {
  const iso = parseIso(props.min)
  if (!iso) return null
  const j = toJalaali(iso.gy, iso.gm, iso.gd)
  return j2d(j.jy, j.jm, j.jd)
})

const maxJdn = computed(() => {
  const iso = parseIso(props.max)
  if (!iso) return null
  const j = toJalaali(iso.gy, iso.gm, iso.gd)
  return j2d(j.jy, j.jm, j.jd)
})

const today = ref(todayJalali())
const todayJdn = computed(() => j2d(today.value.jy, today.value.jm, today.value.jd))

const yearRangeStart = computed(() => Math.floor(viewYear.value / 12) * 12)
const yearOptions = computed(() =>
  Array.from({ length: 12 }, (_, index) => yearRangeStart.value + index),
)

const daysGrid = computed(() => {
  const firstJdn = j2d(viewYear.value, viewMonth.value, 1)
  const first = toGregorian(viewYear.value, viewMonth.value, 1)
  const weekday = new Date(first.gy, first.gm - 1, first.gd).getDay()
  const offset = (weekday + 1) % 7

  return Array.from({ length: 42 }, (_, index) => {
    const jdn = firstJdn - offset + index
    const day = d2j(jdn)
    return {
      ...day,
      jdn,
      inMonth: day.jy === viewYear.value && day.jm === viewMonth.value,
      isToday: jdn === todayJdn.value,
      disabled:
        (minJdn.value !== null && jdn < minJdn.value) ||
        (maxJdn.value !== null && jdn > maxJdn.value),
    }
  })
})

const displayValue = computed(() => {
  const jalali = selectedJalali.value
  if (!jalali) return ''
  return toFa(
    `${jalali.jy}/${String(jalali.jm).padStart(2, '0')}/${String(jalali.jd).padStart(2, '0')}`,
  )
})

function syncView() {
  today.value = todayJalali()
  const jalali = selectedJalali.value ?? today.value
  viewYear.value = jalali.jy
  viewMonth.value = jalali.jm
  mode.value = 'days'
}

function updatePosition() {
  if (!import.meta.client || !triggerRef.value) return

  const rect = triggerRef.value.getBoundingClientRect()
  const width = 272
  const gap = 8
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth
  const viewportHeight = window.innerHeight
  const height = panelRef.value?.offsetHeight ?? 336

  let left = rect.right - width
  left = Math.max(8, Math.min(left, viewportWidth - width - 8))

  let top = rect.bottom + gap
  if (top + height > viewportHeight - 8 && rect.top - gap - height >= 8) {
    top = rect.top - gap - height
  }
  top = Math.max(8, Math.min(top, viewportHeight - height - 8))

  panelStyle.value = {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
    width: `${width}px`,
  }
}

function onPointerDown(event: MouseEvent) {
  const target = event.target as Node
  if (panelRef.value?.contains(target) || triggerRef.value?.contains(target)) return
  closePanel()
}

function onViewportChange() {
  closePanel()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') closePanel()
}

function bindListeners() {
  if (!import.meta.client) return
  document.addEventListener('mousedown', onPointerDown, true)
  window.addEventListener('resize', onViewportChange)
  window.addEventListener('scroll', onViewportChange, true)
  window.addEventListener('keydown', onKeydown)
}

function unbindListeners() {
  if (!import.meta.client) return
  document.removeEventListener('mousedown', onPointerDown, true)
  window.removeEventListener('resize', onViewportChange)
  window.removeEventListener('scroll', onViewportChange, true)
  window.removeEventListener('keydown', onKeydown)
}

function openPanel() {
  syncView()
  updatePosition()
  open.value = true
  bindListeners()
  nextTick(updatePosition)
}

function returnFocus() {
  nextTick(() => triggerRef.value?.focus({ preventScroll: true }))
}

function closePanel() {
  if (!open.value) return
  open.value = false
  unbindListeners()
}

function toggle() {
  if (open.value) closePanel()
  else openPanel()
}

function navigate(step: number) {
  if (mode.value === 'days') {
    let month = viewMonth.value + step
    let year = viewYear.value
    if (month < 1) {
      month = 12
      year -= 1
    } else if (month > 12) {
      month = 1
      year += 1
    }
    viewMonth.value = month
    viewYear.value = year
  } else if (mode.value === 'months') {
    viewYear.value += step
  } else {
    viewYear.value += step * 12
  }
}

function cycleTitle() {
  if (mode.value === 'days') mode.value = 'months'
  else if (mode.value === 'months') mode.value = 'years'
  else mode.value = 'days'
}

function pickMonth(month: number) {
  viewMonth.value = month
  mode.value = 'days'
}

function pickYear(year: number) {
  viewYear.value = year
  mode.value = 'months'
}

function selectDay(jdn: number) {
  const day = d2j(jdn)
  emit('update:modelValue', isoFromJalali(day.jy, day.jm, day.jd))
  closePanel()
  returnFocus()
}

function selectToday() {
  const jalali = todayJalali()
  const jdn = j2d(jalali.jy, jalali.jm, jalali.jd)
  if ((minJdn.value !== null && jdn < minJdn.value) || (maxJdn.value !== null && jdn > maxJdn.value)) {
    return
  }
  emit('update:modelValue', isoFromJalali(jalali.jy, jalali.jm, jalali.jd))
  closePanel()
  returnFocus()
}

function clearValue() {
  emit('update:modelValue', '')
  closePanel()
  returnFocus()
}

watch(open, (value) => {
  if (value) nextTick(updatePosition)
})

onBeforeUnmount(unbindListeners)

function isMonthDisabled(month: number): boolean {
  const monthStart = j2d(viewYear.value, month, 1)
  const monthEnd = j2d(viewYear.value, month, jalaaliMonthLength(viewYear.value, month))
  if (maxJdn.value !== null && monthStart > maxJdn.value) return true
  if (minJdn.value !== null && monthEnd < minJdn.value) return true
  return false
}

function isYearDisabled(year: number): boolean {
  const yearStart = j2d(year, 1, 1)
  const yearEnd = j2d(year, 12, jalaaliMonthLength(year, 12))
  if (maxJdn.value !== null && yearStart > maxJdn.value) return true
  if (minJdn.value !== null && yearEnd < minJdn.value) return true
  return false
}
</script>

<template>
  <button
    v-bind="$attrs"
    ref="triggerRef"
    type="button"
    class="text-start"
    :class="
      variant === 'pill'
        ? 'flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] px-2.5 py-1.5 text-[9.5px] text-faint transition hover:border-white/20 hover:text-mute'
        : 'field flex items-center justify-between gap-2'
    "
    :aria-label="ariaLabel"
    :aria-expanded="open"
    aria-haspopup="dialog"
    @click="toggle"
  >
    <span
      class="truncate"
      :class="[
        displayValue ? 'num text-ink' : 'text-faint',
        variant === 'pill' ? 'text-[10px]' : '',
      ]"
    >
      {{ displayValue || placeholder }}
    </span>
    <AppIcon
      name="calendar"
      :size="variant === 'pill' ? 11 : 15"
      class="shrink-0"
      :class="variant === 'pill' ? '' : 'text-faint'"
    />
  </button>

  <Teleport to="body">
    <Transition name="dp-pop">
      <div
        v-if="open"
        ref="panelRef"
        :style="panelStyle"
        class="dp-panel fixed z-[120] rounded-[16px] border bg-panel p-3 shadow-[0_28px_80px_-24px_rgba(0,0,0,0.95)]"
        dir="rtl"
        role="dialog"
        :aria-label="ariaLabel"
      >
        <div class="mb-2 flex items-center justify-between gap-1">
          <button
            type="button"
            class="dp-nav grid size-7 place-items-center rounded-[8px]"
            aria-label="بازهٔ قبل"
            @click="navigate(-1)"
          >
            <AppIcon name="chevron-right" :size="13" />
          </button>

          <button
            type="button"
            class="dp-choice min-w-0 flex-1 rounded-[8px] px-1 py-1 text-center text-[11.5px] font-bold text-ink"
            @click="cycleTitle"
          >
            <template v-if="mode === 'days'">
              {{ monthNames[viewMonth - 1] }} {{ toFa(viewYear) }}
            </template>
            <template v-else-if="mode === 'months'">{{ toFa(viewYear) }}</template>
            <template v-else>{{ toFa(yearRangeStart) }} – {{ toFa(yearRangeStart + 11) }}</template>
          </button>

          <button
            type="button"
            class="dp-nav grid size-7 place-items-center rounded-[8px]"
            aria-label="بازهٔ بعد"
            @click="navigate(1)"
          >
            <AppIcon name="chevron-left" :size="13" />
          </button>
        </div>

        <template v-if="mode === 'days'">
          <div class="grid grid-cols-7 gap-0.5 pb-1.5 text-center text-[9px] font-semibold text-faint">
            <span v-for="day in weekDays" :key="day">{{ day }}</span>
          </div>

          <div class="grid grid-cols-7 gap-0.5">
            <button
              v-for="day in daysGrid"
              :key="day.jdn"
              type="button"
              class="dp-day"
              :class="{
                'is-out': !day.inMonth,
                'is-today': day.isToday,
                'is-selected': day.jdn === selectedJdn,
              }"
              :disabled="day.disabled"
              @click="selectDay(day.jdn)"
            >
              {{ toFa(day.jd) }}
            </button>
          </div>
        </template>

        <div v-else-if="mode === 'months'" class="grid grid-cols-3 gap-1">
          <button
            v-for="(month, index) in monthNames"
            :key="month"
            type="button"
            class="dp-choice rounded-[9px] px-1 py-2 text-[10.5px] font-semibold text-mute"
            :class="{
              'is-active': index + 1 === viewMonth,
              'cursor-not-allowed opacity-30': isMonthDisabled(index + 1),
            }"
            :disabled="isMonthDisabled(index + 1)"
            @click="pickMonth(index + 1)"
          >
            {{ month }}
          </button>
        </div>

        <div v-else class="grid grid-cols-3 gap-1">
          <button
            v-for="year in yearOptions"
            :key="year"
            type="button"
            class="dp-choice rounded-[9px] px-1 py-2 text-[10.5px] font-semibold text-mute"
            :class="{
              'is-active': year === viewYear,
              'cursor-not-allowed opacity-30': isYearDisabled(year),
            }"
            :disabled="isYearDisabled(year)"
            @click="pickYear(year)"
          >
            {{ toFa(year) }}
          </button>
        </div>

        <div class="dp-footer mt-2.5 flex items-center justify-between pt-2">
          <button
            type="button"
            class="rounded-[8px] px-2 py-1 text-[10px] font-semibold text-brand transition hover:bg-brand/10"
            @click="selectToday"
          >
            امروز
          </button>
          <button
            v-if="clearable && modelValue"
            type="button"
            class="rounded-[8px] px-2 py-1 text-[10px] font-semibold text-bad/80 transition hover:bg-bad/10 hover:text-bad"
            @click="clearValue"
          >
            پاک کردن
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.dp-panel {
  border-color: var(--line);
}

.dp-nav {
  border: 1px solid var(--line);
  background: var(--surface-tint);
  color: var(--color-mute);
  transition: background 0.15s, color 0.15s, border-color 0.15s;
}

.dp-nav:hover {
  background: var(--surface-strong);
  color: var(--color-ink);
}

.dp-choice {
  transition: background 0.15s, color 0.15s;
}

.dp-choice:hover:not(:disabled) {
  background: var(--surface-strong);
  color: var(--color-ink);
}

.dp-choice.is-active {
  background: var(--surface-strong);
  color: var(--color-brand);
}

.dp-footer {
  border-top: 1px solid var(--line-soft);
}

.dp-day {
  display: grid;
  place-items: center;
  height: 30px;
  border-radius: 8px;
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  color: var(--color-mute);
  transition: background 0.15s, color 0.15s, box-shadow 0.15s;
}

.dp-day:hover:not(:disabled) {
  background: var(--surface-strong);
  color: var(--color-ink);
}

.dp-day.is-out {
  color: var(--color-faint);
  opacity: 0.45;
}

.dp-day.is-today {
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-brand) 55%, transparent);
  color: var(--color-brand);
}

.dp-day.is-selected {
  background: var(--color-brand);
  color: var(--color-brand-ink);
  font-weight: 700;
  box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--color-brand) 80%, transparent);
}

.dp-day.is-selected:hover {
  background: var(--color-brand);
  color: var(--color-brand-ink);
}

.dp-day:disabled {
  cursor: not-allowed;
  opacity: 0.22;
}

.dp-pop-enter-active,
.dp-pop-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dp-pop-enter-from,
.dp-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
</style>
