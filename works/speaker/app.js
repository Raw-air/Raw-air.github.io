const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion:reduce)'), PRICE = 12800, money = n => 'NT$ ' + n.toLocaleString('en-US')
const COLOR = { g: ['石墨', '深淺兩種灰紗混織，日常最耐看。'], f: ['霜白', '近白的淺灰，靠著白牆很安靜。'], t: ['陶土紅', '偏暗的暖紅，適合木頭櫃子。'] }

/* 上方列：往下捲收起來，往上捲回來 */
{ const bar = $('.bar'); let y0 = scrollY
  const f = () => { const y = scrollY; if (Math.abs(y - y0) > 6) { bar.classList.toggle('up', y > y0 && y > 300); y0 = y } bar.classList.toggle('solid', y > innerHeight - 64) }
  addEventListener('scroll', f, { passive: true }); f() }

/* 刻度：頻率軸、分貝軸、秒數 */
const FLO = 20, FHI = 20000, fx = f => Math.log(f / FLO) / Math.log(FHI / FLO), hzs = f => f >= 1000 ? f / 1000 + 'k' : '' + f, pc = x => (x * 100).toFixed(2) + '%'
const DBT = 9, DBB = -27, MLO = -48
{ const all = [2, 3, 4, 5, 6, 7, 8, 9].flatMap(n => [n * 10, n * 100, n * 1000]).concat(10000, 20000).sort((x, y) => x - y), lab = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
  const labs = lab.map(f => `<span style="--x:${pc(fx(f))}">${hzs(f)}</span>`).join('')
  $('#range').innerHTML = all.map(f => `<i${/^[125]0*$/.test(f) ? ' class="M"' : ''} style="--x:${pc(fx(f))}"></i>`).join('') + labs + `<b style="--a:${pc(fx(42))};--b:${pc(fx(18000))}"></b>`
  $('#hzax').innerHTML = labs
  $('#dbax').innerHTML = [6, 0, -6, -12, -18, -24].map(v => `<span style="--y:${pc((DBT - v) / (DBT - DBB))}">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}</span>`).join('')
  $('#lvax').innerHTML = [-48, -36, -24, -12, 0].map(v => `<span style="--p:${(v - MLO) / -MLO}">${v ? '−' + -v : 0}</span>`).join('')
  $('#secax').innerHTML = [0, 10, 20, 30, 40].map(v => `<span style="--x:${pc(v / Tune.LEN)}">${v}</span>`).join('') }

