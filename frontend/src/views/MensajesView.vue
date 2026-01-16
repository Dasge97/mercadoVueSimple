<template>
  <main class="page">
    <div class="products-header">
      <div>
        <h1>Mensajes</h1>
        <div class="subtitle">Reserva #{{ reservaId }}</div>
      </div>
      <button class="btn" type="button" @click="$router.push('/reservas')">Volver</button>
    </div>

    <div v-if="!isLoggedIn" class="card">
      Necesitas iniciar sesion.
      <RouterLink to="/login">Ir a login</RouterLink>
    </div>

    <div v-else class="card">
      <div v-if="loading">Cargando mensajes...</div>

      <div v-else style="margin-bottom: 14px">
        <div v-if="messages.length === 0" class="hint">No hay mensajes todavía.</div>

        <!-- Lista simple (sin tarjetas por mensaje) -->
        <ul v-else style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px">
          <li
            v-for="m in messages"
            :key="m.id"
            style="border: 1px solid #e7e7e7; border-radius: 10px; padding: 10px"
          >
            <div style="font-size: 12px; color: #6c6c6c">
              {{ formatDate(m.fecha_creacion) }}
            </div>
            <div style="margin-top: 6px">{{ m.mensaje }}</div>
          </li>
        </ul>
      </div>

      <div class="field">
        <label class="label">Escribir mensaje</label>
        <input v-model="newMessage" class="input" placeholder="Hola..." />
      </div>

      <div class="actions">
        <button class="btn btn-primary" type="button" :disabled="sending || !newMessage" @click="send">
          {{ sending ? 'Enviando...' : 'Enviar' }}
        </button>
        <button class="btn" type="button" @click="loadMessages">Recargar</button>
      </div>
    </div>
  </main>
</template>

<script setup>
import axios from 'axios';
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const route = useRoute();

const messages = ref([]);
const newMessage = ref('');
const loading = ref(false);
const sending = ref(false);

const isLoggedIn = computed(() => Boolean(auth.user?.id));
const reservaId = computed(() => route.params?.id);

function formatDate(value) {
  if (!value) return '-';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

async function loadMessages() {
  loading.value = true;
  try {
    const res = await axios.get(`/reservations/${reservaId.value}/messages`);
    messages.value = Array.isArray(res.data?.messages) ? res.data.messages : [];
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudieron cargar los mensajes'}`);
    messages.value = [];
  } finally {
    loading.value = false;
  }
}

async function send() {
  if (!newMessage.value) return;
  sending.value = true;
  try {
    await axios.post(`/reservations/${reservaId.value}/messages`, { mensaje: newMessage.value });
    newMessage.value = '';
    await loadMessages();
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo enviar'}`);
  } finally {
    sending.value = false;
  }
}

onMounted(async () => {
  await auth.fetchMe();
  if (isLoggedIn.value) {
    await loadMessages();
  }
});
</script>
