export default defineNuxtRouteMiddleware((to) => {
  const session = useCookie<string | null>('commex_session')

  if (!session.value && to.path !== '/login') {
    return navigateTo('/login')
  }

  if (session.value && to.path === '/login') {
    return navigateTo('/dashboard')
  }
})
