<script setup>
const emit = defineEmits(['ready'])
const { state, init, load, destroy } = useViewer()
const el = ref()
onMounted(() => { init(el.value); emit('ready') })
onBeforeUnmount(destroy)
</script>

<template>
  <section class="viewer">
    <div ref="el" class="canvas" />
    <div v-if="state.loading" class="overlay">
      <v-progress-circular :model-value="state.progress" :indeterminate="!state.progress" color="amber" />
    </div>
    <div v-else-if="state.error" class="overlay">
      <v-alert type="error" max-width="420">{{ state.error }}</v-alert>
      <v-btn v-if="state.model" @click="load(state.model)">Повторить</v-btn>
    </div>
  </section>
</template>

<style scoped>
.viewer { flex: 1; position: relative; min-width: 0 }
.canvas { position: absolute; inset: 0; overflow: hidden }
.overlay { position: absolute; inset: 0; display: flex; flex-direction: column; gap: 12px; align-items: center; justify-content: center; pointer-events: none }
.overlay .v-btn { pointer-events: auto }
</style>
