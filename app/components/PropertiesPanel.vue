<script setup>
const { state, select } = useViewer()
const rows = computed(() => {
  const s = state.selected
  if (!s) return []
  return [['Тип', s.type], ['Категория', s.category], ['Описание', s.description],
    ['Размеры (Ш × В × Г), ед. модели', s.size], ['Материал', s.material],
    ...Object.entries(s.extra).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : v]),
    ['Идентификатор', s.key]]
})
</script>

<template>
  <h2>Характеристики</h2>
  <p v-if="!state.selected" class="muted">Выберите объект на сцене или в списке слева.</p>
  <template v-else>
    <h3>{{ state.selected.name || 'Без названия' }}</h3>
    <dl>
      <template v-for="[k, v] in rows" :key="k">
        <dt>{{ k }}</dt><dd>{{ v || v === 0 ? v : 'Не указано' }}</dd>
      </template>
    </dl>
    <v-btn size="small" variant="tonal" @click="select(null)">Снять выбор</v-btn>
  </template>
</template>

<style scoped>
dl { font-size: 13px; margin: 10px 0 }
dd { margin-bottom: 8px; overflow-wrap: anywhere }
</style>