/* 旋轉 */
{ const N = 36, st = $('#stage'), cv = $('canvas', st), g = cv.getContext('2d'), dial = $('#dial'), face = $('#face'), deg = $('#deg'), btn = $$('[data-face]'), img = []
  const TEXT = { front: '整圈同一塊布，四面都一樣完整。', strap: '植鞣牛皮提帶，單手就能換房間。', back: '電源、USB-C、3.5 mm 音源輸入、配對鍵。' }, NAME = { front: '正面', strap: '側面提帶', back: '背面接孔' }, MARK = { 0: '正面', 9: '側面', 18: '接孔', 27: '提帶' }
  let pos = 0, vel = 0, goal = null, raf = 0, shown = -1, drag = null, last = 0, part = ''
  // 刻度帶：三圈刻度，中間的指針不動，帶子跟著角度滑
  dial.innerHTML = `<div class="tape">${Array.from({ length: N * 3 }, (_, j) => { const k = j % N; return `<i style="--i:${j - N}"${k % 9 ? k % 3 ? '' : ' class="h"' : ' class="q"'}></i>${k % 9 ? '' : `<span style="--i:${j - N}">${k * 10}°<b>${MARK[k]}</b></span>`}` }).join('')}</div>`
  const tape = dial.firstChild
  const mod = x => ((x % N) + N) % N, near = (from, to) => from + ((to - mod(from) + N * 1.5) % N - N / 2)
  function draw() {
    tape.style.transform = `translateX(calc(${-mod(pos).toFixed(3)}*var(--step)))`
    const i = mod(Math.round(pos)); if (i === shown) return
    if (img[i]?.ok) { g.clearRect(0, 0, 1200, 900); g.drawImage(img[i], 0, 0); st.classList.add('ready') } else if (img.length) return
    shown = i; deg.innerHTML = String(i * 10).padStart(3, '0') + '<i class="pd"></i>'
    const p = i >= 12 && i <= 23 ? 'back' : i >= 24 && i <= 31 ? 'strap' : 'front'
    if (p !== part) { part = p; face.textContent = TEXT[p]; btn.forEach(b => b.setAttribute('aria-pressed', { 0: 'front', 27: 'strap', 18: 'back' }[b.dataset.face] === p)) }
    st.setAttribute('aria-valuenow', i * 10); st.setAttribute('aria-valuetext', `${i > 4 && i < 12 ? '側面' : NAME[p]}，${i * 10} 度`)
  }
  function load() { if (img.length) return; for (let i = 0; i < N; i++) { const m = new Image; m.onload = () => { m.ok = true; if (i === mod(Math.round(pos))) { shown = -1; draw() } }; m.src = `img/turn/${String(i).padStart(2, '0')}.webp`; img.push(m) } }
  // 放手後先滑行，慢下來就落在最近的一格
  function step(t) {
    const dt = Math.min(.04, (t - last) / 1000 || .016); last = t
    if (drag) { raf = 0; return }
    if (goal === null) { pos += vel * dt; vel *= Math.exp(-dt * 2.6); if (Math.abs(vel) < 5) goal = Math.round(pos + vel * .12) }
    if (goal !== null) { const k = 1 - Math.exp(-dt * 7); pos += (goal - pos) * k; if (Math.abs(goal - pos) < .02) { pos = goal = mod(goal); goal = null; vel = 0; draw(); raf = 0; return } }
    draw(); raf = requestAnimationFrame(step)
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step) } }
  const go = to => { load(); vel = 0; if (still.matches) { pos = mod(to); goal = null; draw() } else { goal = to; run() } }
  // 拖機身：往右拖往右轉。拖刻度帶：帶子跟著手指走
  const grab = (el, k) => {
    el.addEventListener('pointerdown', e => { if (e.button) return; load(); el.setPointerCapture(e.pointerId); drag = { el, k, x: e.clientX, p: pos, q: [[e.timeStamp, e.clientX]] }; goal = null; vel = 0; el.classList.add('drag') })
    el.addEventListener('pointermove', e => { if (drag?.el !== el) return; drag.q.push([e.timeStamp, e.clientX]); if (drag.q.length > 6) drag.q.shift(); pos = drag.p + k(e.clientX - drag.x); draw() })
    const up = e => { if (drag?.el !== el) return; const a = drag.q[0], b = drag.q.at(-1), dt = (b[0] - a[0]) / 1000; vel = dt > .01 && e.timeStamp - b[0] < 80 ? Math.max(-70, Math.min(70, k(b[1] - a[1]) / dt)) : 0; drag = null; el.classList.remove('drag'); if (still.matches) go(Math.round(pos)); else run() }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  }
  grab(st, dx => dx / st.clientWidth * N * .9); grab(dial, dx => -dx / (parseFloat(getComputedStyle(dial).getPropertyValue('--step')) || 20))
  st.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 9, PageDown: -9 }[e.key]; if (d) { e.preventDefault(); go(Math.round(goal ?? pos) + d) } else if (e.key === 'Home') { e.preventDefault(); go(near(pos, 0)) } })
  btn.forEach(b => b.addEventListener('click', () => go(Math.round(near(pos, +b.dataset.face)))))
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { load(); o.disconnect() } }, { rootMargin: '120% 0px' }).observe(st); draw() }

/* 購物袋 */
const KEY = 'dihui-1', S = Object.assign({ c: 'g', bag: {}, form: {}, done: null }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } })())
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { } }, count = () => Object.values(S.bag).reduce((a, b) => a + b, 0)
function badge() { const n = count(), e = $('[data-count]'); e.hidden = !n; e.textContent = n; $('[data-open]').setAttribute('aria-label', n ? `購物袋，${n} 件` : '購物袋，目前是空的') }

