const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
// 順序就是首頁的順序；half 兩件並排
const WORKS = [
  { s: 'mist', n: '霧岸', l: '香水網購', tone: 'light', bg: '#8d6a4c', k: '網購', f: "'Noto Serif TC'", fw: 500, ls: '.08em' },
  { s: 'watch', n: '衡時', l: '選錶盤、換錶帶、預約試戴', tone: 'dark', bg: '#0d0e10', k: '客製選配', f: "'Noto Sans TC'", fw: 300, ls: '.24em' },
  { s: 'house', n: '止水', l: '建案官網，線上預約賞屋', tone: 'dark', bg: '#1b2430', k: '建案官網', f: "'Chiron Sung HK'", fw: 300, ls: '.3em' },
  { s: 'lamp', n: '伏光', l: '燈具網購，線上開燈調光', tone: 'dark', bg: '#5f4f3c', k: '網購', half: 1, f: "'LXGW WenKai TC'", fw: 400, ls: '.06em' },
  { s: 'speaker', n: '低迴', l: '音響官網，現場試聽', tone: 'light', bg: '#e3e4e6', k: '品牌官網', half: 1, f: "'Chiron Hei HK'", fw: 900, ls: '0' },
  { s: 'table', n: '八席', l: '餐廳訂位，自己挑座位', tone: 'dark', bg: '#15110d', k: '訂位', v: 1, f: "'Chiron Sung HK'", fw: 300, ls: '.2em' },
  { s: 'clinic', n: '晴日牙醫', l: '診所線上掛號', tone: 'light', bg: '#8eafca', k: '預約掛號', half: 1, f: "'Chiron GoRound TC'", fw: 800, ls: '.02em' },
  { s: 'stock', n: '進出', l: '倉庫進出貨後台', tone: 'light', bg: '#d4d5d7', k: '後台系統', half: 1, f: "'Noto Sans TC'", fw: 900, ls: '-.02em' },
]
$('.works').innerHTML = WORKS.map((w, i) => `<a class="work${w.half ? ' half' : ''}${w.v ? ' v' : ''}" href="works/${w.s}/" data-i="${i}" data-tone="${w.tone}" style="--bg:${w.bg};--ink:${w.tone === 'dark' ? '#fff' : '#0b0b0c'}${w.f ? `;--f:${w.f};--fw:${w.fw || 600};--ls:${w.ls || '.02em'}` : ''}"><picture><source media="(max-width:820px),(max-aspect-ratio:1/1)" srcset="works/${w.s}/cover-m.webp"><img src="works/${w.s}/${w.half ? 'cover-m' : 'cover'}.webp" alt=""${i ? ' loading="lazy"' : ''}></picture><div class="t"><h2>${w.n}</h2><p>${w.l}</p><span class="pill">打開網站</span></div><small>示範作品</small></a>`).join('')

// 開場：筆電隨著捲動打開，最後走進螢幕
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, open = $('.open'), cv = $('.open canvas'), g = cv.getContext('2d'), say = $('.say'), first = $('.work')
const tall = () => innerWidth < innerHeight, HAVE = {open: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39], openm: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]}, N = { open: 40, openm: 30 }; let set, imgs = [], cur = -1, raf = 0
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) }
function loadSet() {
  const k = tall() ? 'openm' : 'open'; if (k === set) return; set = k; imgs = []; cur = -1; const n = N[k], order = [0, n - 1].filter(i => HAVE[k].includes(i))
  for (const st of [8, 4, 2, 1]) for (let i = 0; i < n; i += st) HAVE[k].includes(i) && !order.includes(i) && order.push(i) // 先抓稀疏的，再補滿
  const mine = k; let q = 0; const go = async () => { while (q < order.length && set === mine) { const i = order[q++], im = new Image(); im.src = `img/${k}/${String(i).padStart(2, '0')}.webp`; try { await im.decode(); if (set === mine) { imgs[i] = im; if (Math.abs(i - want()) < 8) { cur = -1; draw() } } } catch { } } }
  go(); go(); go(); go()
}
const prog = () => clamp(-open.getBoundingClientRect().top / (open.offsetHeight - innerHeight * 2))
const want = () => Math.round(clamp(prog() / .86) * (N[set] - 1))
function draw() {
  raf = 0; const p = prog(), w = want(); let i = w; for (let d = 0; d < N[set]; d++) { if (imgs[w - d]) { i = w - d; break } if (imgs[w + d]) { i = w + d; break } }
  say.style.opacity = 1 - ss(.10, .30, p); say.style.visibility = p > .3 ? 'hidden' : ''
  first.style.opacity = ss(.86, .98, p); first.style.pointerEvents = p > .9 ? '' : 'none'
  const im = imgs[i]; if (!im || i === cur) return; cur = i
  const s = Math.max(cv.width / im.width, cv.height / im.height), W = im.width * s, H = im.height * s; g.drawImage(im, (cv.width - W) / 2, cv.height - H - (cv.height - H) * ss(.4, .8, p) / 2, W, H); $('.first').style.opacity = 0
}
const size = () => { const d = Math.min(devicePixelRatio, 2); cv.width = innerWidth * d; cv.height = cv.clientHeight * d; loadSet(); cur = -1; draw() }
if (!still) { size(); addEventListener('resize', size); addEventListener('scroll', () => raf ||= requestAnimationFrame(draw), { passive: true }) }

