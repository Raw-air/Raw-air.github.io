// 攤平：捲動時把每張紙從揉皺變平。沒有 WebGL 或使用者要求減少動態時，直接顯示平的圖片。
import { PaperStage } from './paper.js'
const root = document.documentElement, $ = (q, e = document) => [...e.querySelectorAll(q)]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t)
const narrow = () => innerWidth <= 820, short = () => innerHeight <= 560
const sheets = $('[data-sheet]').map((el, i) => {
  const ar = +(narrow() && el.dataset.arM || el.dataset.ar)
  el.style.setProperty('--ar', ar)
  return { el, i, key: el.dataset.sheet, ar, seed: +el.dataset.seed, lag: +(el.dataset.lag || 0), sec: el.closest('section'), c: 1, want: 1, state: 0, gen: 0 }
})
const load = (src, again = true) => new Promise((ok, no) => { const m = new Image(); m.onload = () => m.decode().then(() => ok(m), () => ok(m)); m.onerror = () => again ? setTimeout(() => load(src, false).then(ok, no), 600) : no(); m.src = src })
const FILES = { hero: ['b-hero', 'hero'], 'fruit-phone': [null, 'fruit-phone'], blank: ['b-blank', null] }
// 手機用裁過的大特寫，字才看得到
const files = k => (FILES[k] || ['b-' + k, k].map(f => narrow() ? f + '-m' : f)).map(f => f && `img/${f}.webp`)

