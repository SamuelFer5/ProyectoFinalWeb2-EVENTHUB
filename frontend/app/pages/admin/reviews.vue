<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['admin'] })

const { listAll, moderate, remove } = useReviews()
const reviews = ref<any[]>([])
const pagination = ref()
const hidden = ref('')

async function load(page = 1) {
  const res = await listAll({ page, ...(hidden.value ? { hidden: hidden.value } : {}) })
  reviews.value = res.data
  pagination.value = res.pagination
}

async function toggle(review: any) {
  await moderate(review.id, !review.isHidden)
  await load(pagination.value?.page || 1)
}

async function onDelete(review: any) {
  if (!confirm('¿Eliminar este comentario definitivamente?')) return
  await remove(review.id)
  await load(pagination.value?.page || 1)
}

onMounted(() => load())
</script>

<template>
  <div>
    <h1>Moderacion de comentarios</h1>
    <AdminNav />
    <div class="card">
      <select v-model="hidden" class="status-filter" @change="load()">
        <option value="">Todos</option>
        <option value="false">Visibles</option>
        <option value="true">Ocultos</option>
      </select>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Usuario</th>
              <th>Calificacion</th>
              <th>Comentario</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in reviews" :key="r.id">
              <td>{{ r.event?.title }}</td>
              <td>{{ r.user?.name }}</td>
              <td>★ {{ r.rating }}</td>
              <td>{{ r.comment }}</td>
              <td><span :class="['badge', r.isHidden ? 'cancelled' : 'published']">{{ r.isHidden ? 'Oculto' : 'Visible' }}</span></td>
              <td class="actions">
                <button class="btn small outline" @click="toggle(r)">{{ r.isHidden ? 'Mostrar' : 'Ocultar' }}</button>
                <button class="btn small danger" @click="onDelete(r)">Eliminar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="reviews.length === 0" class="empty">No hay comentarios.</p>
      <PaginationBar :pagination="pagination" @change="load" />
    </div>
  </div>
</template>

<style scoped>
.status-filter {
  max-width: 220px;
  margin-bottom: 1rem;
}
</style>
