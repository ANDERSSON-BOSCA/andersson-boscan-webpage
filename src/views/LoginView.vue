<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { authService } from '../services/AuthService'

const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const ver = ref(false)
const loading = ref(false)
const errorMsg = ref('')
// El panel manda aquí con ?renovar cuando falta la sesión que habilita "Copiar token".
const renovar = 'renovar' in route.query

// Solo rutas internas: un ?r=https://otro-sitio no debe sacar al usuario del panel.
const destino = () => {
  const r = String(route.query.r ?? '')
  return r.startsWith('/') && !r.startsWith('//') ? r : '/metricas'
}

const handleLogin = async () => {
  loading.value = true
  errorMsg.value = ''
  try {
    await authService.login(email.value, password.value)
    await router.replace(destino())
  } catch (error: any) {
    errorMsg.value = error?.status === 401 ? 'Correo o contraseña incorrectos.' : error?.message || 'No se pudo entrar. Inténtalo de nuevo.'
    loading.value = false
  }
}
</script>

<template>
  <main class="login">
    <div class="tarjeta">
      <div class="marca">
        <span class="logo" aria-hidden="true">B&amp;M</span>
        <span><strong>Boscán &amp; La Moni</strong><small>Panel interno</small></span>
      </div>

      <h1>Iniciar sesión</h1>
      <p v-if="renovar" class="aviso" role="status">Entra una vez más para activar <strong>Copiar token</strong>.</p>

      <form @submit.prevent="handleLogin">
        <label for="email">Correo</label>
        <input
          id="email"
          v-model="email"
          name="email"
          type="email"
          autocomplete="username"
          spellcheck="false"
          enterkeyhint="next"
          required
        />

        <label for="current-password">Contraseña</label>
        <div class="clave">
          <input
            id="current-password"
            v-model="password"
            name="password"
            :type="ver ? 'text' : 'password'"
            autocomplete="current-password"
            enterkeyhint="done"
            required
          />
          <button type="button" class="ver" :aria-pressed="ver" @click="ver = !ver">
            <i :class="ver ? 'fa-solid fa-eye-slash' : 'fa-solid fa-eye'" aria-hidden="true"></i>
            <span class="sr">Mostrar contraseña</span>
          </button>
        </div>

        <p v-if="errorMsg" class="error" role="alert">{{ errorMsg }}</p>

        <button type="submit" class="entrar" :disabled="loading">
          {{ loading ? 'Entrando…' : 'Iniciar sesión' }}
        </button>
      </form>
    </div>
  </main>
</template>

<style lang="scss" scoped>
$rojo: #fe2c55;
$cian: #25f4ee;
$borde: rgba(255, 255, 255, 0.12);
$suave: #9a9aa3;

.login {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 2rem 1rem;
  background:
    radial-gradient(60rem 30rem at 10% -10%, rgba($cian, 0.12), transparent 60%),
    radial-gradient(50rem 30rem at 110% 110%, rgba($rojo, 0.14), transparent 60%),
    #0b0b0d;
  color: #f5f5f7;
}
.tarjeta {
  inline-size: min(100%, 26rem);
  padding: 2.25rem 2rem;
  border: 1px solid $borde;
  border-radius: 1.25rem;
  background: rgba(20, 20, 24, 0.9);
  box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.45);
}
.marca {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  line-height: 1.2;
  margin-block-end: 2rem;
  span:last-child { display: flex; flex-direction: column; }
  small { color: $suave; font-size: 0.85rem; }
}
.logo {
  display: grid;
  place-items: center;
  inline-size: 2.5rem;
  block-size: 2.5rem;
  border-radius: 0.75rem;
  background: linear-gradient(135deg, $cian, $rojo);
  color: #000;
  font-weight: 800;
  font-size: 0.85rem;
}
h1 {
  font-size: 1.75rem;
  margin: 0 0 1.5rem;
}
form {
  display: grid;
  gap: 0.5rem;
}
label {
  color: $suave;
  font-size: 0.95rem;
  &:not(:first-child) { margin-block-start: 0.75rem; }
}
input {
  inline-size: 100%;
  font: inherit;
  padding: 0.85rem 1rem;
  border-radius: 0.7rem;
  border: 1px solid $borde;
  background: #0e0e11;
  color: #fff;
  &:focus-visible { outline: 2px solid $cian; outline-offset: 2px; }
}
.clave {
  position: relative;
  input { padding-inline-end: 3.25rem; }
}
.ver {
  position: absolute;
  inset-block: 0.35rem;
  inset-inline-end: 0.35rem;
  inline-size: 2.6rem;
  border: 0;
  border-radius: 0.5rem;
  background: none;
  color: $suave;
  cursor: pointer;
  &:hover, &[aria-pressed='true'] { color: #fff; }
  &:focus-visible { outline: 2px solid $cian; }
}
.entrar {
  margin-block-start: 1.25rem;
  min-block-size: 3rem;
  font: inherit;
  font-weight: 700;
  border: 0;
  border-radius: 0.7rem;
  background: $rojo;
  color: #fff;
  cursor: pointer;
  &:hover { background: #e0244a; }
  &:disabled { opacity: 0.6; cursor: default; }
  &:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
}
.error {
  margin: 0.5rem 0 0;
  color: #fca5a5;
}
.aviso {
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  border-radius: 0.7rem;
  background: rgba(251, 191, 36, 0.1);
  color: #fbbf24;
}
.sr {
  position: absolute;
  inline-size: 1px;
  block-size: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
