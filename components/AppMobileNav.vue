<script setup lang="ts">
import { computed } from 'vue'

const emit = defineEmits<{ openMenu: [] }>()

const route = useRoute()
const { isAdmin, isStaff, hasCustomerRole } = useSession()

interface Item {
  label: string
  to: string
  icon: string
  action?: 'menu'
}

const items = computed<Item[]>(() => {
  if (isAdmin.value) {
    return [
      { label: 'داشبورد', to: '/dashboard', icon: 'dashboard' },
      { label: 'کارشناسی', to: '/staff/requests', icon: 'shield' },
      { label: 'مدیریت', to: '/admin/users', icon: 'users' },
      { label: 'پروفایل', to: '/profile', icon: 'user' },
    ]
  }

  if (isStaff.value) {
    return [
      { label: 'داشبورد', to: '/dashboard', icon: 'dashboard' },
      { label: 'صف کارشناسی', to: '/staff/requests', icon: 'shield' },
      ...(hasCustomerRole.value
        ? [{ label: 'درخواست‌ها', to: '/requests', icon: 'files' }]
        : [{ label: 'پروفایل', to: '/profile', icon: 'user' }]),
      { label: 'منو', to: '#', icon: 'menu', action: 'menu' },
    ]
  }

  return [
    { label: 'داشبورد', to: '/dashboard', icon: 'dashboard' },
    { label: 'درخواست‌ها', to: '/requests', icon: 'files' },
    { label: 'پروفایل', to: '/profile', icon: 'user' },
    { label: 'منو', to: '#', icon: 'menu', action: 'menu' },
  ]
})

function isActive(to: string) {
  return route.path === to || route.path.startsWith(`${to}/`)
}
</script>

<template>
  <nav class="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-[#07080af2] pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
    <div class="mx-auto grid max-w-[520px] grid-cols-4 px-2">
      <template v-for="item in items" :key="item.label">
        <button
          v-if="item.action === 'menu'"
          type="button"
          class="group flex flex-col items-center gap-1 py-2.5 text-faint transition hover:text-ink"
          @click="emit('openMenu')"
        >
          <span class="grid size-8 place-items-center rounded-[9px] transition group-hover:bg-white/5">
            <AppIcon :name="item.icon" :size="18" />
          </span>
          <span class="text-[9.5px] font-semibold">{{ item.label }}</span>
        </button>

        <NuxtLink
          v-else
          :to="item.to"
          class="group flex flex-col items-center gap-1 py-2.5 transition"
          :class="isActive(item.to) ? 'text-brand' : 'text-faint hover:text-ink'"
        >
          <span
            class="grid size-8 place-items-center rounded-[9px] transition"
            :class="isActive(item.to) ? 'bg-brand/10 shadow-[0_0_18px_-6px_rgba(98,249,252,0.65)]' : 'group-hover:bg-white/5'"
          >
            <AppIcon :name="item.icon" :size="18" />
          </span>
          <span class="text-[9.5px] font-semibold">{{ item.label }}</span>
        </NuxtLink>
      </template>
    </div>
  </nav>
</template>
