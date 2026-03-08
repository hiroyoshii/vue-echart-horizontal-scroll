import type { EChartsOption } from 'echarts'
import { computed, nextTick, ref } from 'vue'
import type {
  ChartComponentLike,
  ChartWithDispatch,
  DataChunk,
  LazyChartTestApi,
  ZoomEventPayload,
  ZoomRange,
} from './useBarChart.types'


const totalPoints = 200
const chunkSize = 12
const initialLoad = 24
const preloadThreshold = 4
const defaultVisibleWindowSize = 12
const defaultZoomStartPercent = 0
const defaultZoomEndPercent = 50

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms)
  })

const generateChunk = (start: number, count: number): DataChunk => {
  const endExclusive = Math.min(start + count, totalPoints)
  const batchCategories: string[] = []
  const batchValues: number[] = []

  for (let index = start; index < endExclusive; index += 1) {
    batchCategories.push(`Item-${String(index + 1).padStart(4, '0')}`)
    const pseudoMetric = Math.round(
      30 + Math.sin(index / 17) * 20 + Math.cos(index / 13) * 18 + ((index * 37) % 25),
    )
    batchValues.push(Math.max(3, pseudoMetric))
  }

  return {
    categories: batchCategories,
    values: batchValues,
    nextCursor: endExclusive,
  }
}

const hasChartDispatch = (chart: unknown): chart is ChartWithDispatch => {
  return Boolean(
    chart && typeof chart === 'object' && 'dispatchAction' in chart && typeof (chart as ChartWithDispatch).dispatchAction === 'function',
  )
}

