<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const route = useRoute()
const { user, logout } = useAuth()
const { isAdmin, isStaff, hasCustomerRole, displayName, roleTitles, primaryRole } = useSession()
const { roleLabel, faNum } = useFormat()

interface NavItem {
  label: string
  to: string
  icon: string
  exact?: boolean
  badge?: string
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const groups = computed<NavGroup[]>(() => {
  const workspace: NavItem[] = [
    { label: 'داشبورد', to: '/dashboard', icon: 'dashboard', exact: true },
  ]

  if (hasCustomerRole.value) {
    workspace.push({ label: isStaff.value ? 'پرونده‌های من' : 'درخواست‌های من', to: '/requests', icon: 'files' })
  }

  const staffGroup: NavGroup[] = isStaff.value
    ? [
        {
          label: 'میز کارشناسی',
          items: [{ label: 'صف درخواست‌ها', to: '/staff/requests', icon: 'shield' }],
        },
      ]
    : []

  const adminGroup: NavGroup[] = isAdmin.value
    ? [
        {
          label: 'مدیریت سامانه',
          items: [
            { label: 'کاربران', to: '/admin/users', icon: 'users' },
            { label: 'نقش‌ها', to: '/admin/roles', icon: 'shield' },
            { label: 'مجوزها', to: '/admin/permissions', icon: 'key' },
            { label: 'ارزها', to: '/admin/currencies', icon: 'coins' },
          ],
        },
      ]
    : []

  return [
    { label: 'فضای کاری', items: workspace },
    ...staffGroup,
    ...adminGroup,
    {
      label: 'حساب کاربری',
      items: [
        { label: 'پروفایل', to: '/profile', icon: 'user' },
        ...(hasCustomerRole.value
          ? [{ label: 'ثبت درخواست جدید', to: '/requests?new=1', icon: 'plus', exact: true }]
          : []),
      ],
    },
  ]
})

function isActive(item: NavItem) {
  const path = item.to.split('?')[0] || ''
  if (item.exact) return route.path === path
  return route.path === path || route.path.startsWith(`${path}/`)
}

const roleBadge = computed(() => roleLabel(primaryRole.value))
const completion = computed(() => (user.value?.profileCompleted ? 100 : 45))

function navigate() {
  emit('close')
}
</script>

<template>
  <div>
    <Transition name="fade">
      <div
        v-if="open"
        class="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm lg:hidden"
        aria-hidden="true"
        @click="emit('close')"
      />
    </Transition>

    <aside
      class="sidebar-surface fixed inset-y-0 start-0 z-[70] flex w-[276px] flex-col border-e border-white/[0.07] shadow-[0_0_80px_-30px_rgba(0,0,0,1)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:translate-x-0"
      :class="open ? 'translate-x-0' : 'translate-x-full'"
    >
      <div class="pointer-events-none absolute inset-0 overflow-hidden">
        <div class="absolute -top-24 start-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-brand/[0.08] blur-3xl" />
        <div class="dot-grid absolute inset-0 opacity-25 [mask-image:linear-gradient(180deg,#000,transparent_45%)]" />
      </div>

      <div class="relative z-10 flex h-full flex-col px-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-5">
        <div class="flex items-center justify-between px-1.5">
          <NuxtLink to="/dashboard" class="flex min-w-0 items-center gap-2.5" aria-label="NOVEX" @click="navigate">
            <BrandMark :size="38" animated />
            <span class="flex min-w-0 flex-col leading-none">
              <img
                src="/images/brand/novex-wordmark-transparent.png"
                alt="NOVEX — Fast. Easy. Trusted."
                class="brand-wordmark w-[124px]"
                draggable="false"
              >
              <span class="mt-1 truncate text-[8px] font-semibold tracking-[0.14em] text-faint">نووکس · تبادل هوشمند ارز</span>
            </span>
          </NuxtLink>

          <button
            type="button"
            class="grid size-8 place-items-center rounded-lg border border-white/10 text-mute transition hover:text-ink lg:hidden"
            aria-label="بستن منو"
            @click="emit('close')"
          >
            <AppIcon name="close" :size="15" />
          </button>
        </div>

