<script setup lang="ts">
const { verifyEmail } = useAuth()
const route = useRoute()
const message = ref('Verificando tu correo...')
const type = ref<'info' | 'success' | 'error'>('info')

onMounted(async () => {
  const token = route.query.token as string
  if (!token) {
    type.value = 'error'
    message.value = 'El enlace no tiene token de verificacion'
    return
  }
  try {
    message.value = await verifyEmail(token)
    type.value = 'success'
  } catch (err: any) {
    message.value = err.message
    type.value = 'error'
  }
})
</script>

<template>
  <div class="card auth-box">
    <h1>Verificacion de correo</h1>
    <AlertMessage :type="type" :message="message" />
    <p v-if="type === 'success'"><NuxtLink to="/login">Ir a iniciar sesion</NuxtLink></p>
  </div>
</template>
