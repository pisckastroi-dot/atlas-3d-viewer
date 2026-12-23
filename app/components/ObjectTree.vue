<script setup>
defineProps({ items: { type: Array, required: true } })
const { state, select, toggle } = useViewer()
</script>

<template>
  <ul>
    <li v-for="item in items" :key="item.id">
      <div :class="{ on: state.selected?.id === item.id }">
        <v-btn size="x-small" variant="text" :icon="item.visible ? 'mdi-eye' : 'mdi-eye-off'"
          :aria-label="item.visible ? 'Скрыть' : 'Показать'" @click="toggle(item)" />
        <button @click="select(item.id)">{{ item.name }}</button>
      </div>
      <ObjectTree v-if="item.children.length" :items="item.children" />
    </li>
  </ul>
</template>

<style scoped>
ul { list-style: none; font-size: 13px }
ul ul { padding-left: 18px }
.on { color: #ffb300 }
</style>