// 上方選單：往下收起、往上出現，底色亮就變黑字
const top = $('.top'); let last = 0
const head = () => { const y = scrollY; top.classList.toggle('away', y > last && y > innerHeight * .5 && !document.activeElement?.closest('.top')); last = y; const el = document.elementsFromPoint(innerWidth / 2, 40).find(e => e.matches('.work,.own,.cases,.how,.ask,.pin')); top.classList.toggle('dark', !!el && el.dataset.tone === 'light' && el.style.opacity !== '0') }
addEventListener('scroll', head, { passive: true }); head()

// 打開作品
const view = $('.view'), frame = $('.room iframe'), room = $('.room'), busy = $('.cd-busy'), wipe = $('.wipe'); let now = -1
// 墨從按下去的地方散開，再接上作品
function ink(e, a, then) { if (still) return then(); const r = a.getBoundingClientRect(), x = e.clientX || r.x + r.width / 2, y = e.clientY || r.y + r.height / 2; wipe.style.setProperty('--x', x + 'px'); wipe.style.setProperty('--y', y + 'px'); wipe.classList.remove('go'); void wipe.offsetWidth; wipe.classList.add('go'); setTimeout(then, 360); setTimeout(() => wipe.classList.remove('go'), 1200) }
function show(i, push = true) {
  now = i; const w = WORKS[i]; $('.bar b').textContent = w.n; $('.bar span').textContent = w.l; room.style.setProperty('--bg', w.bg); room.classList.remove('in'); busy.classList.add('is-working')
  frame.onload = () => { room.classList.add('in'); busy.classList.remove('is-working') }; frame.contentWindow.location.replace(new URL(`works/${w.s}/`, location.href)); frame.title = w.n
  if (push) history[view.open ? 'replaceState' : 'pushState']({ v: 1 }, '', '#' + w.s); view.open || view.showModal()
}
const shut = () => { if (history.state?.v) history.back(); else { history.replaceState(null, '', location.pathname); sync() } }
function sync() { const i = WORKS.findIndex(w => w.s === location.hash.slice(1)); if (i >= 0) { if (i !== now || !view.open) show(i, false) } else if (view.open) { const a = $(`[data-i="${now}"]`); view.close(); frame.contentWindow.location.replace('about:blank'); now = -1; a?.focus({ preventScroll: true }) } }
$('.works').addEventListener('click', e => { const a = e.target.closest('.work'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); ink(e, a, () => show(+a.dataset.i)) })
addEventListener('popstate', sync); view.addEventListener('cancel', e => { e.preventDefault(); shut() }); $('.back').onclick = shut; $('.next').onclick = () => show((now + 1) % WORKS.length); sync()

// 說說要做什麼
const KINDS = ['品牌官網', '網購', '訂位', '預約掛號', '建案官網', '客製選配', '後台系統', '手機 App', '修現有的系統'], on = new Set()
const kinds = $('.kinds'); const paint = () => $$('button', kinds).forEach(b => b.setAttribute('aria-pressed', on.has(b.textContent)))
kinds.innerHTML = KINDS.map(k => `<button type="button">${k}</button>`).join(''); paint()
kinds.onclick = e => { const b = e.target.closest('button'); if (b) { on.has(b.textContent) ? on.delete(b.textContent) : on.add(b.textContent); paint() } }
let like = ''; $('.same').onclick = () => { const w = WORKS[now]; like = w.n; on.add(w.k); paint(); shut(); setTimeout(() => { $('#ask').scrollIntoView(); $('#more').focus({ preventScroll: true }) }, 80) }
$('.ask form').onsubmit = async e => {
  e.preventDefault(); const t = $('#more').value.trim(), ok = $('.ok'); if (!t && !on.size) { ok.textContent = '先選一種，或寫一句你想做的。'; return $('#more').focus() }
  const msg = ['你好，我想做：' + ([...on].join('、') || '還不確定'), like && `看了作品「${like}」，想要類似的`, t].filter(Boolean).join('\n')
  try { await navigator.clipboard.writeText(msg); ok.textContent = '已經複製好了，到 LINE 貼上送出就可以。' } catch { ok.textContent = '這個瀏覽器不讓我們複製，請自己選取上面的文字，再加 LINE ID 16225113。' }
  window.open('https://line.me/ti/p/~16225113', '_blank', 'noopener')
}
