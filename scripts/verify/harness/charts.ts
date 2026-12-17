// P0a-06: two panes and markers in lightweight-charts 5, under the app's security policy.
import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  type UTCTimestamp
} from 'lightweight-charts'

interface ChartReport {
  panes: number
  markers: number
  canvases: number
  logo: boolean
  logoStyled: boolean
  logoLink: string
  policy: string
  violations: string[]
}

declare global {
  interface Window {
    chartReport?: Promise<ChartReport>
  }
}

const violations: string[] = []
document.addEventListener('securitypolicyviolation', (event) => {
  violations.push(`${event.violatedDirective} ${event.blockedURI}`)
})

async function draw(): Promise<ChartReport> {
  const host = document.getElementById('chart') as HTMLElement
  const chart = createChart(host, { width: 640, height: 400 })
  const candles = chart.addSeries(CandlestickSeries, {}, 0)
  const volume = chart.addSeries(HistogramSeries, {}, 1)
  const start = 1_765_929_600
  const times = Array.from({ length: 30 }, (_, i) => (start + i * 60) as UTCTimestamp)
  candles.setData(times.map((time, i) => ({ time, open: 100 + i, high: 103 + i, low: 99 + i, close: 102 + i })))
  volume.setData(times.map((time, i) => ({ time, value: 10 + i })))
  const markers = createSeriesMarkers(candles, [
    { time: times[10] as UTCTimestamp, position: 'belowBar', color: '#2962ff', shape: 'arrowUp', text: 'buy' }
  ])
  await new Promise((done) => setTimeout(done, 1000))
  const logo = document.getElementById('tv-attr-logo') as HTMLAnchorElement | null
  return {
    panes: chart.panes().length,
    markers: markers.markers().length,
    canvases: host.querySelectorAll('canvas').length,
    logo: logo !== null,
    logoStyled: logo !== null && getComputedStyle(logo).position === 'absolute',
    logoLink: logo?.href ?? '',
    policy: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') ?? '',
    violations
  }
}

window.chartReport = draw()
