<script setup lang="ts">
definePageMeta({ middleware: 'guest' })

const { login, loginWithGoogle, homeForRole, resendVerification } = useAuth()
const route = useRoute()

const form = reactive({ email: '', password: '' })
const error = ref('')
const info = ref('')
const loading = ref(false)

async function goAfterLogin(role: string) {
  const redirect = route.query.redirect as string | undefined
  await navigateTo(redirect || homeForRole(role))
}

async function onSubmit() {
  error.value = ''
  info.value = ''
  loading.value = true
  try {
    const user = await login(form.email, form.password)
    await goAfterLogin(user.role)
  } catch (err: any) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function onGoogle(idToken: string) {
  error.value = ''
  try {
    const user = await loginWithGoogle(idToken)
    await goAfterLogin(user.role)
  } catch (err: any) {
    error.value = err.message
  }
}

async function onResend() {
  if (!form.email) {
    error.value = 'Escribe tu correo para reenviar la verificacion'
    return
  }
  info.value = await resendVerification(form.email).catch((err) => err.message)
}
</script>

<template>
  <div class="card auth-box">
    <h1>Iniciar sesion</h1>
    <form class="form" @submit.prevent="onSubmit">
      <div class="field">
        <label for="email">Correo</label>
        <input id="email" v-model="form.email" type="email" required autocomplete="email">
      </div>
      <div class="field">
        <label for="password">Contrasena</label>
        <input id="password" v-model="form.password" type="password" required autocomplete="current-password">
      </div>
      <AlertMessage type="error" :message="error" />
      <AlertMessage type="info" :message="info" />
      <button class="btn block" :disabled="loading">{{ loading ? 'Ingresando...' : 'Ingresar' }}</button>
    </form>

    <p class="separator muted">o</p>
    <GoogleButton @credential="onGoogle" />

    <div class="links">
      <NuxtLink to="/forgot-password">¿Olvidaste tu contrasena?</NuxtLink>
      <a href="#" @click.prevent="onResend">Reenviar correo de verificacion</a>
      <NuxtLink to="/register">Crear una cuenta</NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.separator {
  text-align: center;
  margin: 1rem 0;
}

.links {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-top: 1.2rem;
  font-size: 0.92rem;
}
</style>
