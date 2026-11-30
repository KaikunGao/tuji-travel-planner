import type { Leg, TransportPref } from '../types'

export interface LatLng {
  lat: number
  lng: number
}

const R = 6371 // km

/** 两点间球面距离（公里） */
export function haversine(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const la1 = toRad(a.lat)
  const la2 = toRad(b.lat)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** 一个地区的票价水平（人民币），对应 estimateLeg 里三种要花钱的走法。各地的取值见 fares.ts */
export interface Fare {
  /** 地铁 / 公交：min(cap, base + step × ⌊公里 / 6⌋) */
  metro: { base: number; step: number; cap: number }
  /** 市内打车：flag + max(0, 公里 − freeKm) × perKm */
  taxi: { flag: number; freeKm: number; perKm: number }
  /**
   * 远途（超出地铁范围）：base + 公里 × perKm。
   * rail 为 true 表示当地出远门一般坐火车 / 长途车（打车贵得离谱），这一段按公共交通算；否则按打车算
   */
  far: { base: number; perKm: number; rail?: boolean }
}

/** 内地的票价水平 */
export const DOMESTIC_FARE: Fare = {
  metro: { base: 3, step: 1, cap: 9 },
  taxi: { flag: 13, freeKm: 3, perKm: 2.5 },
  far: { base: 15, perKm: 2.3 },
}

/**
 * 城市内出行估算：步行 / 地铁公交 / 打车，受出行方式偏好影响。
 * 直线距离会乘一个 1.3 的绕行系数再估时间。花费按 fare 给的当地票价水平算，缺省是内地。
 */
export function estimateLeg(a: LatLng, b: LatLng, pref: TransportPref = 'balanced', fare: Fare = DOMESTIC_FARE): Leg {
  const straight = haversine(a, b)
  const d = straight * 1.3
  const t = THRESHOLDS[pref]
  const walk = (): Leg => ({ distanceKm: round1(d), minutes: Math.max(3, Math.round((d / 4.5) * 60) + 2), mode: 'walk', cost: 0 })
  const taxi = (): Leg => ({
    distanceKm: round1(d),
    minutes: d <= 5 ? Math.round(8 + d * 3) : Math.round(12 + d * 2),
    mode: 'taxi',
    cost: Math.round(fare.taxi.flag + Math.max(0, d - fare.taxi.freeKm) * fare.taxi.perKm),
  })
  const metro = (): Leg => ({ distanceKm: round1(d), minutes: Math.round(12 + d * 2.8), mode: 'metro', cost: Math.min(fare.metro.cap, fare.metro.base + fare.metro.step * Math.floor(d / 6)) })
  // 远途：当地靠火车的（fare.far.rail）按公共交通算；用户选了「打车优先」就还是打车，按当地打车的里程价算。时间两种都按同一个公式
  const farByRail = Boolean(fare.far.rail) && pref !== 'taxi'
  const far = (): Leg => ({
    distanceKm: round1(d),
    minutes: Math.round(15 + d * 1.5),
    mode: farByRail ? 'metro' : 'taxi',
    cost: Math.round(fare.far.rail && !farByRail ? fare.taxi.flag + d * fare.taxi.perKm : fare.far.base + d * fare.far.perKm),
  })
  if (straight <= t.walk) return walk()
  if (straight <= t.shortTaxi) return taxi()
  if (straight <= t.metro) return metro()
  return far()
}

/** 各偏好下的分段阈值（直线公里）：≤walk 步行，≤shortTaxi 短途打车，≤metro 地铁，否则远途打车 */
const THRESHOLDS: Record<TransportPref, { walk: number; shortTaxi: number; metro: number }> = {
  balanced: { walk: 1.4, shortTaxi: 3.5, metro: 16 },
  walk: { walk: 2.6, shortTaxi: 3.5, metro: 16 },
  transit: { walk: 1.0, shortTaxi: 1.0, metro: 28 },
  taxi: { walk: 0.6, shortTaxi: 30, metro: 30 },
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function centroid(points: LatLng[]): LatLng {
  if (points.length === 0) return { lat: 0, lng: 0 }
  const s = points.reduce((acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }), { lat: 0, lng: 0 })
  return { lat: s.lat / points.length, lng: s.lng / points.length }
}

/* ------------------------------------------------------------------ */
/* WGS-84 → GCJ-02（高德 / 腾讯地图瓦片使用的火星坐标）                 */
/* ------------------------------------------------------------------ */

const A = 6378245.0
const EE = 0.00669342162296594323

function outOfChina(lat: number, lng: number): boolean {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271
}

function transformLat(x: number, y: number): number {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin((y / 3.0) * Math.PI)) * 2.0) / 3.0
  ret += ((160.0 * Math.sin((y / 12.0) * Math.PI) + 320 * Math.sin((y * Math.PI) / 30.0)) * 2.0) / 3.0
  return ret
}

function transformLng(x: number, y: number): number {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x))
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0
  ret += ((20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin((x / 3.0) * Math.PI)) * 2.0) / 3.0
  ret += ((150.0 * Math.sin((x / 12.0) * Math.PI) + 300.0 * Math.sin((x / 30.0) * Math.PI)) * 2.0) / 3.0
  return ret
}

export function wgs84ToGcj02(p: LatLng): LatLng {
  if (outOfChina(p.lat, p.lng)) return p
  let dLat = transformLat(p.lng - 105.0, p.lat - 35.0)
  let dLng = transformLng(p.lng - 105.0, p.lat - 35.0)
  const radLat = (p.lat / 180.0) * Math.PI
  let magic = Math.sin(radLat)
  magic = 1 - EE * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  dLat = (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * Math.PI)
  dLng = (dLng * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * Math.PI)
  return { lat: p.lat + dLat, lng: p.lng + dLng }
}

