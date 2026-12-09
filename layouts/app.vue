<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

const route = useRoute()
const { user, fetchMe } = useAuth()
const { setMode } = useTheme()
const sidebarOpen = ref(false)

const pageTitle = computed(() => String(route.meta.title || 'فضای کاری'))

watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false
  },
)

onMounted(async () => {
  const current = user.value ?? (await fetchMe())
  if (current?.displayMode) setMode(current.displayMode as 'auto' | 'day' | 'night')
})
</script>

<template>
  <div class="relative min-h-svh bg-bg">
    <AppBackdrop />

    <AppSidebar :open="sidebarOpen" @close="sidebarOpen = false" />

    <div class="relative z-10 min-h-svh lg:ps-[276px]">
      <AppHeader :title="pageTitle" @open-menu="sidebarOpen = true" />

      <main class="mx-auto w-full max-w-[1260px] px-4 pb-28 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
        <slot />
      </main>
    </div>

    <AppMobileNav @open-menu="sidebarOpen = true" />
  </div>
</template>
