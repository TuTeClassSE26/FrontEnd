import type { WeekSummary } from '../utils/planIssues'

/**
 * The sandy road of the island picture as one polyline: round the right-hand loop, along the lower road, over the bridge at the bottom left, up the left bend and along the upper road to the treasure chest (percent of the map).
 * It was traced from the artwork, so the route drawn on top of it stays on the road.
 */
const ROAD =
  '65.5,53.3 66.6,51.7 67.5,49.7 68.7,48.2 69.9,47.2 71.3,46.6 72.7,46.2 74.0,46.0 75.4,45.8 76.8,46.0 78.1,46.4 79.5,47.0 80.8,47.9 81.9,49.2 83.0,50.9 83.7,53.1 83.9,55.6 83.8,58.0 83.1,60.2 81.9,61.8 80.7,62.9 79.3,63.7 77.9,64.3 76.6,65.0 75.2,65.9 74.0,67.3 73.1,69.3 72.7,71.7 72.5,74.1 72.1,76.6 71.5,78.8 70.5,80.8 69.3,82.3 68.1,83.5 66.7,84.2 65.3,84.7 64.0,85.1 62.6,85.3 61.2,85.4 59.9,85.3 58.5,85.1 57.1,84.6 55.8,83.7 54.4,82.9 53.0,82.3 51.7,82.0 50.3,81.8 48.9,81.8 47.6,82.0 46.2,82.2 44.8,82.8 43.5,83.6 42.2,84.7 40.9,85.8 39.6,86.7 38.2,87.3 36.8,87.4 35.4,87.2 34.1,86.5 32.7,86.0 31.7,84.6 31.1,82.4 30.5,79.9 29.8,77.6 29.2,75.5 27.8,74.7 26.4,74.6 24.9,74.6 23.4,74.6 22.0,74.4 20.6,74.0 19.2,73.9 17.9,73.1 16.6,72.1 15.5,70.6 14.9,68.4 15.1,66.0 15.7,63.8 16.9,62.5 18.2,61.4 19.5,60.5 20.9,59.8 22.3,59.1 23.6,58.1 24.9,57.0 26.1,55.6 27.0,53.8 27.6,51.6 27.4,49.1 26.7,47.0 25.6,45.5 25.9,43.7 27.3,42.8 28.8,42.1 30.3,41.5 31.8,41.1 33.3,40.7 34.7,40.8 36.0,40.3 37.4,39.6 38.8,38.7 40.1,37.7 41.5,36.8 42.8,35.8 43.9,34.4 44.8,32.5 45.6,30.4 46.6,28.5 47.9,27.2 49.2,26.5 50.6,26.0 52.0,25.7 53.3,25.5 54.7,25.6 56.1,25.9 57.4,26.3 58.8,26.9 60.2,27.7 61.4,28.7 62.8,29.5 64.2,29.9 65.5,30.0 66.9,30.0 68.3,29.9 69.6,29.5 71.0,29.0 72.4,28.4 73.6,27.5 74.8,26.2 75.8,24.5 76.6,22.4 77.1,20.0 77.6,17.4'

const POINTS: [number, number][] = ROAD.split(' ').map(pair => {
  const [x, y] = pair.split(',').map(Number)
  return [x, y]
})

/** Where each week's pin sits along the road, by the number of weeks shown (same layouts as the pins on the map). */
export const STOPS: Record<number, number[]> = {
  1: [45],
  2: [7, 91],
  3: [13, 80, 114],
  4: [13, 48, 91, 116],
}

/**
 * Where each week's pin sits on the island (percent of the map picture, centre of the round badge). The route is the
 * same for every plan, but the pins are spread along it by the number of weeks: a 2-week plan does not use the spots of
 * a 4-week one. Weeks after the 4th go to the chip row.
 */