/** GCJ-02 → WGS-84（迭代逼近，误差 < 1 米） */
export function gcj02ToWgs84(p: LatLng): LatLng {
  if (outOfChina(p.lat, p.lng)) return p
  let guess = { ...p }
  for (let i = 0; i < 4; i++) {
    const g = wgs84ToGcj02(guess)
    guess = { lat: guess.lat - (g.lat - p.lat), lng: guess.lng - (g.lng - p.lng) }
  }
  return guess
}

/* ------------------------------------------------------------------ */
/* 这个点在不在国内（决定能不能用高德底图）                            */
/* ------------------------------------------------------------------ */

/**
 * 中国的粗略轮廓 [经度, 纬度]，顺时针，从漠河起。只用来决定底图，不是边界线：
 * 陆上边界一律往里收了 0.2°-0.5°，所以贴着边境的国内城市（丹东、瑞丽、满洲里…）会被判成「不在国内」，
 * 后果只是底图从高德换成 OpenStreetMap，照样能用；反过来把国外城市判成国内，高德底图会是一片空白，所以宁可往里收。
 * 海上一侧放得宽，但避开了朝鲜半岛、日本、越南和菲律宾；含海南和台湾。
 */
const CHINA_OUTLINE: [number, number][] = [
  // 东北：黑龙江、乌苏里江、图们江、鸭绿江
  [123.0, 53.2], [125.0, 52.8], [126.3, 51.6], [127.2, 50.2], [129.0, 49.1], [130.2, 48.5], [130.8, 47.4], [132.5, 47.4],
  [134.0, 48.0], [133.6, 47.6], [133.4, 46.2], [132.5, 45.4], [131.3, 45.2], [130.9, 44.4], [130.7, 43.5], [130.2, 42.9],
  [129.3, 42.55], [128.3, 42.2], [127.0, 42.0], [126.0, 41.3], [124.9, 40.6], [124.1, 40.1], [123.9, 39.75],
  // 黄海、东海、台湾、南海、海南、北部湾
  [123.5, 39.4], [122.0, 38.6], [121.0, 38.5], [122.9, 37.5], [123.0, 36.0], [123.2, 31.0], [123.0, 29.5], [122.3, 25.5],
  [122.0, 24.4], [121.7, 22.0], [120.7, 21.6], [117.0, 21.5], [114.3, 21.9], [112.0, 21.0], [111.0, 19.5], [110.7, 18.2],
  [109.5, 17.9], [108.4, 18.3], [108.4, 19.6], [108.6, 21.0], [108.2, 21.7],
  // 越南、老挝、缅甸
  [107.3, 22.0], [106.9, 22.6], [106.3, 23.1], [105.4, 23.5], [104.6, 23.2], [104.0, 22.8], [103.0, 22.8], [102.2, 22.6],
  [101.6, 21.9], [100.9, 21.75], [100.3, 22.0], [99.7, 22.6], [99.3, 23.3], [99.1, 24.0], [98.3, 24.4], [98.0, 25.0],
  [98.3, 25.8], [98.9, 26.5], [98.6, 27.6], [97.8, 28.2],
  // 喜马拉雅、喀喇昆仑、帕米尔
  [97.0, 28.9], [95.5, 29.4], [94.0, 29.2], [92.8, 28.6], [91.8, 28.1], [90.5, 28.4], [89.3, 28.3], [88.5, 28.2],
  [87.0, 28.3], [85.8, 28.5], [84.5, 29.1], [83.0, 29.9], [81.5, 30.5], [80.3, 31.2], [79.3, 32.0], [79.3, 34.0],
  [78.5, 35.3], [77.0, 36.2], [75.8, 36.9], [75.0, 37.2], [74.9, 38.4], [74.3, 39.3],
  // 天山、阿尔泰
  [74.4, 40.2], [75.5, 40.3], [77.0, 40.8], [78.5, 41.2], [80.0, 41.9], [80.5, 42.6], [80.7, 44.1], [81.0, 44.8],
  [82.8, 45.0], [83.2, 46.3], [83.4, 47.0], [85.7, 46.8], [86.0, 48.2], [87.0, 48.7], [87.9, 48.9],
  // 蒙古、额尔古纳河
  [88.8, 48.0], [90.3, 47.5], [90.8, 46.0], [90.6, 45.3], [93.5, 44.7], [95.3, 44.0], [96.2, 42.6], [100.0, 42.3],
  [102.0, 42.2], [105.0, 41.4], [107.0, 42.0], [109.5, 42.2], [111.0, 43.0], [111.8, 43.5], [113.5, 44.5], [115.5, 45.1],
  [116.5, 46.0], [119.0, 46.3], [120.2, 46.6], [120.2, 47.4], [119.3, 48.0], [118.0, 48.2], [116.8, 48.4], [116.6, 49.3],
  [117.2, 49.5], [118.5, 49.6], [119.8, 50.6], [120.6, 51.8], [121.3, 52.9],
]

/** 这个点是否在国内（粗略，见 CHINA_OUTLINE 的说明）。射线法判断点在多边形内 */
export function inChina(p: LatLng): boolean {
  let inside = false
  for (let i = 0, j = CHINA_OUTLINE.length - 1; i < CHINA_OUTLINE.length; j = i++) {
    const [xi, yi] = CHINA_OUTLINE[i]
    const [xj, yj] = CHINA_OUTLINE[j]
    if (yi > p.lat !== yj > p.lat && p.lng < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
