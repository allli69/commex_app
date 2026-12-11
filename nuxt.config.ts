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
      title: 'ورود | نووکس',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'theme-color', content: '#050b1c' },
        { name: 'color-scheme', content: 'dark' },
        {
          name: 'description',
          content: 'نووکس (NOVEX)؛ پلتفرم هوشمند تبادل ارز. سریع، آسان، قابل اعتماد — ثبت درخواست خرید و فروش ارز تجاری و پیگیری لحظه‌ای.',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/images/brand/novex-app-icon-reference.png' },
        { rel: 'apple-touch-icon', href: '/images/brand/novex-app-icon-reference.png' },
      ],
      script: [
        {
          key: 'commex-theme',
          tagPosition: 'head',
          innerHTML:
            "(function(){try{var m=localStorage.getItem('commex_theme')||'auto';var l=m==='day'||(m!=='night'&&window.matchMedia('(prefers-color-scheme: light)').matches);var t=l?'light':'dark';document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;var meta=document.querySelector('meta[name=\"theme-color\"]');if(meta){meta.setAttribute('content',l?'#eef4fb':'#050b1c')}}catch(e){}})();",
        },
      ],
    },
  },

  routeRules: {
    '/': { redirect: '/login' },
  },
})
