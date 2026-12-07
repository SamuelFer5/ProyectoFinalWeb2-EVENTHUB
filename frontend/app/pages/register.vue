<script setup lang="ts">
definePageMeta({ middleware: 'guest' })

const { register } = useAuth()
const form = reactive({ name: '', email: '', password: '', confirm: '', role: 'attendee' })
const error = ref('')
const success = ref('')
const loading = ref(false)

async function onSubmit() {
  error.value = ''
  if (form.password !== form.confirm) {
    error.value = 'Las contrasenas no coinciden'
    return
  }
  loading.value = true
  try {
    success.value = await register({
      name: form.name,
      email: form.email,
      password: form.password,
      role: form.role,
    })
  } catch (err: any) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="card auth-box">
    <h1>Crear cuenta</h1>

    <div v-if="success">
      <AlertMessage type="success" :message="success" />
      <p>Revisa tu bandeja de entrada y luego <NuxtLink to="/login">inicia sesion</NuxtLink>.</p>
    </div>

    <form v-else class="form" @submit.prevent="onSubmit">
      <div class="field">
        <label for="name">Nombre</label>
        <input id="name" v-model="form.name" required minlength="2" maxlength="80">
      </div>
      <div class="field">
        <label for="email">Correo</label>
        <input id="email" v-model="form.email" type="email" required>
      </div>
      <div class="field">
        <label for="password">Contrasena</label>
        <input id="password" v-model="form.password" type="password" required minlength="8">
        <small class="muted">Minimo 8 caracteres, con mayuscula, minuscula y numero.</small>
      </div>
      <div class="field">
        <label for="confirm">Confirmar contrasena</label>
        <input id="confirm" v-model="form.confirm" type="password" required>
      </div>
      <div class="field">
        <label for="role">Tipo de cuenta</label>
        <select id="role" v-model="form.role">
          <option value="attendee">Asistente: quiero reservar eventos</option>
          <option value="organizer">Organizador: quiero publicar eventos</option>
        </select>
      </div>
      <AlertMessage type="error" :message="error" />
      <button class="btn block" :disabled="loading">{{ loading ? 'Creando...' : 'Registrarme' }}</button>
      <p class="muted">¿Ya tienes cuenta? <NuxtLink to="/login">Inicia sesion</NuxtLink></p>
    </form>
  </div>
</template>
