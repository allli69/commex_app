<template>
  <NuxtLoadingIndicator color="#22d3ee" :height="2" />
  <NuxtLayout>
    <NuxtPage :transition="{ name: 'page', mode: 'out-in' }" />
  </NuxtLayout>
  <ToastStack />
</template>
