import type { ECharts } from 'echarts'

export type ChartAction = {
  type: 'dataZoom'
  startValue: number
  endValue: number
}

export type ChartWithDispatch = {
  dispatchAction: (action: ChartAction) => void
}

export type ChartComponentLike = {
  getEchartsInstance?: () => ECharts
  chart?: ECharts
}

export type ZoomEventPayload = {
  startValue?: number
  endValue?: number
  start?: number
  end?: number
  batch?: ZoomEventPayload[]
}

export type ZoomRange = {
  startIndex: number | null
  endIndex: number
}

export type DataChunk = {
  categories: string[]
  values: number[]
  nextCursor: number
}

export type LazyChartTestApi = {
  getLoadedCount: () => number
  getVisibleBarCount: () => number
  getCurrentZoomWindowSize: () => number | null
  triggerNearEndZoom: () => boolean
  triggerNearEndZoomWithWindow: (windowSize?: number) => boolean
}
