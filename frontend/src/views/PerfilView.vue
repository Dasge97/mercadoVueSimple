<template>
  <main class="page">
    <div class="block-perfil">
      <div v-if="!isLoggedIn" style="padding: 16px">
        Necesitas iniciar sesion para ver tu perfil.
        <RouterLink to="/login">Ir a login</RouterLink>
      </div>

      <template v-else>
        <!-- Cabecera -->
        <div id="name">
          <img src="" alt="Example" />
          <p id="nickname">{{ auth.user.nickname }}</p>
          <p id="fecha_origen"></p>
          <button id="cerrar_sesion" type="button" @click="logout">Cerrar</button>
        </div>

        <!-- Numeros (los dejamos simples) -->
        <div id="info_vendedor">
          <div class="content_vendedor">
            <p id="vent_act" class="dest_content">{{ ventasActivas }}</p>
            <p class="info_content">Ventas activas</p>
          </div>
          <div class="content_vendedor">
            <p id="resv_act" class="dest_content">-</p>
            <p class="info_content">Reservas activas</p>
          </div>
          <div class="content_vendedor">
            <p id="total_comp" class="dest_content">-</p>
            <p class="info_content">Total de compras</p>
          </div>
          <div class="content_vendedor">
            <p id="valor_gen" class="dest_content">-</p>
            <p class="info_content">Valoracion general</p>
          </div>
        </div>

        <!-- Ubicacion -->
        <div id="ubi_block">
          <p>Ubicacion actual</p>
          <p id="info_ubi">{{ ubicacionTexto }}</p>
          <button id="cambiar_ubi" type="button" @click="goCoords">
            {{ hasCoords ? 'Cambiar ubicacion' : 'Configurar ubicacion' }}
          </button>
        </div>

        <!-- Datos personales -->
        <div id="personal_info">
          <p>Informacion personal</p>
          <button id="editar_info" type="button" disabled>Editar</button>

          <div class="personal_info_content">
            <p>Nombre</p>
            <p id="name_info">{{ auth.user.nombre }}</p>
          </div>
          <div class="personal_info_content">
            <p>Email</p>
            <p id="email_info">{{ auth.user.email }}</p>
          </div>
          <div class="personal_info_content">
            <p>Telefono</p>
            <p id="tel_info">-</p>
          </div>
          <div class="personal_info_content">
            <p>Ubicacion</p>
            <p id="ubi_info">{{ hasCoords ? coordsTexto : '-' }}</p>
          </div>
        </div>

        <!-- Preferencias -->
        <div id="preferencias_block">
          <p>Preferencias</p>

          <div class="pref_content">
            <p>Radio de busqueda(Km)</p>
            <p id="info_radio">-</p>
          </div>

          <div class="pref_content">
            <p>Notas/Preferencias</p>
            <textarea id="pref_textare" v-model="preferenciasTexto"></textarea>
          </div>

          <button id="pref_change" type="button" @click="router.push('/puntos-entrega')">
            Configurar puntos de entrega
          </button>
        </div>

        <!-- Mis productos -->
        <div id="productos_header" class="productos-header">
          <p>Mis productos</p>
          <button id="btnMisProductosReload" type="button" @click="loadMyProducts">Recargar</button>
        </div>

        <div id="productos_me" class="productos-grid">
          <div v-if="loadingProducts" class="product-muted">Cargando productos...</div>
          <div v-else-if="myProducts.length === 0" class="product-muted">No tienes productos publicados.</div>

          <div
            v-for="p in myProducts"
            :key="p.id"
            class="product-row"
            :class="{ 'is-editing': editingId === p.id }"
          >
            <img
              class="product-row__img"
              :src="p.imagen ? resolveImageSrc(p.imagen) : '/assets/logo.jpeg'"
              :alt="`Imagen de ${p.nombre}`"
            />

            <div>
              <div class="product-row__title">{{ p.nombre }}</div>
              <div class="product-row__desc">{{ p.descripcion || 'Sin descripcion.' }}</div>
              <div class="product-row__meta">
                Categoria: {{ categoriaLabel(p.id_categoria) }} · Stock: {{ formatStock(p.stock, p.tipo) }}
              </div>

              <div class="product-actions">
                <button v-if="editingId !== p.id" class="btn" type="button" @click="startEdit(p)">Editar</button>
                <button class="btn btn-danger" type="button" @click="deleteProduct(p)">Eliminar</button>
              </div>
            </div>

            <div class="product-row__side">
              <div class="product-row__price">{{ formatPrice(p.precio) }}</div>
            </div>

            <div v-if="editingId === p.id" class="product-edit" style="margin-top: 12px">
              <div class="product-form">
                <label>Nombre</label>
                <input v-model="editForm.nombre" type="text" />

                <label>Categoria</label>
                <select v-model="editForm.id_categoria">
                  <option value="">Sin categoria</option>
                  <option v-for="c in categorias" :key="c.id" :value="String(c.id)">{{ c.nombre }}</option>
                </select>

                <label>Tipo</label>
                <input v-model="editForm.tipo" type="text" />

                <label>Stock</label>
                <input v-model="editForm.stock" type="number" min="0" />

                <label>Precio</label>
                <input v-model="editForm.precio" type="number" min="0" step="0.01" />

                <label>Descripcion</label>
                <textarea v-model="editForm.descripcion"></textarea>

                <label>Cambiar imagen</label>
                <input type="file" accept="image/*" @change="onEditFileChange" />

                <img
                  class="product-edit__preview"
                  :src="editPreviewSrc || (p.imagen ? resolveImageSrc(p.imagen) : '/assets/logo.jpeg')"
                  alt="Preview"
                />
              </div>

              <div class="product-actions">
                <button class="btn" type="button" :disabled="savingEdit" @click="cancelEdit">Cancelar</button>
                <button class="btn btn-primary" type="button" :disabled="savingEdit" @click="saveEdit">
                  {{ savingEdit ? 'Guardando...' : 'Guardar' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </main>
</template>

<script setup>
import axios from 'axios';
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();

const ubicacionTexto = ref('Cargando...');
const preferenciasTexto = ref(localStorage.getItem('pref_text') || '');

const categorias = ref([]);
const categoriasById = ref({});

const myProducts = ref([]);
const loadingProducts = ref(false);

const editingId = ref(null);
const editForm = ref(null);
const editFile = ref(null);
const editPreviewSrc = ref('');
const savingEdit = ref(false);

const isLoggedIn = computed(() => Boolean(auth.user?.id));
const hasCoords = computed(() => {
  const lat = Number(auth.user?.lat);
  const lng = Number(auth.user?.lng);
  return Number.isFinite(lat) && Number.isFinite(lng);
});
const coordsTexto = computed(() => `${Number(auth.user.lat).toFixed(5)}, ${Number(auth.user.lng).toFixed(5)}`);
const ventasActivas = computed(() => {
  return (myProducts.value || []).reduce((acc, p) => {
    const s = Number(p?.stock);
    return acc + (Number.isFinite(s) && s > 0 ? 1 : 0);
  }, 0);
});

watch(preferenciasTexto, (v) => localStorage.setItem('pref_text', v));

function resolveImageSrc(value) {
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `/uploads/${encodeURIComponent(value)}`;
}

function formatPrice(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '-';
  return `${n.toFixed(2)} €`;
}

function formatStock(stock, tipo) {
  const s = stock == null ? '-' : String(stock);
  const t = tipo ? String(tipo) : '';
  return t ? `${s} ${t}` : s;
}

function categoriaLabel(idCategoria) {
  if (idCategoria == null || idCategoria === '') return 'Sin categoria';
  const key = String(idCategoria);
  return categoriasById.value[key] || `Categoria ${key}`;
}

async function reverseGeocode(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Error obteniendo direccion');
  const data = await res.json();
  return data?.display_name || '';
}

function extraerCalle(displayName) {
  if (!displayName || typeof displayName !== 'string') return '';
  const first = displayName.split(',')[0] || '';
  return first.trim();
}

async function loadUbicacion() {
  if (!hasCoords.value) {
    ubicacionTexto.value = 'No hay ubicacion seleccionada.';
    return;
  }

  const lat = Number(auth.user.lat);
  const lng = Number(auth.user.lng);
  ubicacionTexto.value = 'Buscando direccion...';
  try {
    const displayName = await reverseGeocode(lat, lng);
    const calle = extraerCalle(displayName);
    ubicacionTexto.value = calle || displayName || 'Direccion no disponible.';
  } catch {
    ubicacionTexto.value = 'No se pudo obtener la direccion.';
  }
}

function goCoords() {
  router.push(hasCoords.value ? '/coords?edit=1' : '/coords');
}

async function logout() {
  await auth.logout();
  router.push('/login');
}

async function loadCategorias() {
  try {
    const res = await axios.get('/categorias');
    const list = Array.isArray(res.data) ? res.data : [];
    categorias.value = list;
    const map = {};
    list.forEach((c) => {
      if (c?.id == null) return;
      map[String(c.id)] = String(c.nombre || `Categoria ${c.id}`);
    });
    categoriasById.value = map;
  } catch {
    categorias.value = [];
    categoriasById.value = {};
  }
}

async function loadMyProducts() {
  loadingProducts.value = true;
  try {
    const res = await axios.get('/productos/me');
    myProducts.value = Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudieron cargar tus productos.'}`);
    myProducts.value = [];
  } finally {
    loadingProducts.value = false;
  }
}

function startEdit(p) {
  editingId.value = p.id;
  editFile.value = null;
  editPreviewSrc.value = '';
  editForm.value = {
    nombre: p.nombre || '',
    id_categoria: p.id_categoria == null ? '' : String(p.id_categoria),
    tipo: p.tipo || '',
    stock: p.stock ?? 0,
    precio: p.precio ?? 0,
    descripcion: p.descripcion || '',
    imagen_anterior: p.imagen || '',
  };
}

function cancelEdit() {
  editingId.value = null;
  editForm.value = null;
  editFile.value = null;
  editPreviewSrc.value = '';
}

function onEditFileChange(e) {
  editFile.value = e.target?.files?.[0] || null;
  editPreviewSrc.value = editFile.value ? URL.createObjectURL(editFile.value) : '';
}

async function saveEdit() {
  if (!editingId.value || !editForm.value) return;
  savingEdit.value = true;
  try {
    const fd = new FormData();
    fd.append('nombre', editForm.value.nombre);
    fd.append('id_categoria', editForm.value.id_categoria);
    fd.append('tipo', editForm.value.tipo);
    fd.append('stock', String(editForm.value.stock));
    fd.append('precio', String(editForm.value.precio));
    fd.append('descripcion', editForm.value.descripcion);

    if (editFile.value) {
      fd.append('imagen', editFile.value);
    } else if (editForm.value.imagen_anterior) {
      fd.append('imagen_anterior', editForm.value.imagen_anterior);
    }

    await axios.put(`/productos/${editingId.value}`, fd);
    await loadMyProducts();
    cancelEdit();
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo guardar el producto.'}`);
  } finally {
    savingEdit.value = false;
  }
}

async function deleteProduct(p) {
  const ok = confirm(`Eliminar producto "${p.nombre}"?`);
  if (!ok) return;
  try {
    await axios.delete(`/productos/${p.id}`);
    await loadMyProducts();
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo eliminar.'}`);
  }
}

onMounted(async () => {
  await auth.fetchMe();
  if (!isLoggedIn.value) return;
  await loadCategorias();
  await loadUbicacion();
  await loadMyProducts();
});
</script>