export const NODE_LAYOUTS: Record<number, { left: number; top: number }[]> = {
  1: [{ left: 52.9, top: 68.8 }],
  2: [
    { left: 73.8, top: 53.6 },
    { left: 21.9, top: 30.4 },
  ],
  3: [
    { left: 81.9, top: 48.1 },
    { left: 20.2, top: 60.7 },
    { left: 56.5, top: 13.3 },
  ],
  4: [
    { left: 83.1, top: 46.3 },
    { left: 46.6, top: 68.1 },
    { left: 21.9, top: 30.2 },
    { left: 60.3, top: 14.7 },
  ],
}
export const MAX_NODES = 4
export const nodesFor = (weekCount: number) => NODE_LAYOUTS[Math.min(MAX_NODES, Math.max(1, weekCount))]

/** Smooth curve (Catmull-Rom turned into Béziers) through a stretch of the road. */
function curve(points: [number, number][]) {
  if (points.length < 2) return ''
  const at = (index: number) => points[Math.min(points.length - 1, Math.max(0, index))]
  let d = `M${points[0][0]} ${points[0][1]}`
  for (let index = 0; index < points.length - 1; index += 1) {
    const [p0, p1, p2, p3] = [at(index - 1), at(index), at(index + 1), at(index + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0]} ${p2[1]}`
  }
  return d
}

/** Evenly spaced pins along the road, as indexes of the road polyline (each one centred in its share of the road). */
export function evenStops(count: number): number[] {
  const lengths = [0]
  for (let index = 1; index < POINTS.length; index += 1) {
    lengths.push(lengths[index - 1] + Math.hypot(POINTS[index][0] - POINTS[index - 1][0], POINTS[index][1] - POINTS[index - 1][1]))
  }
  const total = lengths[lengths.length - 1]
  return Array.from({ length: count }, (_, k) => {
    const target = (total * (k + 0.5)) / count
    let best = 0
    lengths.forEach((length, index) => {
      if (Math.abs(length - target) < Math.abs(lengths[best] - target)) best = index
    })
    return best
  })
}

/** Where the pins of `evenStops` sit on the map (percent of the picture). */
export const roadNodes = (stops: number[]): { left: number; top: number }[] =>
  stops.map(index => ({ left: POINTS[index][0], top: POINTS[index][1] }))

/**
 * The route over the road of the map: one stretch from each pin to the next one, the last one on to the treasure chest.
 * `done[i]` turns the stretch that starts at pin i green. `stops` are the road indexes of the pins.
 */
export function IslandRoute({ nodes, stops, done }: { nodes: { left: number; top: number }[]; stops: number[]; done: boolean[] }) {
  if (nodes.length === 0) return null
  const shown = nodes.length
  const all = [...stops, POINTS.length - 1]
  const stretches = all.slice(0, -1).map((from, index) => {
    const to = all[index + 1]
    // Each stretch starts on its own pin and ends on the next pin (the last one ends at the chest).
    const start: [number, number] = [nodes[index].left, nodes[index].top]
    const end: [number, number][] = index < shown - 1 ? [[nodes[index + 1].left, nodes[index + 1].top]] : []
    return { key: index, d: curve([start, ...POINTS.slice(from, to + 1), ...end]), done: !!done[index] }
  })
  return (
    <svg className="lpm-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {stretches.map(stretch => (
        <path key={`shade-${stretch.key}`} className="lpm-route-shade" d={stretch.d} />
      ))}
      {stretches.map(stretch => (
        <path key={stretch.key} className={`lpm-route-line ${stretch.done ? 'is-done' : ''}`} d={stretch.d} />
      ))}
    </svg>
  )
}

/**
 * The route from the first week to the last one and on to the treasure, drawn over the road of the map.
 * A stretch turns green once the week it starts from is fine; the last one (to the chest) once every week is.
 */
export function MapRoute({ weeks, nodes }: { weeks: WeekSummary[]; nodes: { left: number; top: number }[] }) {
  if (nodes.length === 0) return null
  const shown = Math.min(4, nodes.length)
  const everyWeekFine = weeks.slice(0, shown).every(item => item.status === 'ok')
  const done = Array.from({ length: shown }, (_, index) => (index < shown - 1 ? weeks[index]?.status === 'ok' : everyWeekFine))
  return <IslandRoute nodes={nodes.slice(0, shown)} stops={STOPS[shown]} done={done} />
}
