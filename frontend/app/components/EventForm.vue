<script setup lang="ts">
// Formulario reutilizado para crear y editar eventos.
const props = defineProps<{ initial?: any; submitLabel: string; loading?: boolean }>()
const emit = defineEmits<{ submit: [data: any] }>()

const { listCategories } = useEvents()
const categories = ref<any[]>([])

const form = reactive({
  title: props.initial?.title || '',
  description: props.initial?.description || '',
  category: props.initial?.category?.id || '',
  location: props.initial?.location || '',
  date: toInputDate(props.initial?.date),
  capacity: props.initial?.capacity || 50,
  price: props.initial?.price || 0,
})

function onSubmit() {
  emit('submit', {
    ...form,
    date: new Date(form.date).toISOString(),
    capacity: Number(form.capacity),
    price: Number(form.price),
  })
}

onMounted(async () => {
  categories.value = await listCategories()
})
</script>

<template>
  <form class="form" @submit.prevent="onSubmit">
    <div class="field">
      <label for="title">Nombre</label>
      <input id="title" v-model="form.title" required minlength="3" maxlength="120">
    </div>
    <div class="field">
      <label for="description">Descripcion</label>
      <textarea id="description" v-model="form.description" required minlength="10" maxlength="2000" />
    </div>
    <div class="grid cols-2">
      <div class="field">
        <label for="category">Categoria</label>
        <select id="category" v-model="form.category" required>
          <option value="" disabled>Selecciona una categoria</option>
          <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
        </select>
      </div>
      <div class="field">
        <label for="location">Ubicacion</label>
        <input id="location" v-model="form.location" required minlength="3" maxlength="200">
      </div>
      <div class="field">
        <label for="date">Fecha y hora</label>
        <input id="date" v-model="form.date" type="datetime-local" required>
      </div>
      <div class="field">
        <label for="capacity">Capacidad maxima</label>
        <input id="capacity" v-model="form.capacity" type="number" min="1" max="100000" required>
      </div>
      <div class="field">
        <label for="price">Precio (0 = gratis)</label>
        <input id="price" v-model="form.price" type="number" min="0" step="any">
      </div>
    </div>
    <button class="btn" :disabled="loading">{{ submitLabel }}</button>
  </form>
</template>
