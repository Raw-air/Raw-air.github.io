(() => {
  const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)], root = document.documentElement
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t
  const LAMP = {
    brs: { name: '黃銅', price: 9600, note: '不上漆，只上蠟。手常摸的地方會慢慢變深，那是它自己養出來的顏色。' },
    blk: { name: '黑', price: 8800, note: '鋁材陽極染黑，不反光。夜裡燈罩幾乎看不見，只剩桌上那一圈光。' },
    alu: { name: '拉絲鋁', price: 8800, note: '三種裡最輕，顏色最冷。配白一點的光看書，字的邊緣最利。' },
  }
  const PART = { led: { name: '光源模組', price: 680, mark: '光' }, cord: { name: '布面電線', price: 520, mark: '線' }, knob: { name: '調光旋鈕', price: 360, mark: '鈕' }, felt: { name: '羊毛氈墊', price: 120, mark: '氈' } }
  const ITEM = { ...LAMP, ...PART }, isLamp = m => Object.hasOwn(LAMP, m), unit = m => isLamp(m) ? '盞' : '個'
  const money = n => 'NT$ ' + n.toLocaleString('en-US')
  const box = (s, k) => ({ get: d => { try { return JSON.parse(s.getItem(k)) ?? d } catch { return d } }, set: v => { try { s.setItem(k, JSON.stringify(v)) } catch { } } })
  const sBag = box(localStorage, 'fuguang.bag'), sMetal = box(localStorage, 'fuguang.metal'), sForm = box(sessionStorage, 'fuguang.form'), sDone = box(sessionStorage, 'fuguang.done')
  const num = q => clamp(Math.round(+q) || 1, 1, 9)
  const clean = v => [].concat(v || []).filter(x => x && Object.hasOwn(ITEM, x.m)).map(x => ({ m: x.m, q: num(x.q) }))
  let bag = clean(sBag.get([])), metal = isLamp(sMetal.get('')) ? sMetal.get('') : 'brs'

  /* 光：紙跟著房間一起變 */
  const dim = $('#dim'), temp = $('#temp'), light = { v: 0, k: 0, t: 0 } // v 是旋鈕轉到哪，k 是眼睛看到多亮（低的時候先亮得快）
  const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, enc = l => l <= .0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - .055
  const YL = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], Y = c => YL(c.map(lin))
  const DAY = [[.948, .888, .775], [.957, .958, .948]], DUSK = [.212, .232, .258] // 2700K 的紙、5000K 的紙、沒開燈時傍晚的紙
  const offK = k => 1 - .9 * k // 燈越亮，相機收光，窗外的天光就退下去
  const pageC = () => { const k = light.k ** .85; return DUSK.map((c, i) => mix(c, mix(DAY[0][i], DAY[1][i], light.t), k)) }
  const rgb = a => `rgb(${a.map(x => Math.round(clamp(x) * 255)).join(' ')})`
  // 指定色相、指定明度的墨色：不夠暗就往黑走，不夠亮就往白走
  const HUE = { ink: [[.32, .2, .11], [1, .93, .8]], note: [[.48, .29, .08], [1, .76, .42]] }
  function tone(h, L) { const m = Math.max(...h), top = h.map(x => x / m), yt = YL(top); L = clamp(L); return rgb((L <= yt ? top.map(x => x * L / yt) : top.map(x => mix(x, 1, (L - yt) / (1 - yt)))).map(enc)) }
  const isDark = p => (p + .05) / .05 >= 1.05 / (p + .05) // 這張紙上放深色字比較清楚
  const inkOn = (p, want, kind, lo, hi, dark = isDark(p)) => dark ? tone(HUE[kind][0], Math.min((p + .05) / want - .05, lo)) : tone(HUE[kind][1], Math.max((p + .05) * want - .05, hi))
  function paint() {
    const { k, t } = light, s = root.style, c = pageC(), p = Y(c), dark = isDark(p)
    s.setProperty('--k', k.toFixed(4)); s.setProperty('--t', t.toFixed(4)); s.setProperty('--o', offK(k).toFixed(4))
    s.setProperty('--bg', rgb(c)); s.setProperty('--ink', inkOn(p, 13, 'ink', .012, .88)); s.setProperty('--soft', inkOn(p, 7.2, 'ink', .12, .6)); s.setProperty('--note', inkOn(p, 5.2, 'note', .14, .5))
    s.setProperty('--line', dark ? 'rgb(70 45 10/.24)' : 'rgb(255 236 205/.24)'); s.setProperty('--brass', dark ? '#9c752e' : '#d1ab69'); s.setProperty('--print', rgb(c.map(x => mix(x, 1, dark ? .55 : .14))))
    root.classList.toggle('night', !dark); $('meta[name=theme-color]').content = rgb(c)
  }
  function labels() {
    const on = light.v > .005
    $('#dimO').textContent = on ? Math.round(light.v * 100) + '%' : '關'; $('#tempO').textContent = temp.value + 'K'
    dim.style.setProperty('--p', light.v); temp.style.setProperty('--p', light.t); dim.setAttribute('aria-valuetext', $('#dimO').textContent); temp.setAttribute('aria-valuetext', temp.value + 'K')
    for (const b of $$('#touch,#sw')) b.setAttribute('aria-pressed', on); $('#swT').textContent = on ? '開' : '關'
  }
  const bar = $('#bar'); let run = 0, last = .9
  function setK(v) { light.v = clamp(v); light.k = 1 - (1 - light.v) ** 1.6; dim.value = Math.round(light.v * 100); labels(); paint() }
  function glide(to, ms = 1100) {
    cancelAnimationFrame(run); if (still || !ms) return setK(to)
    const from = light.v, t0 = performance.now(), f = now => { const x = clamp((now - t0) / ms), e = x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2; setK(mix(from, to, e)); if (x < 1) run = requestAnimationFrame(f) }; run = requestAnimationFrame(f)
  }
  dim.addEventListener('input', () => { cancelAnimationFrame(run); setK(dim.value / 100); if (light.v > .05) last = light.v })
  temp.addEventListener('input', () => { light.t = (temp.value - 2700) / 2300; labels(); paint() })
  for (const b of $$('#touch,#sw')) b.addEventListener('click', () => glide(light.v > .005 ? 0 : last))

  /* 金屬色：開頭那張照片本來是黃銅，另外兩色只換燈那一塊，第一次選到才載入 */
  const add = (box, src, m) => { const p = document.createElement('picture'); p.className = 'crop'; p.dataset.m = m; p.innerHTML = `<source media="(max-aspect-ratio: 1/1)" srcset="img/m-${m}-${src}.webp"><img src="img/h-${m}-${src}.webp" alt="">`; box.append(p); return $('img', p).decode().catch(() => { }) }
  const ready = new Map()
  const load = m => { if (m === 'brs') return Promise.resolve(); if (!ready.has(m)) ready.set(m, Promise.all($$('.fh').flatMap(f => [add($('.off', f), 'off', m), add($('.w', f), 'warm', m), add($('.c', f), 'neu', m)]))); return ready.get(m) }
  async function setMetal(m) {
    metal = m; sMetal.set(m); $(`[name=metal][value=${m}]`).checked = true; $('#metalName').textContent = LAMP[m].name; $('#metalNote').textContent = LAMP[m].note; price()
    await load(m); if (metal === m) for (const p of $$('.fh .crop')) p.classList.toggle('on', p.dataset.m === m)
  }
  $('#pick').addEventListener('change', e => { if (e.target.name === 'metal') setMetal(e.target.value) })
  new IntersectionObserver((x, o) => { if (x[0].isIntersecting) { o.disconnect(); load('blk'); load('alu') } }, { rootMargin: '60%' }).observe($('#buy'))
  // 單獨一盞燈的疊光照片
  const stack = m => { const f = m === 'brs' ? 'b' : 'b-' + m, i = k => `<img src="img/${f}-${k}.webp" alt="">`; return `<div class="frame${m === 'brs' ? ' fb' : ''}"><div class="off">${i('off')}</div><div class="lit"><div class="w">${i('warm')}</div><div class="c">${i('neu')}</div></div></div>` }

  /* 購物袋 */
  let qty = 1; const total = b => b.reduce((s, x) => s + ITEM[x.m].price * x.q, 0), count = () => bag.reduce((s, x) => s + x.q, 0)
  const price = () => { $('#price').textContent = money(LAMP[metal].price * qty); $('#qty').textContent = qty; $$('#pick .step button').forEach(b => b.disabled = +b.dataset.d < 0 ? qty <= 1 : qty >= 9) }
  $('#pick .step').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { qty = num(qty + +b.dataset.d); price() } })
  const said = x => isLamp(x.m) ? ['伏光檯燈', LAMP[x.m].name] : [PART[x.m].name, '零件'], words = x => `${ITEM[x.m].name} ${x.q} ${unit(x.m)}`
  const row = (x, i, edit) => {
    const [a, b] = said(x), n = ITEM[x.m].name, u = unit(x.m)
    return `<li>${isLamp(x.m) ? `<img src="img/t-${x.m}.webp" alt="" width="88" height="88">` : `<span class="tile" aria-hidden="true">${PART[x.m].mark}</span>`}<div><b>${a}</b><span>${b}</span>${edit ? `<div class="step" role="group" aria-label="${n}數量"><button type="button" data-i="${i}" data-d="-1" aria-label="減少一${u}"${x.q <= 1 ? ' disabled' : ''}>−</button><output>${x.q}</output><button type="button" data-i="${i}" data-d="1" aria-label="增加一${u}"${x.q >= 9 ? ' disabled' : ''}>+</button></div>` : `<span>${x.q} ${u}</span>`}</div><div class="r"><span>${money(ITEM[x.m].price * x.q)}</span>${edit ? `<button type="button" class="txt" data-i="${i}" data-x aria-label="移除${n}">移除</button>` : ''}</div></li>`
  }
  function draw() {
    sBag.set(bag); const n = count(); $('#bagN').textContent = n || ''; $('#bagBtn').setAttribute('aria-label', n ? `購物袋，${n} 件` : '購物袋')
    $('#items').innerHTML = bag.map((x, i) => row(x, i, 1)).join(''); $('#sum').innerHTML = bag.map((x, i) => row(x, i)).join(''); $('#bagT').textContent = $('#sumT').textContent = money(total(bag)); $('#empty').hidden = !!n; $('#bagF').hidden = !n
  }
  const dlg = $('#bag'), open = () => { draw(); dlg.showModal(); $('#bagH').focus({ preventScroll: true }) }
  const shut = () => new Promise(r => { if (!dlg.open) return r(); dlg.classList.add('bye'); setTimeout(() => { dlg.classList.remove('bye'); dlg.close(); r() }, still ? 0 : 260) })
  function put(m, q) { const x = bag.find(b => b.m === m), was = x ? x.q : 0; if (x) x.q = num(x.q + q); else bag.push({ m, q }); const got = bag.find(b => b.m === m).q - was; open(); $('#live').textContent = got ? `已加入 ${got} ${unit(m)}${ITEM[m].name}` : `${ITEM[m].name}一次最多 9 ${unit(m)}` }
  $('#pick').addEventListener('submit', e => { e.preventDefault(); const q = qty; qty = 1; price(); put(metal, q) })
  $('#plist').addEventListener('click', e => { const b = e.target.closest('[data-part]'); if (b) put(b.dataset.part, 1) })
  $('#bagBtn').addEventListener('click', open); $('#bagX').addEventListener('click', shut); dlg.addEventListener('cancel', e => { e.preventDefault(); shut() }); dlg.addEventListener('click', e => { if (e.target === dlg) shut() })
  $('#items').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, sel = 'x' in b.dataset ? null : `[data-i="${i}"][data-d="${b.dataset.d}"]`; if (!sel) bag.splice(i, 1); else bag[i].q = num(bag[i].q + +b.dataset.d); draw(); const back = sel && $(sel, dlg); (back && !back.disabled ? back : sel ? $(`[data-i="${i}"][data-d="${-b.dataset.d}"]`, dlg) : $('#bagH')).focus() })
  $('#goBuy').addEventListener('click', async () => { await shut(); location.hash = '#buy'; $('#buy').scrollIntoView() })
  $('#toPay').addEventListener('click', async () => { await shut(); location.hash = '#checkout' })
  addEventListener('storage', e => { if (e.key === 'fuguang.bag') { bag = clean(sBag.get([])); draw() } })

  /* 結帳 */
  const form = $('#form'), CITY = '臺北市 新北市 基隆市 桃園市 新竹市 新竹縣 苗栗縣 臺中市 彰化縣 南投縣 雲林縣 嘉義市 嘉義縣 臺南市 高雄市 屏東縣 宜蘭縣 花蓮縣 臺東縣 澎湖縣 金門縣 連江縣'.split(' ')
  $('#f-city').insertAdjacentHTML('beforeend', CITY.map(c => `<option>${c}</option>`).join('')); for (const [k, v] of Object.entries(sForm.get({}))) if (form.elements[k]) form.elements[k].value = v
  const CHECK = {
    name: v => v.trim().length >= 2 ? '' : v.trim() ? '請填完整姓名，送貨時要核對。' : '請填收件人姓名。',
    tel: v => { const d = v.replace(/[\s-]/g, ''); if (!d) return '請填手機號碼，送貨前會先聯絡。'; if (/\D/.test(d)) return '手機只填數字就好。'; if (!d.startsWith('09')) return '手機要從 09 開始。'; return d.length < 10 ? `手機是 10 個數字，還少 ${10 - d.length} 個。` : d.length > 10 ? `手機是 10 個數字，多了 ${d.length - 10} 個。` : '' },
    city: v => v ? '' : '請選擇縣市。',
    addr: v => !v.trim() ? '請填路名與門牌。' : /\d|[一二三四五六七八九十]+號/.test(v) ? '' : '地址少了門牌號碼。',
  }
  const check = n => { const el = form.elements[n], m = CHECK[n](el.value); $('#e-' + n).textContent = m; el.setAttribute('aria-invalid', !!m); return !m }
  form.addEventListener('input', e => { const n = e.target.name; sForm.set(Object.fromEntries(new FormData(form))); if (CHECK[n] && e.target.getAttribute('aria-invalid') === 'true') check(n) })
  form.addEventListener('focusout', e => { const n = e.target.name; if (CHECK[n] && e.target.value) check(n) })
  form.addEventListener('submit', e => {
    e.preventDefault(); const bad = Object.keys(CHECK).filter(n => !check(n)); if (bad.length) return form.elements[bad[0]].focus()
    const f = Object.fromEntries(new FormData(form)), d = new Date(); let n = 5; const by = new Date(d); while (n) { by.setDate(by.getDate() + 1); if (by.getDay() % 6) n-- }
    sDone.set({ id: 'F' + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + String(Math.floor(Math.random() * 9000) + 1000), bag, total: total(bag), name: f.name.trim(), to: f.city + f.addr.trim(), pay: f.pay, by: `${by.getMonth() + 1} 月 ${by.getDate()} 日` })
    bag = []; draw(); location.hash = '#done'
  })
  function done() {
    const o = sDone.get(null), got = o && clean(o.bag); if (!got || !got.length) return false
    const lamp = got.find(x => isLamp(x.m)), m = lamp ? lamp.m : 'brs'
    $('#donePlate').innerHTML = stack(m); $('#doneC').textContent = lamp ? `你的這一盞，${LAMP[m].name}。` : '零件裝好，燈就回來了。'
    $('#doneT').replaceChildren(...[`${o.name}，謝謝你。`, `${o.by}前寄出，`, ...(o.pay === 'cod' ? ['收到再付款。'] : ['轉帳帳號會用', '簡訊傳給你。'])].map(x => { const w = document.createElement('span'); w.className = 'w'; w.style.overflowWrap = 'anywhere'; w.textContent = x; return w }))
    const rows = [['訂單編號', o.id], ['內容', got.map(words).join('，')], ['送到', o.to], ['合計', money(o.total)]]
    $('#doneD').innerHTML = rows.map(([a]) => `<div><dt>${a}</dt><dd></dd></div>`).join(''); rows.forEach(([, v], i) => $$('#doneD dd')[i].textContent = v)
    return true
  }

  /* 頁面切換 */
  let view = 'home'
  function route(first) {
    const h = location.hash.slice(1), want = h === 'checkout' ? (count() ? 'checkout' : 'home') : h === 'done' ? (done() ? 'done' : 'home') : 'home'
    if (want === 'home' && (h === 'checkout' || h === 'done')) history.replaceState(null, '', location.pathname)
    if (dlg.open) dlg.close()
    const swap = want !== view; view = want; document.body.dataset.view = want; for (const v of $$('.view')) v.hidden = v.dataset.v !== want
    document.title = { home: '伏光檯燈', checkout: '結帳｜伏光', done: '訂單成立｜伏光' }[want]
    if (swap) { root.style.scrollBehavior = 'auto'; const t = want === 'home' && h && document.getElementById(h); t ? t.scrollIntoView() : scrollTo(0, 0); root.style.scrollBehavior = ''; if (want !== 'home') $(`[data-v=${want}] h1`).focus({ preventScroll: true }); if (want === 'done' && !first) { setK(0); setTimeout(() => glide(last, 1600), 350) } }
    paint()
  }
  addEventListener('hashchange', () => route())

  /* 上方列：往下捲收起，往上捲出現 */
  let y0 = scrollY
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - y0) > 6 || y < 80) { bar.classList.toggle('up', y > y0 && y > 160); y0 = y } bar.classList.toggle('solid', y > 8) }, { passive: true })
  bar.addEventListener('focusin', () => bar.classList.remove('up'))

  { const rt = $('#railT'), rx = $('#railX'), fold = open => { if (open) document.body.dataset.rail = 'open'; else delete document.body.dataset.rail; rt.setAttribute('aria-expanded', open) }
    rt.addEventListener('click', () => { fold(true); $('#sw').focus({ preventScroll: true }) })
    rx.addEventListener('click', () => { fold(false); rt.focus({ preventScroll: true }) })
    $('#rail').addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.dataset.rail) rx.click() }) }
  draw(); price(); setMetal(metal); route(true); labels(); paint()
  const pics = $$('.fh .off img, .fh .w > picture img').slice(0, 2)
  const go = () => view === 'home' && scrollY < 200 ? glide(last, 2000) : setK(last)
  Promise.race([Promise.all([load(metal), ...pics.map(i => i.decode().catch(() => { }))]), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(go, still ? 0 : 350))
})()
