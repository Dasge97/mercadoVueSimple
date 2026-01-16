<template>
  <main class="page">
    <div class="container">
      <h1>Mis productos</h1>

      <div class="card">
        <h2>Publicar oferta</h2>
        <span class="subtitle">Completa los datos del producto que quieres vender.</span>

        <p v-if="!isLoggedIn" style="margin-top: 12px">
          Necesitas iniciar sesion para publicar. <RouterLink to="/login">Ir a login</RouterLink>
        </p>

        <form v-else id="form_producto" enctype="multipart/form-data" @submit.prevent="submitProduct">
          <div class="form-group">
            <label for="nombre">Nombre del producto</label>
            <input id="nombre" v-model="form.nombre" type="text" name="nombre" placeholder="Ej: Tomate valenciano" />
          </div>

          <div class="form-group row">
            <div class="col">
              <label for="precio">Precio (€)</label>
              <input id="precio" v-model="form.precio" type="number" name="precio" min="0" step="0.01" />
            </div>
            <div class="col">
              <label for="stock">Stock disponible</label>
              <input id="stock" v-model="form.stock" type="number" name="stock" min="0" />
            </div>
          </div>

          <div class="form-group row">
            <div class="col">
              <label for="unidad">Tipo de unidad</label>
              <input id="unidad" v-model="form.tipo" type="text" name="tipo" placeholder="kg, L, unidad..." />
            </div>
          </div>

          <div class="form-group">
            <label for="categoria">Categoria</label>
            <select id="categoria" v-model="form.categoria" name="categoria">
              <option value="">Seleccione categoria</option>
              <option v-for="c in categorias" :key="c.id" :value="String(c.id)">{{ c.nombre }}</option>
            </select>
          </div>

          <div class="form-group">
            <label for="descripcion">Descripcion</label>
            <textarea id="descripcion" v-model="form.descripcion" name="descripcion" placeholder="Detalles del producto"></textarea>
          </div>

          <div class="form-group">
            <label for="imagen">Imagen</label>
            <div class="file-input-wrapper">
              <input id="imagen" type="file" name="imagen" @change="onFileChange" />
            </div>
            <small class="helper-text">Se enviara la primera imagen seleccionada.</small>
          </div>

          <button class="btn-submit" type="submit" :disabled="loading">
            {{ loading ? 'Publicando...' : 'Publicar' }}
          </button>
        </form>
      </div>
    </div>
  </main>
</template>

<script setup>
import axios from 'axios';
import { computed, onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();

const categorias = ref([]);
const loading = ref(false);
const file = ref(null);

const form = ref({
  nombre: '',
  precio: 0,
  stock: 0,
  tipo: '',
  categoria: '',
  descripcion: '',
});

const isLoggedIn = computed(() => Boolean(auth.user?.id));

async function loadCategorias() {
  try {
    const res = await axios.get('/categorias');
    categorias.value = Array.isArray(res.data) ? res.data : [];
  } catch {
    categorias.value = [];
  }
}

function onFileChange(e) {
  file.value = e.target?.files?.[0] || null;
}

async function submitProduct() {
  if (!auth.user?.id) {
    alert('Tienes que iniciar sesion');
    router.push('/login');
    return;
  }

  loading.value = true;
  try {
    const fd = new FormData();
    fd.append('nombre', form.value.nombre);
    fd.append('precio', String(form.value.precio));
    fd.append('stock', String(form.value.stock));
    fd.append('tipo', form.value.tipo);
    fd.append('categoria', form.value.categoria);
    fd.append('descripcion', form.value.descripcion);
    if (file.value) fd.append('imagen', file.value);

    const res = await axios.post('/productos', fd);
    alert('Guardado con exito. ID: ' + (res.data?.id ?? ''));

    form.value = { nombre: '', precio: 0, stock: 0, tipo: '', categoria: '', descripcion: '' };
    file.value = null;
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo publicar'}`);
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await auth.fetchMe();
  await loadCategorias();
});
</script>
