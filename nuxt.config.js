export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  ssr: false,
  css: ['vuetify/styles', '@mdi/font/css/materialdesignicons.css'],
  build: { transpile: ['vuetify'] },
  app: { head: { title: '3D Object Viewer' } }
})
