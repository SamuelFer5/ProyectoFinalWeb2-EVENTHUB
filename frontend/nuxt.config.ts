// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  // La sesion se guarda en localStorage, por eso la app corre del lado del cliente (SPA).
  ssr: false,

  css: ['~/assets/scss/main.scss'],

  app: {
    head: {
      title: 'EventHub',
      htmlAttrs: { lang: 'es' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Plataforma para publicar, descubrir y reservar eventos' },
      ],
    },
  },

  // Se sobrescriben con NUXT_PUBLIC_API_BASE y NUXT_PUBLIC_GOOGLE_CLIENT_ID.
  runtimeConfig: {
    public: {
      apiBase: 'http://localhost:3000/api',
      googleClientId: '',
    },
  },
})
