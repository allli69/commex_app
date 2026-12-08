export default defineNuxtRouteMiddleware(async () => {
  const { user, fetchMe } = useAuth()
  const current = user.value ?? (await fetchMe())

  if (!current) return navigateTo('/login')

  const roles = current.roleKeys ?? []
  if (!roles.includes('super_admin') && !roles.includes('expert')) {
    return navigateTo('/dashboard')
  }
})
