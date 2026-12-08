<template>
  <NuxtLoadingIndicator color="#62f9fc" :height="2" />
  <NuxtLayout>
    <NuxtPage :transition="{ name: 'page', mode: 'out-in' }" />
  </NuxtLayout>
  <ToastStack />
</template>
