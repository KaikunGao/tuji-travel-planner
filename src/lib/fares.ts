/**
 * 各地的票价水平：国外城市（以及港澳台）的地铁、打车比内地贵得多，按内地票价估会把交通花费算低。
 *
 * 这里按城市中心的经纬度落在哪个地区，给一套当地的大致票价（人民币）。只是量级：
 * 票价结构取自各地 2025-2026 年公开的起步价和里程价，汇率取 2026-11 的中间价附近
 * （100 日元 ≈ 4.2 元、1 美元 ≈ 6.7 元、1 欧元 ≈ 7.3 元、1 港元 ≈ 0.86 元、1000 韩元 ≈ 5 元），没有逐个城市核对。
 * 没列出来的地区（东南亚、南亚、中东其他国家、拉美、非洲等）和内地差得不多，沿用内地这一套。
 */
import type { City } from '../types'
import { DOMESTIC_FARE, inChina, type Fare, type LatLng } from './geo'

export type FareRegion =
  | 'domestic'
  | 'hongkong'
  | 'macau'
  | 'taiwan'
  | 'japan'
  | 'korea'
  | 'singapore'
  | 'gulf'
  | 'oceania'
  | 'northAmerica'
  | 'europe'
  | 'europeEast'
  | 'europeHigh'

export const FARE_REGION_NAME: Record<FareRegion, string> = {
  domestic: '内地',
  hongkong: '香港',
  macau: '澳门',
  taiwan: '台湾',
  japan: '日本',
  korea: '韩国',
  singapore: '新加坡',
  gulf: '海湾国家',
  oceania: '澳大利亚 / 新西兰',
  northAmerica: '美国 / 加拿大',
  europe: '西欧 / 南欧',
  europeEast: '中东欧',
  europeHigh: '英国 / 瑞士 / 北欧',
}

/** 每个地区一套票价。后面注释里的例子是 4 公里打车、一次地铁的大致价格（人民币） */
export const FARES: Record<FareRegion, Fare> = {
  domestic: DOMESTIC_FARE,
  // 港铁 5-25 港元；的士首 2 公里 29 港元、之后每公里约 10.5 港元 → 打车约 43、地铁 6-20
  hongkong: { metro: { base: 6, step: 3, cap: 20 }, taxi: { flag: 25, freeKm: 2, perKm: 9 }, far: { base: 8, perKm: 0.5, rail: true } },
  // 巴士一口价 6 澳门元；的士首 1.6 公里 21 澳门元、之后每公里约 9 澳门元 → 打车约 35、巴士 5
  macau: { metro: { base: 5, step: 0, cap: 5 }, taxi: { flag: 17, freeKm: 1.6, perKm: 7.5 }, far: { base: 17, perKm: 7.5 } },
  // 捷运 20-65 新台币；计程车首 1.25 公里 85 新台币、之后每公里 25 新台币 → 打车约 33、捷运 5-14
  taiwan: { metro: { base: 5, step: 2, cap: 14 }, taxi: { flag: 18, freeKm: 1.25, perKm: 5.4 }, far: { base: 6, perKm: 0.45, rail: true } },
  // 地铁 180-330 日元；出租车首 1 公里 500 日元、之后每 232 米 100 日元（2026-04 调价）→ 打车约 75、地铁 8-16
  japan: { metro: { base: 8, step: 2, cap: 16 }, taxi: { flag: 21, freeKm: 1, perKm: 18 }, far: { base: 6, perKm: 0.6, rail: true } },
  // 地铁起步 1550 韩元；出租车首 1.6 公里 4800 韩元、之后每公里约 760 韩元 → 打车约 33、地铁 8-13
  korea: { metro: { base: 8, step: 1, cap: 13 }, taxi: { flag: 24, freeKm: 1.6, perKm: 3.8 }, far: { base: 6, perKm: 0.35, rail: true } },
  // 地铁 1.2-2.5 新元；打车含附加费 4 公里约 9 新元 → 打车约 48、地铁 6-13
  singapore: { metro: { base: 6, step: 2, cap: 13 }, taxi: { flag: 30, freeKm: 1, perKm: 6 }, far: { base: 8, perKm: 0.15, rail: true } },
  // 迪拜地铁 3-7.5 迪拉姆；打车 4 公里约 17 迪拉姆，远途也靠打车 → 打车约 32、地铁 6-14
  gulf: { metro: { base: 6, step: 3, cap: 14 }, taxi: { flag: 18, freeKm: 1, perKm: 4.5 }, far: { base: 20, perKm: 3.6 } },
  // 悉尼火车 4.2 澳元起；打车 4 公里约 16 澳元 → 打车约 72、公交 18-30
  oceania: { metro: { base: 18, step: 3, cap: 30 }, taxi: { flag: 26, freeKm: 0.5, perKm: 13 }, far: { base: 18, perKm: 0.35, rail: true } },
  // 纽约地铁约 3 美元；打车含附加费和小费 4 公里约 17 美元 → 打车约 112、地铁 19-25
  northAmerica: { metro: { base: 19, step: 1, cap: 25 }, taxi: { flag: 45, freeKm: 0.5, perKm: 19 }, far: { base: 20, perKm: 1.6, rail: true } },
  // 地铁单程 2-3.5 欧元；打车 4 公里约 11 欧元 → 打车约 81、地铁 18-24
  europe: { metro: { base: 18, step: 1, cap: 24 }, taxi: { flag: 32, freeKm: 0.5, perKm: 14 }, far: { base: 12, perKm: 0.8, rail: true } },
  // 布拉格、布达佩斯、华沙、雅典：地铁单程 1-1.6 欧元；打车 4 公里约 6 欧元 → 打车约 47、地铁 9-13
  europeEast: { metro: { base: 9, step: 1, cap: 13 }, taxi: { flag: 15, freeKm: 0.5, perKm: 9 }, far: { base: 8, perKm: 0.45, rail: true } },
  // 伦敦地铁一区约 3 英镑；打车 4 公里约 15 英镑（苏黎世更贵）→ 打车约 135、地铁 28-45
  europeHigh: { metro: { base: 28, step: 4, cap: 45 }, taxi: { flag: 40, freeKm: 0.5, perKm: 27 }, far: { base: 20, perKm: 1.8, rail: true } },
}

