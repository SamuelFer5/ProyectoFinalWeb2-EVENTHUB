<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['admin'] })

const { listCategories } = useEvents()
const { createCategory, updateCategory, deleteCategory } = useAdmin()

const categories = ref<any[]>([])
const form = reactive({ name: '', description: '' })
const editing = ref<any>(null)
const error = ref('')

async function load() {
  categories.value = await listCategories(true)
}

async function onSubmit() {
  error.value = ''
  try {
    if (editing.value) {
      await updateCategory(editing.value.id, { name: form.name, description: form.description })
      editing.value = null
    } else {
      await createCategory({ ...form })
    }
    form.name = ''
    form.description = ''
    await load()
  } catch (err: any) {
    error.value = err.message
  }
}

function startEdit(cat: any) {
  editing.value = cat
  form.name = cat.name
  form.description = cat.description || ''
}

async function toggle(cat: any) {
  await updateCategory(cat.id, { isActive: !cat.isActive })
  await load()
}

async function onDelete(cat: any) {
  if (!confirm(`¿Eliminar la categoria ${cat.name}?`)) return
  error.value = ''
  try {
    await deleteCategory(cat.id)
    await load()
  } catch (err: any) {
    error.value = err.message
  }
}

onMounted(load)
</script>

<template>
  <div>
    <h1>Categorias</h1>
    <AdminNav />
    <div class="grid cols-2">
      <form class="card form" @submit.prevent="onSubmit">
        <h2>{{ editing ? 'Editar categoria' : 'Nueva categoria' }}</h2>
        <div class="field">
          <label for="name">Nombre</label>
          <input id="name" v-model="form.name" required minlength="2" maxlength="60">
        </div>
        <div class="field">
          <label for="description">Descripcion</label>
          <textarea id="description" v-model="form.description" maxlength="250" />
        </div>
        <AlertMessage type="error" :message="error" />
        <div class="actions">
          <button class="btn">{{ editing ? 'Guardar' : 'Crear' }}</button>
          <button v-if="editing" type="button" class="btn outline" @click="editing = null">Cancelar</button>
        </div>
      </form>

      <div class="card">
        <div class="table-wrap">
          <table>
            <tbody>
              <tr v-for="cat in categories" :key="cat.id">
                <td>
                  <strong>{{ cat.name }}</strong><br>
                  <small class="muted">{{ cat.description }}</small>
                </td>
                <td><span :class="['badge', cat.isActive ? 'published' : 'draft']">{{ cat.isActive ? 'Activa' : 'Inactiva' }}</span></td>
                <td class="actions">
                  <button class="btn small outline" @click="startEdit(cat)">Editar</button>
                  <button class="btn small outline" @click="toggle(cat)">{{ cat.isActive ? 'Desactivar' : 'Activar' }}</button>
                  <button class="btn small danger" @click="onDelete(cat)">Eliminar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
