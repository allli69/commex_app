<script setup lang="ts">
import { computed } from 'vue'
import type { CurrencyRequest } from '~/types/api'

definePageMeta({ middleware: ['auth', 'customer'], layout: 'app', title: 'جزئیات درخواست' })

const route = useRoute()
const api = useApi()
const { formatDate } = useFormat()

const id = computed(() => String(route.params.id || ''))

const { data: request, pending, error, refresh } = await useAsyncData(`request:${id.value}`, () =>
  api.request<CurrencyRequest>(`/requests/${id.value}`),
)

useHead({
  title: computed(() => (request.value ? `${request.value.tracking_code} | نووکس` : 'جزئیات درخواست | نووکس')),
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <NuxtLink to="/requests" class="group inline-flex items-center gap-1.5 text-[11px] font-semibold text-mute transition hover:text-ink">
        <AppIcon name="arrow-right" :size="14" class="transition group-hover:translate-x-0.5" />
        بازگشت به درخواست‌ها
      </NuxtLink>

      <div class="flex items-center gap-2">
        <span class="chip">
          <AppIcon name="calendar" :size="11" />
          {{ formatDate(request?.created_at) }}
        </span>
        <button type="button" class="btn btn-ghost h-9 text-[10.5px]" :disabled="pending" @click="refresh()">
          <AppIcon name="refresh" :size="13" :class="pending ? 'animate-spin' : ''" />
          به‌روزرسانی
        </button>
      </div>
    </div>

    <div v-if="pending" class="space-y-4">
      <div class="skeleton h-[240px] rounded-[24px]" />
      <div class="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.8fr)]">
        <div class="skeleton h-[190px] rounded-[20px]" />
        <div class="skeleton h-[300px] rounded-[20px]" />
      </div>
    </div>

    <div v-else-if="error" class="panel p-6">
      <EmptyState
        icon="alert"
        title="درخواست پیدا نشد"
        :description="extractApiError(error, 'این درخواست وجود ندارد یا دسترسی به آن مجاز نیست.')"
      >
        <NuxtLink to="/requests" class="btn btn-ghost h-9 text-[10.5px]">بازگشت به فهرست درخواست‌ها</NuxtLink>
      </EmptyState>
    </div>

    <RequestDetail v-else-if="request" :request="request" />
  </div>
</template>