/** 一条规则：经纬度落在这个框里就算这个地区。[地区, 西, 南, 东, 北] */
type Rule = [FareRegion, number, number, number, number]

/** 港澳台：在「国内」的轮廓里，但票价自成一套，先于内地判断 */
const RULES_BEFORE_DOMESTIC: Rule[] = [
  ['hongkong', 113.82, 22.14, 114.45, 22.47],
  ['macau', 113.52, 22.1, 113.61, 22.22],
  ['taiwan', 119.9, 21.8, 122.1, 25.4],
]

/**
 * 国外：按顺序匹配，先中先得。都是粗略的矩形，边境附近会有误差；
 * 相邻地区票价通常接近，所以误差一般只在「偏高或偏低几成」的范围。
 */
const RULES_ABROAD: Rule[] = [
  // 韩国（含济州）；釜山以东那一格把纬度抬高，避开日本对马岛
  ['korea', 124.5, 33.9, 129.0, 38.7],
  ['korea', 129.0, 34.9, 129.65, 38.7],
  ['korea', 126.0, 33.1, 127.0, 33.6],
  // 日本：九州 / 冲绳 / 西日本、本州中东部、北海道（三格都避开了俄罗斯滨海边疆区和朝鲜）
  ['japan', 122.9, 24.0, 137.0, 36.0],
  ['japan', 135.0, 33.0, 142.2, 41.6],
  ['japan', 139.3, 41.3, 145.9, 45.6],
  ['singapore', 103.59, 1.15, 104.1, 1.48],
  // 阿联酋、卡塔尔、巴林
  ['gulf', 50.4, 22.5, 56.5, 26.4],
  ['oceania', 112.5, -44.0, 154.0, -10.6],
  ['oceania', 166.0, -47.5, 179.0, -34.0],
  // 美国本土（沿墨西哥边境把南界抬高）、加拿大、阿拉斯加、夏威夷
  ['northAmerica', -125.0, 32.65, -114.5, 49.5],
  ['northAmerica', -114.5, 32.0, -97.0, 49.5],
  ['northAmerica', -100.5, 28.9, -93.5, 32.0],
  ['northAmerica', -97.0, 24.4, -66.5, 49.5],
  ['northAmerica', -141.0, 49.5, -52.5, 70.0],
  ['northAmerica', -66.5, 43.3, -52.5, 49.5],
  ['northAmerica', -170.0, 54.0, -129.9, 71.5],
  ['northAmerica', -160.6, 18.8, -154.6, 22.4],
  // 欧洲：爱尔兰岛（在英国那一格里，先按西欧挑出来）
  ['europe', -10.7, 51.3, -5.4, 55.5],
  // 英国、瑞士、北欧、冰岛
  ['europeHigh', -8.2, 50.0, 0.9, 60.9],
  ['europeHigh', 0.9, 51.05, 1.8, 53.0],
  ['europeHigh', 6.05, 46.0, 10.4, 47.8],
  ['europeHigh', 4.5, 54.56, 19.6, 71.2],
  ['europeHigh', 19.6, 59.75, 30.0, 70.2],
  ['europeHigh', -24.6, 63.2, -13.4, 66.6],
  // 东经 14° 以东但属于西欧 / 南欧价位的：奥地利、意大利南部和马耳他
  ['europe', 9.5, 46.4, 17.0, 48.75],
  ['europe', 14.0, 35.7, 18.6, 42.0],
  ['europe', 14.0, 42.0, 15.2, 42.6],
  // 中东欧、巴尔干、希腊、土耳其西部、波罗的海三国
  ['europeEast', 14.0, 34.8, 30.0, 54.56],
  ['europeEast', 19.6, 54.56, 30.0, 59.75],
  // 其余的西欧 / 南欧：伊比利亚、地中海西岸（避开北非海岸）、西西里西部、阿尔卑斯以北
  ['europe', -10.7, 35.9, -1.9, 44.0],
  ['europe', -1.9, 37.5, 14.0, 44.0],
  ['europe', 12.3, 36.6, 14.0, 37.5],
  ['europe', -10.7, 44.0, 14.0, 54.56],
]

const hit = (p: LatLng, r: Rule) => p.lng >= r[1] && p.lat >= r[2] && p.lng <= r[3] && p.lat <= r[4]

/** 这个点按哪个地区的票价算 */
export function fareRegion(p: LatLng): FareRegion {
  const special = RULES_BEFORE_DOMESTIC.find((r) => hit(p, r))
  if (special) return special[0]
  if (inChina(p)) return 'domestic'
  return RULES_ABROAD.find((r) => hit(p, r))?.[0] ?? 'domestic'
}

const cache = new WeakMap<City, FareRegion>()

/** 这座城市按哪个地区的票价算（看城市中心）；同一个城市对象只算一次 */
export function fareRegionOf(city: City): FareRegion {
  let region = cache.get(city)
  if (!region) {
    region = fareRegion(city.center)
    cache.set(city, region)
  }
  return region
}

/** 这座城市的票价水平 */
export function fareOf(city: City): Fare {
  return FARES[fareRegionOf(city)]
}
