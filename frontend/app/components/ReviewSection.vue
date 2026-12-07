<script setup lang="ts">
const props = defineProps<{ eventId: string; eventDate: string }>()

const { user, hasRole } = useAuth()
const { listByEvent, create, update, remove } = useReviews()

const reviews = ref<any[]>([])
const summary = ref({ average: 0, count: 0 })
const pagination = ref()
const form = reactive({ rating: 5, comment: '' })
const editingId = ref<string | null>(null)
const error = ref('')

const eventFinished = computed(() => new Date(props.eventDate) < new Date())
const myReview = computed(() => reviews.value.find((r) => r.user?.id === user.value?.id))

async function load(page = 1) {
  const res = await listByEvent(props.eventId, page)
  reviews.value = res.data
  summary.value = res.summary
  pagination.value = res.pagination
}

function startEdit(review: any) {
  editingId.value = review.id
  form.rating = review.rating
  form.comment = review.comment
}

async function onSubmit() {
  error.value = ''
  try {
    if (editingId.value) {
      await update(editingId.value, { rating: form.rating, comment: form.comment })
      editingId.value = null
    } else {
      await create(props.eventId, { rating: form.rating, comment: form.comment })
    }
    form.comment = ''
    await load()
  } catch (err: any) {
    error.value = err.message
  }
}

async function onDelete(id: string) {
  if (!confirm('¿Eliminar tu comentario?')) return
  await remove(id)
  await load()
}

onMounted(() => load())
</script>

<template>
  <section class="card">
    <h2>Comentarios y calificaciones</h2>
    <p class="muted">
      <StarRating :model-value="Math.round(summary.average)" readonly />
      {{ summary.average }} de 5 · {{ summary.count }} calificaciones
    </p>

    <form v-if="hasRole('attendee') && eventFinished && (!myReview || editingId)" class="form review-form" @submit.prevent="onSubmit">
      <div class="field">
        <label>Tu calificacion</label>
        <StarRating v-model="form.rating" />
      </div>
      <div class="field">
        <label for="comment">Comentario</label>
        <textarea id="comment" v-model="form.comment" maxlength="1000" placeholder="¿Que te parecio el evento?" />
      </div>
      <AlertMessage type="error" :message="error" />
      <div class="actions">
        <button class="btn">{{ editingId ? 'Guardar cambios' : 'Publicar' }}</button>
        <button v-if="editingId" type="button" class="btn outline" @click="editingId = null">Cancelar</button>
      </div>
    </form>
    <p v-else-if="hasRole('attendee') && !eventFinished" class="muted">
      Podras calificar este evento cuando haya finalizado (solo si tienes una reservacion).
    </p>

    <div v-if="reviews.length === 0" class="empty">Todavia no hay comentarios.</div>
    <article v-for="review in reviews" :key="review.id" class="review">
      <div class="review-head">
        <strong>{{ review.user?.name }}</strong>
        <StarRating :model-value="review.rating" readonly />
      </div>
      <p>{{ review.comment }}</p>
      <small class="muted">{{ formatDate(review.createdAt) }}</small>
      <div v-if="review.user?.id === user?.id" class="actions">
        <button class="btn small outline" @click="startEdit(review)">Editar</button>
        <button class="btn small danger" @click="onDelete(review.id)">Eliminar</button>
      </div>
    </article>

    <PaginationBar :pagination="pagination" @change="load" />
  </section>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.review-form {
  margin: 1rem 0 1.5rem;
}

.review {
  border-top: 1px solid $border;
  padding: 0.9rem 0;

  p {
    margin: 0.3rem 0;
  }
}

.review-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
