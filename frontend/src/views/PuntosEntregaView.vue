<template>
  <main class="page">
    <div class="header">
      <div>
        <h1>Configurar puntos de entrega</h1>
        <p class="muted">
          Haz click en el mapa para añadir varios puntos. Luego pulsa "Guardar todo" para enviarlos al
          backend.
        </p>
      </div>
      <button class="btn" type="button" @click="router.push('/perfil')">Volver a perfil</button>
    </div>

    <p v-if="!isLoggedIn" class="muted">
      Necesitas iniciar sesion para ver/guardar puntos de entrega.
      <RouterLink to="/login">Ir a login</RouterLink>
    </p>

    <section v-else class="layout">
      <div id="map" aria-label="Mapa"></div>

      <aside class="card">
        <h2>Puntos seleccionados</h2>
        <div class="actions">
          <button class="btn" type="button" @click="myLocation">Mi ubicacion</button>
          <button class="btn btn-primary" type="button" :disabled="points.length === 0 || saving" @click="saveAll">
            {{ saving ? 'Guardando...' : 'Guardar todo' }}
          </button>
        </div>

        <div class="table-wrap">
          <table class="table" aria-label="Tabla de puntos de entrega">
            <thead>
              <tr>
                <th>#</th>
                <th>Calle</th>
                <th>Numero</th>
                <th>Poblacion</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(p, idx) in points" :key="idx">
                <td>{{ idx + 1 }}</td>
                <td>{{ p.road || 'Buscando...' }}</td>
                <td>{{ p.houseNumber || '-' }}</td>
                <td>{{ p.town || '-' }}</td>
                <td>
                  <button class="btn btn-danger" type="button" @click="removePoint(p)">Eliminar</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="status" role="status" aria-live="polite">{{ statusText }}</div>
      </aside>
    </section>
  </main>
</template>

<script setup>
import axios from 'axios';
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.js';

const auth = useAuthStore();
const router = useRouter();

const points = ref([]);
const statusText = ref('');
const saving = ref(false);
const MAX_PUNTOS = 5;

let map = null;

const isLoggedIn = computed(() => Boolean(auth.user?.id));

function setStatus(text) {
  statusText.value = text || '';
}

async function reverseGeocodeDetail(lat, lng) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error('Error obteniendo direccion');
  const data = await res.json();
  const address = data?.address || {};
  return {
    displayName: data?.display_name || '',
    road: address.road || address.pedestrian || address.footway || '',
    houseNumber: address.house_number || '',
    town:
      address.town ||
      address.city ||
      address.village ||
      address.municipality ||
      address.suburb ||
      '',
  };
}

function fitToPoints() {
  if (!map) return;
  const L = window.L;
  const latLngs = points.value.map((p) => [p.lat, p.lng]);
  if (!latLngs.length) return;
  if (latLngs.length === 1) {
    map.setView(latLngs[0], 16);
    return;
  }
  const bounds = L.latLngBounds(latLngs);
  map.fitBounds(bounds, { padding: [20, 20], maxZoom: 16 });
}

function createMap() {
  const L = window.L;
  if (!L) {
    alert('Leaflet no esta cargado. Revisa index.html');
    return;
  }

  map = L.map('map').setView([39.0717, -0.2668], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: 'Hecho por m :D',
  }).addTo(map);

  map.on('click', async (e) => {
    const lat = e?.latlng?.lat;
    const lng = e?.latlng?.lng;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    await addPoint(lat, lng);
  });
}

function myLocation() {
  if (!('geolocation' in navigator)) return;
  if (!map) return;

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
      map.setView([latitude, longitude], 14);
    },
    () => {},
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
  );
}

async function addPoint(lat, lng) {
  if (points.value.length >= MAX_PUNTOS) {
    setStatus(`Maximo ${MAX_PUNTOS} puntos de entrega.`);
    return;
  }

  setStatus('');
  const L = window.L;
  const marker = L.marker([lat, lng]).addTo(map);
  const point = { lat, lng, marker, road: '', houseNumber: '', town: '', displayName: '' };
  points.value.push(point);
  fitToPoints();

  try {
    const detail = await reverseGeocodeDetail(lat, lng);
    point.displayName = detail.displayName;
    point.road = detail.road;
    point.houseNumber = detail.houseNumber;
    point.town = detail.town;
  } catch {
    point.road = 'Direccion no disponible';
  }
}

function removePoint(p) {
  try {
    if (p.marker && map) map.removeLayer(p.marker);
  } catch {}
  const idx = points.value.indexOf(p);
  if (idx >= 0) points.value.splice(idx, 1);
  fitToPoints();
  setStatus('');
}

async function saveAll() {
  if (points.value.length === 0) return;
  if (points.value.length > MAX_PUNTOS) {
    setStatus(`Maximo ${MAX_PUNTOS} puntos de entrega.`);
    return;
  }

  saving.value = true;
  setStatus('');
  try {
    const payload = points.value.map((p) => {
      const parts = [];
      if (p.road) parts.push(p.road + (p.houseNumber ? ` ${p.houseNumber}` : ''));
      if (p.town) parts.push(p.town);
      const descripcion = parts.join(', ') || p.displayName || null;
      return { lat: p.lat, lng: p.lng, descripcion };
    });

    const res = await axios.post('/puntos-entrega/bulk', { puntos: payload });
    const inserted = Number(res.data?.inserted) || payload.length;
    setStatus(`Guardados ${inserted} punto(s).`);
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    setStatus(`Error: ${msg || 'No se pudieron guardar los puntos.'}`);
  } finally {
    saving.value = false;
  }
}

async function loadMyPuntosEntrega() {
  setStatus('Cargando puntos...');
  try {
    const res = await axios.get('/puntos-entrega/me');
    const rows = Array.isArray(res.data) ? res.data : [];

    // limpiar marcadores antiguos
    points.value.forEach((p) => {
      try {
        if (p.marker && map) map.removeLayer(p.marker);
      } catch {}
    });
    points.value = [];

    const L = window.L;
    rows.slice(0, MAX_PUNTOS).forEach((r) => {
      const lat = Number(r?.lat);
      const lng = Number(r?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const marker = L.marker([lat, lng]).addTo(map);
      points.value.push({ lat, lng, marker, road: '', houseNumber: '', town: '', displayName: '' });
    });

    fitToPoints();
    setStatus(points.value.length ? '' : 'No tienes puntos de entrega guardados.');

    await Promise.all(
      points.value.map(async (p) => {
        try {
          const detail = await reverseGeocodeDetail(p.lat, p.lng);
          p.displayName = detail.displayName;
          p.road = detail.road;
          p.houseNumber = detail.houseNumber;
          p.town = detail.town;
        } catch {
          p.road = 'Direccion no disponible';
        }
      })
    );
  } catch (err) {
    const msg = err?.response?.data?.error || err?.response?.data?.message || err?.message;
    setStatus(`Error: ${msg || 'No se pudieron cargar los puntos.'}`);
  }
}

onMounted(async () => {
  await auth.fetchMe();
  if (!isLoggedIn.value) return;
  createMap();
  await loadMyPuntosEntrega();
});

onBeforeUnmount(() => {
  try {
    if (map) map.remove();
  } catch {}
  map = null;
  points.value = [];
});
</script>

