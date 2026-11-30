/**
 * 功能开关：方向转向「行程变更引擎」后先收起来的旧功能。
 * 只是不在界面上露出，代码和数据都还在；把对应的开关改成 true 就恢复。
 */
export const FEATURES = {
  /** AI 生成任意城市（国外城市只能靠它；生成的数据没法核验，预案在这些城市上按推断值算。2026-11-04 收起，11-29 重新打开） */
  aiCity: true,
  /** 多方案对比（切换方案会丢掉手动调整，和「改得动」相反） */
  variants: false,
  /** 预算页（每一天和整份行程的花费合计仍然显示，改动代价要用） */
  budgetTab: false,
  /** 贴士页（含打包清单） */
  tipsTab: false,
  /** 分享弹窗里的二维码（分享链接本身保留） */
  shareQr: false,
  /** 首页列出全部内置城市（九城的景点都标了室内 / 露天，预案可用）；关掉时只列 FOCUS_CITY_IDS 里的城市 */
  allCities: true,
}

/** allCities 关掉时首页只列这几座。没列出来的城市数据还在，已保存的行程和分享链接照常能打开 */
export const FOCUS_CITY_IDS = ['beijing', 'chengdu', 'xian']
