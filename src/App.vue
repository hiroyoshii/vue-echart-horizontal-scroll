<template>
  <main class="app">
    <h1>Vue + ECharts bar graph with horizontal scroll</h1>

    <LazyHorizontalBarChart />
  </main>
</template>

<script setup>
import LazyHorizontalBarChart from './components/LazyHorizontalBarChart.vue';
</script>

<style>
@import "tailwindcss";
</style>

<style scoped>
.app {
  font-family: Inter, 'Noto Sans JP', system-ui, -apple-system, sans-serif;
  max-width: 1100px;
  margin: 0 auto;
  padding: 20px;
}

h1 {
  margin: 0;
  font-size: 24px;
}

.description {
  margin: 12px 0 20px;
  color: #495057;
}
</style>