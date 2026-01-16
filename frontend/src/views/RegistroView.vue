<template>
  <main class="page">
    <h1>Crear cuenta</h1>

    <input v-model="nombre" type="text" placeholder="Nombre completo" />
    <input v-model="nickname" type="text" placeholder="Nickname" />
    <input v-model="email" type="email" placeholder="Email" />
    <input v-model="contrasena" type="password" placeholder="Contrasena" />

    <button :disabled="loading" @click="doRegister">{{ loading ? 'Creando...' : 'Registrarse' }}</button>

    <br />
    <RouterLink to="/login">Volver al login</RouterLink>
  </main>
</template>

<script setup>
import { ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();

const nombre = ref('');
const nickname = ref('');
const email = ref('');
const contrasena = ref('');
const loading = ref(false);

async function doRegister() {
  loading.value = true;
  try {
    await auth.register({
      nombre: nombre.value,
      nickname: nickname.value,
      email: email.value,
      contrasena: contrasena.value,
    });
    alert('Usuario creado. Ahora inicia sesion.');
    router.push('/login');
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    alert(`Error: ${msg || 'No se pudo registrar'}`);
  } finally {
    loading.value = false;
  }
}
</script>