        <div class="mt-5 rounded-[18px] border border-white/10 bg-white/[0.03] p-3">
          <div class="flex items-center gap-2.5">
            <UserAvatar :src="user?.avatar" :name="displayName" :size="40" online />
            <div class="min-w-0 flex-1">
              <p class="truncate text-[12.5px] font-extrabold text-ink">{{ displayName }}</p>
              <p class="mt-0.5 truncate text-[10.5px] text-mute">
                <span class="num">{{ user?.phone }}</span>
              </p>
            </div>
          </div>

          <div class="mt-3 flex flex-wrap items-center gap-1.5">
            <span class="chip !h-[21px] !px-2 text-[9.5px] text-brand/90">{{ roleBadge }}</span>
            <span v-for="role in roleTitles.slice(0, 1)" :key="role" class="chip !h-[21px] !px-2 text-[9.5px]">
              {{ role }}
            </span>
          </div>
        </div>

        <nav class="no-scrollbar mt-4 flex-1 space-y-4 overflow-y-auto pb-4">
          <div v-for="(group, groupIndex) in groups" :key="group.label">
            <p class="mb-1.5 px-3 text-[9.5px] font-bold uppercase tracking-wide text-faint">{{ group.label }}</p>

            <div class="space-y-0.5">
              <NuxtLink
                v-for="(item, index) in group.items"
                :key="item.to"
                :to="item.to"
                class="group/nav relative flex h-10 items-center gap-2.5 rounded-[11px] px-3 text-[12.5px] font-semibold transition duration-300"
                :class="
                  isActive(item)
                    ? 'bg-white/[0.07] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
                    : 'text-mute hover:bg-white/[0.035] hover:text-ink'
                "
                :style="{ animation: 'rise 0.55s cubic-bezier(0.22,1,0.36,1) both', animationDelay: `${groupIndex * 45 + index * 35}ms` }"
                @click="navigate"
              >
                <span
                  class="grid size-7 shrink-0 place-items-center rounded-[9px] border transition duration-300"
                  :class="
                    isActive(item)
                      ? 'border-brand/30 bg-brand/10 text-brand shadow-[0_0_18px_-6px_rgba(34,211,238,0.65)]'
                      : 'border-white/[0.07] bg-white/[0.02] text-mute group-hover/nav:border-white/15 group-hover/nav:text-ink'
                  "
                >
                  <AppIcon :name="item.icon" :size="15" />
                </span>

                <span class="truncate">{{ item.label }}</span>

                <span
                  v-if="isActive(item)"
                  class="absolute inset-y-2 start-0 w-[2.5px] rounded-full bg-brand shadow-[0_0_10px_rgba(34,211,238,0.9)]"
                />
              </NuxtLink>
            </div>
          </div>
        </nav>

        <div class="relative z-10 rounded-[16px] border border-white/10 bg-white/[0.025] p-3">
          <div class="flex items-center justify-between gap-2">
            <p class="text-[10.5px] font-semibold text-mute">تکمیل پروفایل</p>
            <span class="text-[10px] font-bold text-brand num">{{ faNum(completion) }}٪</span>
          </div>
          <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              class="bar-brand h-full rounded-full transition-all duration-700"
              :style="{ width: `${completion}%` }"
            />
          </div>
          <NuxtLink
            to="/profile"
            class="mt-2.5 flex items-center justify-between text-[10.5px] font-semibold text-brand/90 transition hover:text-brand"
            @click="navigate"
          >
            {{ user?.profileCompleted ? 'مشاهدهٔ پروفایل' : 'تکمیل اطلاعات' }}
            <AppIcon name="arrow-left" :size="13" />
          </NuxtLink>
        </div>

        <button
          type="button"
          class="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-[11px] border border-white/[0.08] text-[11.5px] font-semibold text-mute transition hover:border-bad/25 hover:bg-bad/[0.06] hover:text-bad"
          @click="logout"
        >
          <AppIcon name="logout" :size="15" />
          خروج از حساب
        </button>
      </div>
    </aside>
  </div>
</template>