let stage, tier, worker, slow = 0, seen = 0, blankCanvas = true
const canvas = document.getElementById('paper'), folds = new Map(), pics = new Map()
const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)
function solve(s) {
  const key = s.seed + '/' + s.ar
  if (!folds.has(key)) folds.set(key, new Promise(ok => {
    if (!worker) return ok()
    const on = e => { if (e.data.seed === s.seed && e.data.aspect === s.ar) { worker.removeEventListener('message', on); ok(e.data.solved) } }
    worker.addEventListener('message', on); worker.addEventListener('error', () => { worker = null; ok() }, { once: true }); worker.postMessage([s.seed, s.ar])
  }))
  return folds.get(key)
}
// 顯示卡弱就用輕一點的畫質
function guess() {
  const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) throw new Error('no webgl2')
  const x = gl.getExtension('WEBGL_debug_renderer_info'), name = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  if (/SwiftShader|Basic Render/i.test(name)) throw new Error('software only')
  return narrow() || /Intel|Mali|Adreno|PowerVR/i.test(name) ? 'low' : /NVIDIA|Radeon|Apple|AMD/i.test(name) ? 'high' : 'medium'
}
function begin(q) {
  stage?.dispose(); tier = q; stage = new PaperStage(canvas, { quality: q })
  for (const s of sheets) if (s.state === 2) { s.state = 0; ensure(s) }
}
let wasBusy = false, raf = 0, last = 0, heroT0 = 0, squeeze = 0, px = 0, py = 0
async function ensure(s) {
  if (s.state || !stage) return
  s.state = 1; const gen = ++s.gen
  setTimeout(() => { if (s.state === 1 && s.gen === gen) { s.state = 3; s.el.classList.add('flat') } }, 7000)
  try {
    if (!pics.has(s)) pics.set(s, Promise.all(files(s.key).map(f => f && load(f))))
    const [[before, after], solved] = await Promise.all([pics.get(s), solve(s)])
    if (s.state !== 1 || s.gen !== gen || !stage) return
    stage.prepare(s.seed, s.ar, solved && { ...solved }); stage.setSheet(s.i, { before, after, aspect: s.ar }); s.state = 2; kick()
  } catch (e) { if (s.gen === gen) { s.state = 3; s.el.classList.add('flat') } }
}
function target(s, vh, now) {
  if (s.key === 'hero') return heroT0 ? 1 - ease(clamp((now - heroT0 - 750) / 2200)) : 1
  const top = s.sec.getBoundingClientRect().top
  // 先看到揉皺的「原本」，釘住後再捲約半屏全平，剩下的捲動留給人看
  if (s.key === 'blank') return 1 - ease(clamp((vh * .8 - top) / (vh * .8 - 110)))
  if (short()) return 1 - ease(clamp((vh * .95 - s.el.parentNode.getBoundingClientRect().top) / (vh * .6)))
  return 1 - ease(clamp((vh * .34 - top) / (vh * .86) - s.lag))
}
function frame(now) {
  raf = 0; if (!stage) return
  const was = last, dt = Math.min(.05, (now - last) / 1000 || .016); last = now
  const vh = innerHeight, list = []; let busy = false
  for (const s of sheets) {
    const r = s.el.getBoundingClientRect()
    if (!r.width) continue
    if (r.bottom < -vh * 1.2 || r.top > vh * 2.2) { s.c = s.want = r.top > 0 ? 1 : 0; continue }
    ensure(s)
    if (r.bottom < -60 || r.top > vh + 60) { s.c = r.top > 0 ? 1 : 0; continue }
    if (s.state !== 2) continue
    if (s.key === 'hero' && !heroT0) { heroT0 = now; performance.mark('paper') }
    s.want = target(s, vh, now)
    if (s.key === 'hero') s.want = Math.max(s.want, squeeze)
    s.c = s.key === 'hero' && s.want > 0 && !squeeze ? Math.min(1, s.want) : s.c + (s.want - s.c) * (1 - Math.exp(-dt * 11))
    if (Math.abs(s.c - s.want) < .002) s.c = s.want; else busy = true
    if (s.key === 'hero' && now - heroT0 < 3100) busy = true
    const c = s.c, k = Math.min(1, c * 1.6)
    s.item = { sheet: s.i, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, rx: k * (.10 + py * .16), ry: k * (-.22 + px * .22), rz: c * (s.i % 2 ? .28 : -.24), crumple: c, seed: s.seed, shadow: 1, bounce: s.bounce ||= linear(s.sec.style.getPropertyValue('--bg')) }
    if (s.key === 'hero' && now - heroT0 < 620) { const t = 1 - (now - heroT0) / 620, d = t * t * t; s.item.y -= d * vh; s.item.x += d * 260; s.item.rz += d * 3 } // 紙團丟進畫面
    list.push(s)
  }
  // 全平的就交還給網頁本身：字最清楚，也不用再算圖。同一段有兩張紙時要一起平才交還
  const draw = list.filter(s => { const flat = list.every(o => o.sec !== s.sec || o.c === 0); s.el.classList.toggle('flat', flat); return !flat })
  if (draw.length || !blankCanvas) stage.render(draw.map(s => s.item))
  blankCanvas = !draw.length
  if (busy) kick()
  if (busy && draw.length && wasBusy) { seen++; if (now - was > 30) slow++; if (seen > 40) { if (slow > 24) lighter(); seen = slow = 0 } }
  wasBusy = busy
}
function lighter() {
  const d = Math.min(devicePixelRatio || 1, stage.q.dpr)
  if (tier !== 'low') begin('low'); else if (d > .75) { stage.q = { ...stage.q, dpr: d > 1 ? 1 : .75 }; stage.resize() } else return flatten()
  kick()
}
// 收掉紙張效果，但讓訪客停在原本那一段
function flatten() {
  const sec = $('section').find(s => { const r = s.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2 }), t = sec?.getBoundingClientRect().top
  root.classList.remove('gl'); stage = null
  if (sec) scrollBy({ top: sec.getBoundingClientRect().top - (sec.classList.contains('case') ? Math.max(0, t) : t), behavior: 'instant' })
}
function go(sec, behavior) { scrollTo({ top: sec.offsetTop + (short() ? 0 : innerHeight * .7), behavior }) }
const hashCase = () => { const e = document.getElementById(location.hash.slice(1)); return root.classList.contains('gl') && e?.classList.contains('case') ? e : null }
function kick() { if (stage && !raf && !document.hidden) raf = requestAnimationFrame(frame) }

