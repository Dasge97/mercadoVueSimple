<template>
  <main class="page">
    <h1>Iniciar sesion</h1>

    <form id="loginForm" @submit.prevent="doLogin">
      <input v-model="email" type="email" placeholder="Email" required />
      <input v-model="contrasena" type="password" placeholder="Contrasena" required />
      <button type="submit" :disabled="loading">{{ loading ? 'Entrando...' : 'Entrar' }}</button>
    </form>

    <p>No tienes cuenta? <RouterLink to="/registro">Registrate</RouterLink></p>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();

const email = ref('');
const contrasena = ref('');
const loading = ref(false);

onMounted(async () => {
  await auth.fetchMe();
  if (auth.user?.id) {
    router.push('/comprar');
  }
});

async function doLogin() {
  loading.value = true;
  try {
    const user = await auth.login(email.value, contrasena.value);

    // Si el usuario NO tiene coordenadas, le obligamos a seleccionarlas una vez.
    const hasCoords = Number.isFinite(Number(user?.lat)) && Number.isFinite(Number(user?.lng));
    router.push(hasCoords ? '/comprar' : '/coords');
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo iniciar sesion'}`);
  } finally {
    loading.value = false;
  }
}
</script>

