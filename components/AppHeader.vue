<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ openMenu: [] }>()

const route = useRoute()
const { user } = useAuth()
const { displayName } = useSession()

const today = ref('')

const trail = computed(() => {
  if (route.path.startsWith('/admin/users')) return 'مدیریت / کاربران'
  if (route.path.startsWith('/admin/roles')) return 'مدیریت / نقش‌ها'
  if (route.path.startsWith('/admin/permissions')) return 'مدیریت / مجوزها'
  if (route.path.startsWith('/admin/currencies')) return 'مدیریت / ارزها'
  if (route.path.startsWith('/staff/requests')) return 'کارشناسی / صف درخواست‌ها'
  if (route.path.startsWith('/requests/')) return 'درخواست‌ها / جزئیات'
  if (route.path.startsWith('/requests')) return 'درخواست‌ها'
  if (route.path.startsWith('/profile')) return 'حساب کاربری / پروفایل'
  return 'فضای کاری'
})

onMounted(() => {
  today.value = new Intl.DateTimeFormat('fa-IR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Tehran',
  }).format(new Date())
})
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-white/[0.06] bg-bg/70 backdrop-blur-xl">
    <div class="flex h-[68px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
      <div class="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          class="grid size-9 shrink-0 place-items-center rounded-[10px] border border-white/10 bg-white/[0.03] text-mute transition hover:border-white/20 hover:text-ink lg:hidden"
          aria-label="باز کردن منو"
          @click="emit('openMenu')"
        >
          <AppIcon name="menu" :size="17" />
        </button>

        <div class="min-w-0">
          <p class="hidden text-[9.5px] font-semibold text-faint sm:block">{{ trail }}</p>
          <h1 class="truncate text-[14.5px] font-extrabold leading-6 text-ink">{{ title }}</h1>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <span class="chip hidden xl:inline-flex">
          <span class="live-dot" />
          اتصال امن
        </span>

        <span v-if="today" class="hidden text-[10.5px] text-faint md:block">{{ today }}</span>

        <NuxtLink
          to="/profile"
          class="flex h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.025] ps-1.5 pe-3 transition hover:border-brand/25 hover:bg-white/[0.05]"
        >
          <UserAvatar :src="user?.avatar" :name="displayName" :size="29" />
          <span class="hidden max-w-[120px] truncate text-[11px] font-semibold text-ink/90 sm:block">{{ displayName }}</span>
          <AppIcon name="chevron-down" :size="12" class="text-faint sm:block" />
        </NuxtLink>
      </div>
    </div>
  </header>
</template>