function header() {
  const y = 40, sec = $('section').find(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y })
  if (!sec) return
  const st = sec.style; root.style.setProperty('--hd', st.getPropertyValue('--ink')); root.style.setProperty('--hb', st.getPropertyValue('--bg'))
}
addEventListener('scroll', () => { header(); kick() }, { passive: true })
header()

if (root.classList.contains('motion')) {
  try {
    const q = guess()
    try { worker = new Worker('fold-worker.js', { type: 'module' }) } catch { }
    begin(q)
    root.classList.add('gl')
    const fit = () => { stage?.resize(); header(); kick() }
    addEventListener('resize', fit); fit()
    // 平板轉向會換成另一組圖，紙張跟著重做
    matchMedia('(max-width:820px)').addEventListener('change', () => { for (const s of sheets) { s.ar = +(narrow() && s.el.dataset.arM || s.el.dataset.ar); s.el.style.setProperty('--ar', s.ar); if (s.key !== 'hero') { pics.delete(s); s.gen++; s.state = 0 } } kick() })
    addEventListener('visibilitychange', kick)
    if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; if (sheets.some(s => s.c > .02 && s.c < 1.01 && s.state === 2)) kick() }, { passive: true })
    const hero = sheets[0].el
    hero.addEventListener('pointerdown', e => { if (!e.target.closest('a')) { squeeze = .34; kick() } })
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (squeeze) { squeeze = 0; kick() } })
    canvas.addEventListener('webglcontextlost', flatten)
    if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'navigate') requestAnimationFrame(() => { const s = hashCase(); s ? go(s, 'instant') : document.getElementById(location.hash.slice(1))?.scrollIntoView() })
    addEventListener('popstate', () => requestAnimationFrame(() => { const s = hashCase(); if (s) go(s, 'instant') }))
  } catch (e) { root.classList.remove('gl'); stage = null }
}

// 目錄與選單：釘住的案子跳到「已攤平」的位置，直接看到結果
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), sec = a && document.querySelector(a.getAttribute('href'))
  if (!sec || !root.classList.contains('gl') || !sec.classList.contains('case')) return
  e.preventDefault(); history.pushState(null, '', a.hash)
  go(sec, 'smooth'); sec.querySelector('h2').setAttribute('tabindex', '-1'); sec.querySelector('h2').focus({ preventScroll: true })
})

const zoom = document.getElementById('zoom')
for (const b of $('button.sheet')) b.addEventListener('click', () => { const from = b.querySelector('img'), to = zoom.querySelector('img'); to.src = from.src; to.alt = from.alt; to.classList.toggle('tall', +from.getAttribute('height') > +from.getAttribute('width')); zoom.showModal() })
zoom.addEventListener('click', e => { if (e.target === zoom || e.target.tagName === 'IMG') zoom.close() })

const form = document.querySelector('form.blank'), msg = form.querySelector('textarea'), say = form.querySelector('[role=status]')
form.addEventListener('submit', async e => {
  e.preventDefault()
  const t = msg.value.trim()
  if (!t) { say.textContent = '先寫一句，再按一次。'; msg.focus(); return }
  const url = 'https://line.me/ti/p/~16225113', text = '我現在最煩的是：' + t, box = document.createElement('textarea')
  box.value = text; box.style.cssText = 'position:fixed;top:0;opacity:0'; form.append(box); box.select()
  let ok = document.execCommand('copy'); box.remove()
  if (!ok) ok = await navigator.clipboard?.writeText(text).then(() => true, () => false)
  const w = open(url, '_blank'); if (w) w.opener = null
  if (!ok) msg.select()
  say.textContent = ok ? '已複製，到 LINE 貼上就好。' : '沒辦法自動複製，請長按上面的字複製。'
  if (!w) { const a = document.createElement('a'); a.href = url; a.textContent = '打開 LINE'; say.append(' ', a) }
})