export const useLazyHorizontalBarChart = () => {
  const categories = ref<string[]>([])
  const values = ref<number[]>([])
  const isLoading = ref(false)
  const isZoomDelaying = ref(false)
  const nextCursor = ref(0)
  const chartRef = ref<ChartComponentLike | null>(null)
  const zoomDelayToken = ref(0)
  const currentZoomWindowSize = ref<number | null>(null)

  const hasMore = computed<boolean>(() => nextCursor.value < totalPoints)
  const isBusy = computed<boolean>(() => isLoading.value || isZoomDelaying.value)
  const visibleBarCount = computed<number>(() => {
    if (categories.value.length === 0) {
      return 0
    }

    if (currentZoomWindowSize.value == null) {
      return categories.value.length
    }

    return Math.min(categories.value.length, currentZoomWindowSize.value)
  })

  const calcWindowSizeByPercent = (startPercent: number, endPercent: number, count: number): number => {
    if (count <= 0) {
      return 0
    }

    const maxIndex = count - 1
    const safeStart = Math.max(0, Math.min(100, startPercent)) / 100
    const safeEnd = Math.max(0, Math.min(100, endPercent)) / 100
    const startIndex = Math.floor(maxIndex * safeStart)
    const endIndex = Math.floor(maxIndex * safeEnd)

    return Math.max(1, endIndex - startIndex + 1)
  }

  const fetchNextChunk = async (size = chunkSize): Promise<void> => {
    if (isLoading.value || !hasMore.value) {
      return
    }

    isLoading.value = true

    const start = nextCursor.value
    await sleep(200)
    const chunk = generateChunk(start, size)

    categories.value.push(...chunk.categories)
    values.value.push(...chunk.values)
    nextCursor.value = chunk.nextCursor

    isLoading.value = false
  }

  const resetData = async (): Promise<void> => {
    zoomDelayToken.value += 1
    isZoomDelaying.value = false
    currentZoomWindowSize.value = null
    categories.value = []
    values.value = []
    nextCursor.value = 0

    await fetchNextChunk(initialLoad)
    currentZoomWindowSize.value = calcWindowSizeByPercent(
      defaultZoomStartPercent,
      defaultZoomEndPercent,
      categories.value.length,
    )
  }

  const option = computed<EChartsOption>(() => ({
    title: {
      text: '横スクロール + 遅延読み込みバー',
      left: 'center',
      textStyle: {
        fontSize: 14,
      },
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
      },
    },
    grid: {
      left: 60,
      right: 40,
      top: 56,
      bottom: 90,
    },
    xAxis: {
      type: 'category',
      data: categories.value,
      axisLabel: {
        interval: 0,
        rotate: 45,
        fontSize: 10,
      },
    },
    yAxis: {
      type: 'value',
      name: 'Value',
    },
    dataZoom: [
      {
        type: 'inside',
        xAxisIndex: 0,
        start: defaultZoomStartPercent,
        end: defaultZoomEndPercent,
        zoomLock: false,
      },
    ],
    series: [
      {
        type: 'bar',
        data: values.value,
        barMaxWidth: 24,
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
        },
        emphasis: {
          focus: 'series',
        },
        animationDurationUpdate: 200,
      },
    ],
  }))

  const extractZoomRange = (eventParams: unknown): ZoomRange | null => {
    const rawPayload = eventParams as ZoomEventPayload
    const payload = Array.isArray(rawPayload.batch) && rawPayload.batch.length > 0
      ? (rawPayload.batch[0] as ZoomEventPayload)
      : rawPayload

    if (typeof payload.endValue === 'number') {
      const startIndex = typeof payload.startValue === 'number' ? payload.startValue : null
      return {
        startIndex,
        endIndex: payload.endValue,
      }
    }

    if (typeof payload.end === 'number' && categories.value.length > 0) {
      const maxIndex = categories.value.length - 1
      const endRatio = Math.max(0, Math.min(100, payload.end)) / 100
      const endIndex = Math.floor(maxIndex * endRatio)
      const startIndex = typeof payload.start === 'number'
        ? Math.floor(maxIndex * (Math.max(0, Math.min(100, payload.start)) / 100))
        : null

      return {
        startIndex,
        endIndex,
      }
    }

    return null
  }

  const getChartInstance = (): ChartWithDispatch | null => {
    const chartComponent = chartRef.value

    if (!chartComponent) {
      return null
    }

    if (typeof chartComponent.getEchartsInstance === 'function') {
      const chart = chartComponent.getEchartsInstance() as unknown
      return hasChartDispatch(chart) ? chart : null
    }

    if (chartComponent.chart) {
      const chart = chartComponent.chart as unknown
      return hasChartDispatch(chart) ? chart : null
    }

    return null
  }

  const followLatestBars = async (windowSize = defaultVisibleWindowSize): Promise<void> => {
    const chart = getChartInstance()

    if (!chart || categories.value.length === 0) {
      return
    }

    const safeWindowSize = Math.max(1, Math.floor(windowSize))
    const endValue = categories.value.length - 1
    const startValue = Math.max(0, endValue - safeWindowSize + 1)
    currentZoomWindowSize.value = safeWindowSize

    await nextTick()
    chart.dispatchAction({
      type: 'dataZoom',
      startValue,
      endValue,
    })
  }

  const handleDataZoom = async (eventParams: unknown): Promise<void> => {
    const range = extractZoomRange(eventParams)
    if (!range) {
      return
    }

    const endIndex = range.endIndex

    const resolvedStartIndex = range.startIndex == null
      ? Math.max(0, endIndex - defaultVisibleWindowSize + 1)
      : range.startIndex
    const requestedWindowSize = Math.max(1, endIndex - resolvedStartIndex + 1)
    currentZoomWindowSize.value = requestedWindowSize

    if (isLoading.value || isZoomDelaying.value || !hasMore.value) {
      return
    }

    const remaining = categories.value.length - 1 - endIndex
    if (remaining <= preloadThreshold) {
      const token = zoomDelayToken.value
      isZoomDelaying.value = true

      await sleep(1000)

      if (token !== zoomDelayToken.value) {
        isZoomDelaying.value = false
        return
      }

      await fetchNextChunk(chunkSize)
      await followLatestBars(requestedWindowSize)
      isZoomDelaying.value = false
    }
  }

  const testApi: LazyChartTestApi = {
    getLoadedCount: () => categories.value.length,
    getVisibleBarCount: () => visibleBarCount.value,
    getCurrentZoomWindowSize: () => currentZoomWindowSize.value,
    triggerNearEndZoom: () => {
      const chart = getChartInstance()
      if (!chart || categories.value.length === 0) {
        return false
      }

      const endValue = categories.value.length - 1
      const startValue = Math.max(0, endValue - defaultVisibleWindowSize + 1)

      chart.dispatchAction({
        type: 'dataZoom',
        startValue,
        endValue,
      })

      return true
    },
    triggerNearEndZoomWithWindow: (windowSize = defaultVisibleWindowSize) => {
      const chart = getChartInstance()
      if (!chart || categories.value.length === 0) {
        return false
      }

      const safeWindowSize = Math.max(1, Math.floor(windowSize))
      const endValue = categories.value.length - 1
      const startValue = Math.max(0, endValue - safeWindowSize + 1)

      chart.dispatchAction({
        type: 'dataZoom',
        startValue,
        endValue,
      })

      return true
    },
  }

  return {
    totalPoints,
    categories,
    visibleBarCount,
    isBusy,
    hasMore,
    option,
    chartRef,
    handleDataZoom,
    resetData,
    testApi,
  }
}
