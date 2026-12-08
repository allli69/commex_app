export default defineNuxtRouteMiddleware(async (to) => {
  const session = useCookie<string | null>('commex_session')

  if (!session.value && to.path !== '/login') {
    return navigateTo('/login')
  }

  if (session.value && to.path === '/login') {
    return navigateTo('/dashboard')
  }

  if (session.value && to.path !== '/login') {
    const { user, fetchMe } = useAuth()
    if (!user.value) await fetchMe()
  }
})