/* 顏色 */
function color(c) { S.c = c; save(); $$('.pics img').forEach(i => i.classList.toggle('on', i.dataset.c === c)); $('#cname').textContent = COLOR[c][0]; $('#cdesc').textContent = COLOR[c][1]; $(`[name=c][value=${c}]`).checked = true }
$$('[name=c]').forEach(i => i.addEventListener('change', () => color(i.value))); color(COLOR[S.c] ? S.c : 'g'); badge()

const bag = $('#bag'), body = $('#bagbody'), title = $('#bagt'); let view = 'bag', from
const total = () => count() * PRICE, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`)
const arrive = () => { const d = new Date; let n = 3; while (n) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n-- } return `${d.getMonth() + 1} 月 ${d.getDate()} 日（${'日一二三四五六'[d.getDay()]}）` }
function paint(v, focus) {
  view = v; const n = count()
  if (v === 'bag') {
    title.textContent = '購物袋'
    body.innerHTML = n ? Object.entries(S.bag).filter(x => x[1]).map(([c, q]) => `<div class="item"><img src="img/b-${c}.webp" width="224" height="192" alt=""><div><b>低迴　${COLOR[c][0]}</b><div class="qty"><button type="button" data-q="${c},-1" aria-label="${COLOR[c][0]}少一件">−</button><output aria-label="${COLOR[c][0]}數量">${q}</output><button type="button" data-q="${c},1" aria-label="${COLOR[c][0]}多一件">＋</button></div></div><span class="amt">${money(q * PRICE)}</span></div>`).join('') + `<div class="foot"><p class="sum"><span>運費</span><span>免運</span></p><p class="sum tot"><span>合計</span><span>${money(total())}</span></p><button class="btn wide" type="button" data-go="info">填寫收件資料</button></div>`
      : `<div class="empty"><p>裡面還沒有東西。</p><button class="btn" type="button" data-close data-pick>回去選顏色</button></div>`
  } else if (v === 'info') {
    title.textContent = '收件資料'; const f = S.form, fld = (k, l, a) => `<label class="fld"><span>${l}</span><input name="${k}" value="${esc(f[k] || '')}" aria-describedby="e-${k}" ${a}><div class="err" id="e-${k}"></div></label>`
    body.innerHTML = `<form novalidate style="display:contents"><button class="back" type="button" data-go="bag">回購物袋</button>${fld('name', '姓名', 'autocomplete="name" maxlength="30"')}${fld('tel', '手機', 'type="tel" inputmode="numeric" autocomplete="tel" maxlength="14"')}${fld('addr', '地址', 'autocomplete="street-address" maxlength="80"')}
     <fieldset class="pay"><legend>付款方式</legend><label><input type="radio" name="pay" value="貨到付款" ${f.pay !== '銀行轉帳' ? 'checked' : ''}>貨到付款</label><label><input type="radio" name="pay" value="銀行轉帳" ${f.pay === '銀行轉帳' ? 'checked' : ''}>銀行轉帳</label></fieldset>
     <div class="foot"><p class="sum tot"><span>合計</span><span>${money(total())}</span></p><button class="btn wide">送出訂單</button></div></form>`
  } else {
    title.textContent = '訂單完成'; const d = S.done, c = Object.keys(d.bag)[0]
    body.innerHTML = `<div class="done"><img src="img/d-${c}.webp" width="840" height="672" alt="${COLOR[c][0]}色低迴喇叭"><h3>${esc(d.name)}，收到了。</h3><p>預計 ${d.when}送到。</p><dl><div><dt>訂單編號</dt><dd>${d.no}</dd></div><div><dt>內容</dt><dd>${Object.entries(d.bag).map(([k, q]) => `${COLOR[k][0]} ${q} 件`).join('、')}</dd></div><div><dt>合計</dt><dd>${money(d.sum)}</dd></div><div><dt>付款</dt><dd>${d.pay}</dd></div><div><dt>送到</dt><dd>${esc(d.addr)}</dd></div></dl></div><div class="foot"><button class="btn wide" type="button" data-close>完成</button></div>`
  }
  body.scrollTop = 0; if (focus) title.focus()
}
const open = e => { from = e?.currentTarget; paint('bag'); if (!bag.open) bag.showModal(); title.focus(); document.documentElement.style.overflow = 'hidden' }
const RULE = {
  name: v => v.trim().length >= 2 ? '' : v.trim() ? '請填完整姓名，至少兩個字。' : '請填收件人姓名。',
  tel: v => { const d = v.replace(/\D/g, ''); return !d ? '請填手機號碼，送貨前會聯絡你。' : !d.startsWith('09') ? '手機號碼要從 09 開始。' : d.length < 10 ? `還少 ${10 - d.length} 個數字，手機共 10 碼。` : d.length > 10 ? `多了 ${d.length - 10} 個數字，手機共 10 碼。` : '' },
  addr: v => !v.trim() ? '請填收件地址。' : !/[縣市]/.test(v) ? '請從縣市開始寫，例如「臺中市西區」。' : !/\d|[一二三四五六七八九十]+號/.test(v) ? '地址少了門牌號碼。' : '',
}
const check = i => { const m = RULE[i.name](i.value); i.setAttribute('aria-invalid', !!m); $('#e-' + i.name).textContent = m; return !m }
body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.q) { const [c, d] = b.dataset.q.split(','), q = Math.min(9, (S.bag[c] || 0) + +d); if (q > 0) S.bag[c] = q; else delete S.bag[c]; save(); badge(); paint('bag'); const t = $(`[data-q="${c},${d}"]`) || title; t.focus(); $('#say').textContent = `合計 ${money(total())}` }
  else if (b.dataset.go) paint(b.dataset.go, true)
})
body.addEventListener('input', e => { const i = e.target; if (!i.name) return; S.form[i.name] = i.value; save(); if (i.getAttribute('aria-invalid') === 'true') check(i) })
body.addEventListener('focusout', e => { if (RULE[e.target.name] && e.target.value) check(e.target) })
body.addEventListener('submit', e => {
  e.preventDefault(); const i = $$('.fld input', body), bad = i.filter(x => !check(x)); if (bad.length) return bad[0].focus()
  const d = new Date, f = Object.fromEntries(new FormData(e.target))
  S.done = { bag: S.bag, sum: total(), name: f.name.trim(), addr: f.addr.trim(), pay: f.pay, when: arrive(), no: `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${1000 + Math.floor(Math.random() * 9000)}` }
  S.bag = {}; S.form = {}; save(); badge(); paint('done', true)
})
$('[data-open]').addEventListener('click', open)
$$('[data-add]').forEach(b => b.addEventListener('click', e => { S.bag[S.c] = Math.min(9, (S.bag[S.c] || 0) + 1); save(); badge(); open(e) }))
bag.addEventListener('click', e => { if (e.target.closest('[data-pick]')) from = $('[name=c]:checked'); if (e.target === bag || e.target.closest('[data-close]')) { bag.close(); if (e.target.closest('[data-pick]')) requestAnimationFrame(() => $('#color').scrollIntoView()) } })
bag.addEventListener('close', () => { document.documentElement.style.overflow = ''; from?.focus({ preventScroll: true }) })

/* 試聽 */
{ const pp = $('#pp'), seek = $('#seek'), clock = $('#clock'), cv = $('#plot'), g = cv.getContext('2d'), vu = $('#vu'), gv = vu.getContext('2d'), pk = $('#pk'), hint = $('#hint'), sw = $('#sw3'), kn = $('#vol')
  const INK = '#161718', SIG = '#ff4f00', GRID = [2, 3, 4, 5, 6, 7, 8, 9].flatMap(n => [n * 10, n * 100, n * 1000]).concat(100, 1000, 10000)
  let ac, rig, bus, on = false, at = 0, t0 = 0, idx = 0, timer = 0, raf = 0, level = 'mid', spec, curve, bars = [], caps = [], vol = 8
  let tap, wave, lv = [-90, -90], hold = [-90, -90], held = [0, 0], prev = 0, said = 0
  const LEN = Tune.LEN, LO = FLO, HI = FHI, K = Math.log(HI / LO), NB = 96, fmt = t => `0<i class="pc"></i>${String(Math.floor(t)).padStart(2, '0')}`
  const CUT = { light: [-8, .68], mid: [0, 1], deep: [5, 1.15] }, gain = v => (v / 10) ** 1.5
  // 喇叭本身的頻率響應加上低音設定，播放前也畫得出來
  const target = k => Array.from({ length: 121 }, (_, i) => { const f = LO * Math.exp(K * i / 120), [s, a] = CUT[k], w = 1 / (1 + (f / 135) ** 2.4); return (s + 20 * Math.log10(a)) * w - 10 * Math.log10(1 + (42 / f) ** 4) - 10 * Math.log10(1 + (f / 18000) ** 6) })
  const REST = Object.fromEntries(Object.keys(CUT).map(k => [k, target(k)])); curve = target(level)
  const fit = (c, x) => { const d = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d) } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); return [W, H] }
  function paintPlot() {
    const [W, H] = fit(cv, g); if (!W) return
    const Y = v => (DBT - v) / (DBT - DBB) * H, X = f => fx(f) * W, line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
    // 格線：每 3 dB 一條，對數頻率
    g.lineWidth = 1; g.strokeStyle = INK
    for (const f of GRID) { g.globalAlpha = /^10*$/.test(f) ? .34 : .1; const x = Math.round(X(f)) + .5; line(x, 0, x, H) }
    for (let v = DBT - 3; v > DBB; v -= 3) { g.globalAlpha = v ? v % 6 ? .07 : .14 : .5; const y = Math.round(Y(v)) + .5; line(0, y, W, y) }
    g.globalAlpha = 1
    // 正在放的聲音
    if (bars.length) { const w = W / NB, bw = Math.max(1.5, w - 2); for (let i = 0; i < NB; i++) { const x = i * w + (w - bw) / 2, h = bars[i] * H * .94, c = caps[i] * H * .94; if (h > .6) { g.fillStyle = 'rgba(22,23,24,.78)'; g.fillRect(x, H - h, bw, h) } if (c > 2) { g.fillStyle = SIG; g.fillRect(x, H - c - 3, bw, 3) } } }
    const trace = c => { g.beginPath(); c.forEach((v, i) => { const x = i / 120 * W, y = Math.min(H + 4, Y(v)); i ? g.lineTo(x, y) : g.moveTo(x, y) }) }
    g.lineJoin = 'round'; g.lineWidth = 1; g.strokeStyle = INK; g.globalAlpha = .5; g.setLineDash([5, 4]); for (const k in CUT) if (k !== level) { trace(REST[k]); g.stroke() }
    g.setLineDash([]); g.globalAlpha = 1; trace(curve); g.lineWidth = 6; g.strokeStyle = '#f3f3f3'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke()
    // 標準檔的 −3 dB 點
    const mx = X(42), my = Y(-3); g.lineWidth = 1; g.setLineDash([2, 3]); line(Math.round(mx) + .5, my, Math.round(mx) + .5, H); g.setLineDash([]); g.fillStyle = '#f3f3f3'; g.beginPath(); g.arc(mx, my, 4.5, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = SIG; g.stroke()
    g.fillStyle = INK; g.font = `500 11px "Martian Mono",monospace`; g.textBaseline = 'middle'; g.fillText('42 Hz', mx + 10, my + 15)
  }
  // 左右聲道電平：每格 2 dB，−6 dB 以上亮橘色，最高那格停一秒
  function paintVU() {
    const [W, H] = fit(vu, gv); if (!W) return
    const flat = W > H, n = -MLO / 2, len = flat ? W : H, th = flat ? H : W, cell = len / n, bar = (th - 5) / 2
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) {
      const db = MLO + i * 2, lit = lv[c] > db, top = hold[c] > db && hold[c] <= db + 2 && hold[c] > MLO
      gv.fillStyle = top || lit && db >= -6 ? SIG : lit ? INK : 'rgba(22,23,24,.13)'
      const a = i * cell + 1, b = c * (bar + 5); flat ? gv.fillRect(a, b, cell - 2, bar) : gv.fillRect(b, H - a - (cell - 2), bar, cell - 2)
    }
  }
  const now = () => on ? Math.max(0, ac.currentTime - t0) : at
  function show(t) { seek.value = t; seek.style.setProperty('--p', t / LEN * 100 + '%'); seek.setAttribute('aria-valuetext', `${Math.floor(t)} 秒`); if (clock.sec !== Math.floor(t)) { clock.sec = Math.floor(t); clock.innerHTML = fmt(t) } }
  function frame(t) {
    raf = 0; let busy = on; const to = REST[level], dt = Math.min(.05, (t - prev) / 1000 || .016); prev = t
    curve = curve.map((v, i) => { const d = to[i] - v; if (Math.abs(d) < .02 || still.matches) return to[i]; busy = true; return v + d * .2 })
    if (rig) { spec ||= new Float32Array(rig.end.frequencyBinCount); rig.end.getFloatFrequencyData(spec); const hz = ac.sampleRate / rig.end.fftSize
      for (let i = 0; i < NB; i++) { const a = LO * Math.exp(K * i / NB) / hz, b = LO * Math.exp(K * (i + 1) / NB) / hz; let m = -140; if (b - a < 1.5) { const c = (a + b) / 2, j = Math.floor(c); m = spec[j] + (spec[j + 1] - spec[j]) * (c - j) } else for (let j = Math.floor(a); j < b; j++) m = Math.max(m, spec[j]); const v = on && isFinite(m) ? Math.max(0, Math.min(1, (m + 90 + i * .15) / 68)) : 0, o = bars[i] || 0; bars[i] = o + (v - o) * (v > o ? .32 : .1); caps[i] = Math.max(bars[i], (caps[i] || 0) - .22 * dt); if (caps[i] > .004) busy = true }
      tap.forEach((a, c) => { a.getFloatTimeDomainData(wave); let p = 0; for (let j = 0; j < wave.length; j++) { const v = Math.abs(wave[j]); if (v > p) p = v } const db = p > 4e-5 ? 20 * Math.log10(p) : -90
        lv[c] = Math.max(db, lv[c] - 38 * dt); if (lv[c] >= hold[c]) { hold[c] = lv[c]; held[c] = t } else if (t - held[c] > 1000) hold[c] = Math.max(lv[c], hold[c] - 40 * dt); if (hold[c] > MLO) busy = true })
      if (t - said > 140 || !busy) { said = t; const m = Math.max(hold[0], hold[1]); pk.textContent = m > MLO ? (m < -.5 ? '-' : '') + Math.round(Math.abs(m)) : '--' } }
    if (on) { const s = now(); if (s >= LEN) { stop(0); } else if (document.activeElement !== seek || !seek.dragging) show(s) }
    paintPlot(); paintVU(); if (busy) raf = requestAnimationFrame(frame)
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame) }
  // 只提早排 0.3 秒內的音
  const feed = () => { const h = ac.currentTime - t0 + .3; while (idx < Tune.score.length && Tune.score[idx].t < h) { const n = Tune.score[idx++]; n.fn(ac, bus[n.b], Math.max(ac.currentTime + .005, t0 + n.t)) } }
  const mute = () => { if (!bus) return; const old = bus; bus = null; for (const x of old.gate) x.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => old.gate.forEach(x => x.disconnect()), 400) }
  function begin() { mute(); bus = rig.take(); t0 = ac.currentTime + .06 - at; idx = Tune.score.findIndex(n => n.t >= at - .02); if (idx < 0) idx = Tune.score.length; feed(); clearInterval(timer); timer = setInterval(feed, 90) }
  async function start() {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) { hint.textContent = '這個瀏覽器沒辦法播放，換一個再試。'; return } try { ac = new C({ sampleRate: 44100 }) } catch { ac = new C } rig = Tune.rig(ac); rig.set(level, true); rig.out.gain.value = gain(vol)
      // 左右聲道各接一支表
      const sp = ac.createChannelSplitter(2); rig.out.connect(sp); tap = [0, 1].map(c => { const a = ac.createAnalyser(); a.fftSize = 1024; sp.connect(a, c); return a }); wave = new Float32Array(1024) }
    await ac.resume(); if (at >= LEN - .3) at = 0; on = true; begin(); pp.classList.add('on'); pp.setAttribute('aria-label', '暫停'); document.body.classList.add('live'); wake()
  }
  function stop(t) { at = t ?? now(); on = false; clearInterval(timer); mute(); pp.classList.remove('on'); pp.setAttribute('aria-label', '播放'); document.body.classList.remove('live'); show(at); wake() }
  pp.addEventListener('click', () => on ? stop() : start())
  seek.max = LEN.toFixed(1); seek.addEventListener('pointerdown', () => seek.dragging = true); addEventListener('pointerup', () => seek.dragging = false)
  seek.addEventListener('input', () => { at = +seek.value; show(at); if (on) begin() })
  // 低音開關：點哪一檔就到哪一檔，也可以按著滑過去
  const ORDER = ['light', 'mid', 'deep'], radio = $$('[name=b]')
  function bass(k) { if (k === level) return; level = k; sw.dataset.v = k; radio.forEach(i => i.checked = i.value === k); rig?.set(k); navigator.vibrate?.(8); wake() }
  radio.forEach(i => i.addEventListener('change', () => bass(i.value)))
  const slide = e => { const r = sw.getBoundingClientRect(); bass(ORDER[Math.max(0, Math.min(2, Math.floor((e.clientX - r.left) / r.width * 3)))]) }
  sw.addEventListener('pointerdown', e => { if (!e.button) { sw.down = true; slide(e) } }); sw.addEventListener('pointermove', e => { if (sw.down && (e.buttons || e.pointerType !== 'mouse')) slide(e) })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => sw.down = false)
  // 音量旋鈕：抓著轉，或用方向鍵
  kn.insertAdjacentHTML('beforeend', Array.from({ length: 11 }, (_, i) => `<b${i % 5 ? '' : ' class="e"'} style="--a:${i * 27 - 135}deg"></b>`).join(''))
  function turn(v) { vol = Math.max(0, Math.min(10, v)); kn.style.setProperty('--r', vol * 27 - 135 + 'deg'); kn.setAttribute('aria-valuenow', Math.round(vol * 10) / 10); kn.setAttribute('aria-valuetext', `${Math.round(vol)}，最大 10`); if (rig) rig.out.gain.setTargetAtTime(gain(vol), ac.currentTime, .03) }
  const ang = e => { const r = kn.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI }
  kn.addEventListener('pointerdown', e => { if (e.button) return; kn.setPointerCapture(e.pointerId); kn.a = ang(e); kn.focus({ preventScroll: true }) })
  kn.addEventListener('pointermove', e => { if (kn.a == null) return; const a = ang(e); let d = a - kn.a; if (d > 180) d -= 360; if (d < -180) d += 360; kn.a = a; turn(vol + d / 27) })
  for (const n of ['pointerup', 'pointercancel']) kn.addEventListener(n, () => kn.a = null)
  kn.addEventListener('keydown', e => { const d = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5, PageUp: 2, PageDown: -2, Home: -10, End: 10 }[e.key]; if (d) { e.preventDefault(); turn(Math.round((vol + d) * 2) / 2) } })
  turn(vol)
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) stop() })
  const redraw = () => { paintPlot(); paintVU() }; new ResizeObserver(redraw).observe(cv); new ResizeObserver(redraw).observe(vu); document.fonts?.ready.then(redraw)
  show(0); $('[name=b][value=mid]').checked = true
  window.__tune = () => ({ on, at: now(), level, vol, state: ac?.state, lv: lv.map(v => +v.toFixed(1)), hold: hold.map(v => +v.toFixed(1)), peak: bars.length && Math.max(...bars), low: bars.slice(0, 20).reduce((a, b) => a + b, 0) }) }
