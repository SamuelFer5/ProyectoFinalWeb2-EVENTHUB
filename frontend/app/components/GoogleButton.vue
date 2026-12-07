<script setup lang="ts">
// Boton oficial de Google Identity Services. Devuelve el idToken (credential)
// que el backend verifica con google-auth-library.
const emit = defineEmits<{ credential: [token: string] }>()
const config = useRuntimeConfig()
const container = ref<HTMLElement | null>(null)

function renderButton() {
  const google = (window as any).google
  if (!google || !container.value) return
  google.accounts.id.initialize({
    client_id: config.public.googleClientId,
    callback: (response: any) => emit('credential', response.credential),
  })
  google.accounts.id.renderButton(container.value, { theme: 'outline', size: 'large', width: 320, text: 'continue_with' })
}

onMounted(() => {
  if (!config.public.googleClientId) return
  if ((window as any).google) return renderButton()
  const script = document.createElement('script')
  script.src = 'https://accounts.google.com/gsi/client'
  script.async = true
  script.onload = renderButton
  document.head.appendChild(script)
})
</script>

<template>
  <div v-if="config.public.googleClientId" class="google">
    <p class="muted">o</p>
    <div ref="container" />
  </div>
</template>

<style scoped>
.google {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 0.5rem;
}
</style>
