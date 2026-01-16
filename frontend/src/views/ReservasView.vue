<template>
  <main class="page">
    <div class="products-header">
      <div>
        <h1>Reservas</h1>
        <div class="subtitle">{{ subtitle }}</div>
      </div>
      <button class="btn" type="button" @click="loadReservas">Recargar</button>
    </div>

    <div v-if="!isLoggedIn" class="card">
      Necesitas iniciar sesion para ver tus reservas.
      <RouterLink to="/login">Ir a login</RouterLink>
    </div>

    <div v-else class="card">
      <div v-if="reservas.length === 0" class="hint">No tienes reservas.</div>

      <!-- Formato lista (sin tarjetas por cada item) -->
      <div v-else style="display: flex; flex-direction: column; gap: 12px">
        <div
          v-for="r in reservas"
          :key="r.id"
          style="border: 1px solid #e7e7e7; border-radius: 12px; padding: 12px"
        >
          <div style="display: flex; align-items: start; justify-content: space-between; gap: 10px">
            <div style="font-weight: 700">#{{ r.id }} · {{ r.producto_nombre || 'Producto' }}</div>
            <div class="price">{{ r.estado }}</div>
          </div>

          <div class="meta" style="margin-top: 8px">
            Cantidad: <b>{{ r.cantidad }}</b> · Punto: {{ r.punto_descripcion || '-' }}
            <br />
            Vendedor: {{ r.id_vendedor }} · Comprador: {{ r.id_comprador }} · Fecha: {{ formatDate(r.fecha_creacion) }}
          </div>

          <div class="actions" style="margin-top: 10px; flex-wrap: wrap">
            <button class="btn" type="button" @click="$router.push(`/mensajes/${r.id}`)">Mensajes</button>

            <button
              v-if="isComprador(r) && canCancel(r)"
              class="btn btn-primary"
              type="button"
              @click="cancelar(r)"
            >
              Cancelar
            </button>

            <div v-if="isVendedor(r)" style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap">
              <select v-model="estadoEdit[r.id]" class="input" style="max-width: 170px">
                <option value="pendiente">pendiente</option>
                <option value="aceptada">aceptada</option>
                <option value="rechazada">rechazada</option>
                <option value="completada">completada</option>
              </select>
              <button class="btn" type="button" @click="cambiarEstado(r)">Guardar estado</button>
            </div>
          </div>

          <div v-if="r.estado === 'completada'" style="margin-top: 14px">
            <div class="hint">Valoracion</div>

            <div class="field">
              <label class="label">Nota producto (1-5)</label>
              <input
                v-model="valoracionForm[r.id].nota_producto"
                class="input"
                type="number"
                min="1"
                max="5"
              />
            </div>

            <div class="field">
              <label class="label">Nota entrega (1-5)</label>
              <input
                v-model="valoracionForm[r.id].nota_entrega"
                class="input"
                type="number"
                min="1"
                max="5"
              />
            </div>

            <div class="field">
              <label class="label">Nota negociacion (1-5)</label>
              <input
                v-model="valoracionForm[r.id].nota_negociacion"
                class="input"
                type="number"
                min="1"
                max="5"
              />
            </div>

            <div class="field">
              <label class="label">Comentario</label>
              <input v-model="valoracionForm[r.id].comentario" class="input" placeholder="Opcional" />
            </div>

            <button class="btn btn-primary" type="button" @click="enviarValoracion(r)">
              Enviar valoracion
            </button>
          </div>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup>
import axios from 'axios';
import { computed, onMounted, reactive, ref } from 'vue';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();

const reservas = ref([]);
const loading = ref(false);
const subtitle = ref('Cargando...');
const estadoEdit = reactive({});
const valoracionForm = reactive({});

const isLoggedIn = computed(() => Boolean(auth.user?.id));

function formatDate(value) {
  if (!value) return '-';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

function isComprador(r) {
  return String(r.id_comprador) === String(auth.user?.id);
}

function isVendedor(r) {
  return String(r.id_vendedor) === String(auth.user?.id);
}

function canCancel(r) {
  return r.estado === 'pendiente' || r.estado === 'aceptada';
}

function ensureForms(r) {
  if (estadoEdit[r.id] == null) estadoEdit[r.id] = r.estado || 'pendiente';
  if (!valoracionForm[r.id]) {
    valoracionForm[r.id] = {
      nota_producto: 5,
      nota_entrega: 5,
      nota_negociacion: 5,
      comentario: '',
    };
  }
}

async function loadReservas() {
  loading.value = true;
  subtitle.value = 'Cargando...';
  try {
    const res = await axios.get('/reservations');
    const list = Array.isArray(res.data?.reservations) ? res.data.reservations : [];
    reservas.value = list;
    list.forEach((r) => ensureForms(r));
    subtitle.value = list.length ? `${list.length} reserva(s)` : 'No tienes reservas';
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    reservas.value = [];
    subtitle.value = 'No se pudieron cargar';
    alert(`Error: ${msg || 'No se pudieron cargar las reservas'}`);
  } finally {
    loading.value = false;
  }
}

async function cancelar(r) {
  const ok = confirm(`Cancelar la reserva #${r.id}?`);
  if (!ok) return;
  try {
    await axios.put(`/reservations/${r.id}/cancel`);
    await loadReservas();
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo cancelar'}`);
  }
}

async function cambiarEstado(r) {
  try {
    await axios.put(`/reservations/${r.id}/status`, { estado: estadoEdit[r.id] });
    await loadReservas();
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo cambiar el estado'}`);
  }
}

async function enviarValoracion(r) {
  try {
    const f = valoracionForm[r.id];
    await axios.post(`/reservations/${r.id}/ratings`, {
      nota_producto: f.nota_producto,
      nota_entrega: f.nota_entrega,
      nota_negociacion: f.nota_negociacion,
      comentario: f.comentario,
    });
    alert('Valoracion enviada');
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo enviar la valoracion'}`);
  }
}

onMounted(async () => {
  await auth.fetchMe();
  if (isLoggedIn.value) {
    await loadReservas();
  } else {
    subtitle.value = 'Necesitas login';
  }
});
</script>
