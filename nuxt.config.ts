import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: false },

  css: [
    '@fontsource-variable/vazirmatn/index.css',
    '~/assets/css/main.css',
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  features: {
    inlineStyles: false,
  },

  runtimeConfig: {
    // فقط سمت سرور؛ با متغیر محیطی NUXT_API_BASE قابل تغییر است.
    // درخواست‌ها از طریق مسیرهای /api/auth/* پروکسی می‌شوند.
    apiBase: 'http://37.32.13.40:8080',
  },

  app: {
    head: {
      htmlAttrs: { lang: 'fa', dir: 'rtl' },
      title: 'ورود | کامکس',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#07080a' },
        { name: 'color-scheme', content: 'dark' },
        {
          name: 'description',
          content: 'کامکس؛ ثبت درخواست خرید و فروش ارز تجاری برای واردکنندگان و صادرکنندگان و پیگیری درخواست‌ها.',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/favicon.svg' },
      ],
    },
  },

  routeRules: {
    '/': { redirect: '/login' },
  },
})
