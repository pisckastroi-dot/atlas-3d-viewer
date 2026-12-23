<script setup>
const { state, load, resetCamera } = useViewer()
const catalog = ref([])
const panels = ref(true)
const catalogError = ref('')
async function start() {
  try {
    const list = await $fetch('/data/catalog.json')
    catalog.value = await Promise.all(list.map(async m => {
      const r = await fetch(m.modelUrl, { method: 'HEAD' }).catch(() => null)
      return { ...m, available: !!r?.ok && !r.headers.get('content-type')?.includes('text/html') }
    }))
    const first = catalog.value.find(m => m.available)
    if (first) load(first)
  } catch (e) {
    console.error(e)
    catalogError.value = 'Не удалось прочитать каталог'
  }
}
</script>

<template>
  <v-app>
    <div class="shell">
      <header>
        <v-icon icon="mdi-cube-scan" color="amber" />
        <b>3D Object Viewer</b>
        <span class="muted">{{ state.model?.name }}</span>
        <v-spacer />
        <v-btn size="small" variant="text" prepend-icon="mdi-camera-retake" @click="resetCamera">Сбросить камеру</v-btn>
        <v-btn size="small" variant="text" icon="mdi-dock-window" title="Показать или скрыть панели" @click="panels = !panels" />
      </header>
      <main>
        <aside v-show="panels">
          <h2>Каталог</h2>
          <p v-if="catalogError">{{ catalogError }}</p>
          <button v-for="m in catalog" :key="m.id" class="card" :class="{ active: state.model?.id === m.id }"
            :disabled="!m.available || state.loading" @click="load(m)">
            <img v-if="m.thumbnail" :src="m.thumbnail" alt="">
            <v-icon v-else :icon="m.icon || 'mdi-cube-outline'" />
            <span><b>{{ m.name }}</b><small>{{ m.category }}. {{ m.available ? m.description : 'Файл модели отсутствует' }}</small>
              <small v-if="m.available">Открыть</small></span>
          </button>
          <h2>Объекты модели</h2>
          <ObjectTree :items="state.tree" />
        </aside>
        <SceneViewer @ready="start" />
        <aside v-show="panels"><PropertiesPanel /></aside>
      </main>
      <footer>
        <span>ЛКМ: вращение. Колесо: масштаб. ПКМ: перемещение. Щелчок: выбор.</span>
        <v-spacer />
        <span>{{ state.loading ? 'Загрузка…' : state.error ? 'Ошибка' : 'Готово' }}. Элементов: {{ state.count }}</span>
      </footer>
    </div>
  </v-app>
</template>

<style>
html { overflow: hidden }
aside li button:not(.v-btn) { border: 0 }
aside button.card, aside li button:not(.v-btn) { background: transparent; color: inherit; cursor: pointer }
aside button.card:disabled { cursor: default }
.shell { height: 100vh; display: flex; flex-direction: column; background: #121922 }
header, footer { display: flex; align-items: center; gap: 12px; padding: 8px 16px; border-bottom: 1px solid #2c3949 }
footer { font-size: 12px; border-top: 1px solid #2c3949 }
main { flex: 1; display: flex; min-height: 0 }
aside { width: 290px; overflow: auto; padding: 12px }
h2 { font-size: 14px; margin: 8px 0 }
.muted, small, dt { color: #93a4b8 }
.card { display: flex; gap: 10px; width: 100%; text-align: left; padding: 10px; margin-bottom: 8px; border: 1px solid #2c3949; border-radius: 6px }
.card.active { border-color: #ffb300 }
.card:disabled { opacity: .5 }
.card img { width: 48px; height: 48px; object-fit: cover }
.card small { display: block }
</style>
