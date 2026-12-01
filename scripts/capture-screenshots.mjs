/**
 * 重新截 README 和作品集用的六张图：用无界面 Chrome（DevTools 协议）在线上的途迹里走一遍
 * 「首页 → 北京 → 把景山公园标成可放弃 → 生成 → 砍掉景山公园 → 预案页」，每一步截两种尺寸。
 *
 * 用法（macOS，需要本机装了 Chrome；Node 22 以上，用到内置的 WebSocket）：
 *   mkdir -p /tmp/tuji-shots /tmp/tuji-chrome
 *   node scripts/capture-screenshots.mjs /tmp/tuji-shots /tmp/tuji-chrome
 * 输出是 2 倍分辨率的 PNG：*-hd.png（1600×1067 的视口，作品集用）和 *-readme.png（1250×800 的视口，README 用）。
 * 再缩成 JPEG：
 *   sips -z 1067 1600 home-hd.png     -s format jpeg -s formatOptions 88 --out tuji-home-hd.jpg
 *   sips -z 1024 1600 home-readme.png -s format jpeg -s formatOptions 86 --out home.jpg
 * 出发日期写死在下面（要是将来的某一天，过去的日期不能改行程），过期了改一下。
 */
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import path from 'node:path'

const [OUT, PROFILE] = process.argv.slice(2)
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9377
const SITE = 'https://kaikungao.github.io/tuji-travel-planner/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`, '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--lang=zh-CN', 'about:blank'], { stdio: 'ignore' })
let ws
try {
  let target
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250)
    try {
      target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page')
    } catch {}
  }
  if (!target) throw new Error('Chrome 没起来')
  ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('连不上 DevTools')) })
  let seq = 0
  const pending = new Map()
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    const p = m.id && pending.get(m.id)
    if (!p) return
    pending.delete(m.id)
    m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result)
  }
  const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })) })
  const js = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  const viewport = async (width, height) => { await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: false }); await sleep(500) }
  const tiles = async () => {
    for (let i = 0; i < 40; i++) {
      const ok = await js(`(() => { const t = [...document.querySelectorAll('.leaflet-tile')]; return t.length > 0 && t.every((x) => x.complete && x.naturalWidth > 0) })()`)
      if (ok) break
      await sleep(250)
    }
    await sleep(500)
  }
  const shot = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(path.join(OUT, name + '.png'), Buffer.from(data, 'base64'))
    console.log('截图', name)
  }
  // 点一个按文字找到的元素；找不到就报错，不要悄悄跳过
  const click = async (desc, finder) => {
    const ok = await js(`(() => { const el = (${finder})(); if (!el) return false; el.scrollIntoView({ block: 'center' }); el.click(); return true })()`)
    if (!ok) throw new Error('没找到：' + desc)
    await sleep(600)
  }
  const HD = [1600, 1067]
  const README = [1250, 800]

  await send('Page.enable')
  await send('Runtime.enable')
  // 截图不需要进场动效：按「减少动态效果」渲染，所有元素直接停在最终状态
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await viewport(...HD)
  await send('Page.navigate', { url: SITE })
  await sleep(4000)
  console.log('版本', await js(`[...document.scripts].map((s) => s.src.split('/').pop()).filter(Boolean).join(',')`), '城市数', await js(`document.querySelectorAll('.tj-poster.tj-shine').length`))

  // 1) 首页
  await js(`window.scrollTo(0, 0)`)
  await shot('home-hd')
  await viewport(...README)
  await shot('home-readme')

  // 2) 北京：出发日期、把景山公园标成可放弃、生成
  await viewport(...HD)
  await click('北京城市卡', `() => [...document.querySelectorAll('button.tj-poster')].find((b) => b.textContent.includes('Beijing'))`)
  await sleep(1200)
  const dateOk = await js(`(() => { const el = document.querySelector('input[type=date]'); if (!el) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, '2026-12-08'); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return el.value })()`)
  console.log('出发日期', dateOk)
  await click('景山公园的「可放弃」', `() => { const card = [...document.querySelectorAll('[id^="spot-"]')].find((c) => c.querySelector('h3')?.textContent.trim() === '景山公园'); return card && [...card.querySelectorAll('button')].find((b) => b.textContent.includes('可放弃')) }`)
  await click('生成行程', `() => [...document.querySelectorAll('button[type=submit]')].find((b) => b.textContent.includes('生成行程'))`)
  await sleep(1500)
  console.log('行程页标题', await js(`document.querySelector('h1')?.innerText.replace(/\\s+/g, ' ')`))
  // 顶部那条预约 / 雨天提示先收起，让改动回执和地图靠上
  await click('收起提示条', `() => document.querySelector('button[aria-label="收起"]')`)

  // 3) 找到有景山公园的那一天，砍掉它，出现代价回执
  const days = await js(`[...document.querySelectorAll('button')].filter((b) => /^Day \\d/.test(b.textContent.trim()) && b.querySelector('div')).length`)
  let cutDay = -1
  for (let d = 0; d < days && cutDay < 0; d++) {
    await click('Day ' + (d + 1), `() => [...document.querySelectorAll('button')].filter((b) => /^Day \\d/.test(b.textContent.trim()) && b.querySelector('div'))[${d}]`)
    if (await js(`[...document.querySelectorAll('[id^="stop-"]')].some((el) => el.textContent.includes('景山公园'))`)) cutDay = d
  }
  if (cutDay < 0) throw new Error('行程里没有景山公园')
  console.log('景山公园在 Day', cutDay + 1)
  await click('砍掉景山公园', `() => [...document.querySelectorAll('[id^="stop-"]')].find((el) => el.querySelector('h3, h4, .font-bold')?.textContent.includes('景山公园') || el.textContent.includes('景山公园'))?.querySelector('button[title^="砍掉这个点"]')`)
  await click('确认砍掉', `() => [...document.querySelectorAll('button')].find((b) => b.textContent.includes('确认砍掉'))`)
  await sleep(800)
  console.log('回执', await js(`(document.body.innerText.match(/刚才的改动[\\s\\S]{0,60}/) || ['没有回执'])[0].replace(/\\s+/g, ' ')`))

  await js(`window.scrollTo(0, 0)`)
  await tiles()
  await shot('plan-hd')
  await viewport(...README)
  // README 那张：把标签页那一行顶到导航栏下面，回执、当天卡片和地图都在一屏里
  await js(`(() => { const seg = document.querySelector('button[aria-pressed]').parentElement; window.scrollTo(0, seg.getBoundingClientRect().top + scrollY - 72) })()`)
  await tiles()
  await shot('plan-readme')

  // 4) 预案页
  await viewport(...HD)
  await click('预案标签', `() => [...document.querySelectorAll('button[aria-pressed]')].find((b) => b.textContent.includes('预案'))`)
  await click('预案 Day 1', `() => [...document.querySelectorAll('button')].filter((b) => /^Day \\d/.test(b.textContent.trim()) && b.querySelector('div'))[0]`)
  await js(`window.scrollTo(0, 0)`)
  await tiles()
  await shot('backup-hd')
  await viewport(...README)
  await click('预案 Day 3', `() => [...document.querySelectorAll('button')].filter((b) => /^Day \\d/.test(b.textContent.trim()) && b.querySelector('div'))[2]`)
  await js(`(() => { const seg = document.querySelector('button[aria-pressed]').parentElement; window.scrollTo(0, seg.getBoundingClientRect().top + scrollY - 72) })()`)
  await tiles()
  await shot('backup-readme')
  console.log('完成')
} finally {
  try { ws?.close() } catch {}
  chrome.kill()
}
