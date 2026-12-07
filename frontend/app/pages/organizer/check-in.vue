<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['organizer', 'admin'] })

const input = ref('')
const code = ref('')

// Acepta el codigo o la URL completa que trae el QR.
function onSearch() {
  const value = input.value.trim()
  code.value = value.split('/').pop() || ''
}
</script>

<template>
  <div class="check-in">
    <h1>Validar entradas</h1>
    <p class="muted">Escanea el QR con la camara del celular (abre la pagina de verificacion) o pega aqui el codigo de la entrada.</p>
    <form class="card form" @submit.prevent="onSearch">
      <div class="field">
        <label for="code">Codigo de entrada</label>
        <input id="code" v-model="input" placeholder="ej. 3f2a7c1e-..." required>
      </div>
      <button class="btn">Buscar entrada</button>
    </form>
    <TicketCheckIn v-if="code" :code="code" class="result" />
  </div>
</template>

<style scoped>
.check-in {
  max-width: 620px;
  margin: 0 auto;
}

.result {
  margin-top: 1rem;
}
</style>
