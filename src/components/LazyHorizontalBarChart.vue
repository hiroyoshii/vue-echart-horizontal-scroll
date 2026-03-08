<template>
  <section class="rounded-[10px] border border-[#dee2e6] bg-white p-[14px]">
    <header class="mb-2 flex items-center justify-between">
      <div class="flex gap-[14px] text-[13px] text-[#495057]">
        <span>表示中: {{ visibleBarCount }} / {{ totalPoints }}</span>
        <span v-if="isBusy" class="text-[#1d4ed8]">追加読み込み中...</span>
        <span v-else-if="!hasMore">すべて読み込み済み</span>
      </div>
      <button
        class="cursor-pointer rounded-md border border-[#ced4da] bg-[#f8f9fa] px-3 py-1.5 text-[#212529] disabled:cursor-not-allowed disabled:opacity-60"
        :disabled="isBusy"
        @click="resetData"
      >
        リセット
      </button>
    </header>

    <div class="relative">
      <v-chart
        ref="chartRef"
        class="h-[520px] w-full"
        :style="{ width: '100%', height: '520px' }"
        :option="option"
        autoresize
        @datazoom="handleDataZoom"
      />
      <div
        v-if="isBusy"
        class="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/65 font-semibold text-[#1d4ed8]"
      >
        ロード中...
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { BarChart } from 'echarts/charts'
import {
  DataZoomComponent,
  GridComponent,
  TitleComponent,
  TooltipComponent,
} from 'echarts/components'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { onBeforeUnmount, onMounted } from 'vue'
import VChart from 'vue-echarts'
import { useLazyHorizontalBarChart } from '../hook/useBarChart.ts'

use([
  CanvasRenderer,
  BarChart,
  GridComponent,
  TooltipComponent,
  DataZoomComponent,
  TitleComponent,
])

const {
  totalPoints,
  visibleBarCount,
  isBusy,
  hasMore,
  option,
  chartRef,
  handleDataZoom,
  resetData,
  testApi,
} = useLazyHorizontalBarChart()

onMounted(() => {
  window.__lazyChartTestApi = testApi
})

onBeforeUnmount(() => {
  if (window.__lazyChartTestApi === testApi) {
    delete window.__lazyChartTestApi
  }
})

resetData()
</script>