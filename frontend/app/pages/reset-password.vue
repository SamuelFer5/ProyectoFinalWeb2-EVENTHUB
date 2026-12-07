<script setup lang="ts">
const { resetPassword } = useAuth()
const route = useRoute()
const form = reactive({ password: '', confirm: '' })
const error = ref('')
const success = ref('')
const loading = ref(false)

async function onSubmit() {
  error.value = ''
  if (form.password !== form.confirm) {
    error.value = 'Las contrasenas no coinciden'
    return
  }
  const token = route.query.token as string
  if (!token) {
    error.value = 'El enlace no es valido'
    return
  }
  loading.value = true
  try {
    success.value = await resetPassword(token, form.password)
  } catch (err: any) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="card auth-box">
    <h1>Nueva contrasena</h1>
    <div v-if="success">
      <AlertMessage type="success" :message="success" />
      <p><NuxtLink to="/login">Iniciar sesion</NuxtLink></p>
    </div>
    <form v-else class="form" @submit.prevent="onSubmit">
      <div class="field">
        <label for="password">Nueva contrasena</label>
        <input id="password" v-model="form.password" type="password" required minlength="8">
      </div>
      <div class="field">
        <label for="confirm">Confirmar contrasena</label>
        <input id="confirm" v-model="form.confirm" type="password" required>
      </div>
      <AlertMessage type="error" :message="error" />
      <button class="btn block" :disabled="loading">Guardar contrasena</button>
    </form>
  </div>
</template>
