import type { LazyChartTestApi } from './hook/useBarChart.types'

declare global {
  interface Window {
    __lazyChartTestApi?: LazyChartTestApi
  }
}

export { }

