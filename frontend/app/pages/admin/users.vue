<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['admin'] })

const { user: me } = useAuth()
const { listUsers, updateUser } = useAdmin()

const users = ref<any[]>([])
const pagination = ref()
const filters = reactive({ search: '', role: '', isActive: '' })
const error = ref('')

async function load(page = 1) {
  const res = await listUsers({ ...filters, page, limit: 15 })
  users.value = res.data
  pagination.value = res.pagination
}

async function change(u: any, body: any) {
  error.value = ''
  try {
    Object.assign(u, await updateUser(u.id, body))
  } catch (err: any) {
    error.value = err.message
    await load(pagination.value?.page || 1)
  }
}

onMounted(() => load())
</script>

<template>
  <div>
    <h1>Usuarios</h1>
    <AdminNav />
    <form class="card filters" @submit.prevent="load()">
      <input v-model="filters.search" placeholder="Buscar por nombre o correo">
      <select v-model="filters.role">
        <option value="">Todos los roles</option>
        <option value="attendee">Asistentes</option>
        <option value="organizer">Organizadores</option>
        <option value="admin">Administradores</option>
      </select>
      <select v-model="filters.isActive">
        <option value="">Activos e inactivos</option>
        <option value="true">Activos</option>
        <option value="false">Inactivos</option>
      </select>
      <button class="btn">Filtrar</button>
    </form>
    <AlertMessage type="error" :message="error" />
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Correo</th>
              <th>Proveedor</th>
              <th>Verificado</th>
              <th>Rol</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td>{{ u.name }}</td>
              <td>{{ u.email }}</td>
              <td>{{ u.authProvider }}</td>
              <td>{{ u.isEmailVerified ? 'Si' : 'No' }}</td>
              <td>
                <select :value="u.role" :disabled="u.id === me?.id" @change="change(u, { role: ($event.target as HTMLSelectElement).value })">
                  <option value="attendee">Asistente</option>
                  <option value="organizer">Organizador</option>
                  <option value="admin">Administrador</option>
                </select>
              </td>
              <td>
                <button
                  :class="['btn small', u.isActive ? 'danger' : 'success']"
                  :disabled="u.id === me?.id"
                  @click="change(u, { isActive: !u.isActive })"
                >
                  {{ u.isActive ? 'Desactivar' : 'Activar' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :pagination="pagination" @change="load" />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.filters {
  display: grid;
  gap: 0.75rem;
  margin-bottom: 1rem;

  @include tablet {
    grid-template-columns: 2fr 1fr 1fr auto;
  }
}
</style>
