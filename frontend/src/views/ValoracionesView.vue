<template>
  <main class="page">
    <div class="products-header">
      <div>
        <h1>Valoraciones</h1>
        <div class="subtitle">Recibidas y enviadas</div>
      </div>
      <button class="btn" type="button" @click="loadAll">Recargar</button>
    </div>

    <div v-if="!isLoggedIn" class="card">
      Necesitas iniciar sesion.
      <RouterLink to="/login">Ir a login</RouterLink>
    </div>

    <div v-else class="card">
      <div class="hint" style="margin-bottom: 12px">
        Recibidas: GET /api/users/:id/ratings · Enviadas: GET /api/users/:id/ratings/sent
      </div>

      <div v-if="loading" class="hint">Cargando...</div>

      <template v-else>
        <h2 style="margin: 0 0 10px">Recibidas</h2>
        <div v-if="recibidas.length === 0" class="hint" style="margin-bottom: 14px">
          No tienes valoraciones recibidas.
        </div>
        <ul v-else style="list-style: none; padding: 0; margin: 0 0 18px; display: flex; flex-direction: column; gap: 8px">
          <li
            v-for="v in recibidas"
            :key="v.id"
            style="border: 1px solid #e7e7e7; border-radius: 10px; padding: 10px"
          >
            <div class="meta">Reserva: {{ v.id_reserva }} · Autor: {{ v.id_autor }}</div>
            <div style="margin-top: 6px">
              Producto: {{ v.nota_producto ?? '-' }} · Entrega: {{ v.nota_entrega ?? '-' }} · Negociacion:
              {{ v.nota_negociacion ?? '-' }}
            </div>
            <div v-if="v.comentario" style="margin-top: 6px">{{ v.comentario }}</div>
          </li>
        </ul>

        <h2 style="margin: 0 0 10px">Enviadas</h2>
        <div v-if="enviadas.length === 0" class="hint">No tienes valoraciones enviadas.</div>
        <ul v-else style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px">
          <li
            v-for="v in enviadas"
            :key="v.id"
            style="border: 1px solid #e7e7e7; border-radius: 10px; padding: 10px"
          >
            <div class="meta">Reserva: {{ v.id_reserva }} · Destinatario: {{ v.id_destinatario }}</div>
            <div style="margin-top: 6px">
              Producto: {{ v.nota_producto ?? '-' }} · Entrega: {{ v.nota_entrega ?? '-' }} · Negociacion:
              {{ v.nota_negociacion ?? '-' }}
            </div>
            <div v-if="v.comentario" style="margin-top: 6px">{{ v.comentario }}</div>
          </li>
        </ul>
      </template>
    </div>
  </main>
</template>

<script setup>
import axios from 'axios';
import { computed, onMounted, ref } from 'vue';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();

const recibidas = ref([]);
const enviadas = ref([]);
const loading = ref(false);

const isLoggedIn = computed(() => Boolean(auth.user?.id));

async function loadAll() {
  loading.value = true;
  try {
    const id = auth.user.id;
    const [r1, r2] = await Promise.all([axios.get(`/users/${id}/ratings`), axios.get(`/users/${id}/ratings/sent`)]);
    recibidas.value = Array.isArray(r1.data?.ratings) ? r1.data.ratings : [];
    enviadas.value = Array.isArray(r2.data?.ratings) ? r2.data.ratings : [];
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudieron cargar las valoraciones'}`);
    recibidas.value = [];
    enviadas.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  await auth.fetchMe();
  if (isLoggedIn.value) {
    await loadAll();
  }
});
</script>
