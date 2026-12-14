(() => {
  const $ = (s, r = document) => r.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)')
  const DIALS = [{ id: 'blue', n: '深藍', c: '38.1', d: '拋光鋼指針', p: 0 }, { id: 'coal', n: '煤黑', c: '38.2', d: '拋光鋼指針', p: 0 }, { id: 'silver', n: '銀白', c: '38.3', d: '藍鋼指針', p: 0 }]
  const STRAPS = [{ id: 'black', n: '黑色小牛皮', c: 'L1', d: '白色車線，針扣', p: 0 }, { id: 'brown', n: '棕色小牛皮', c: 'L2', d: '白色車線，針扣', p: 0 }, { id: 'mesh', n: '編織鋼帶', c: 'M1', d: '米蘭編織，滑扣', p: 5800 }]
  const BASE = 62800, WEEK = '日一二三四五六'
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('hengshi.' + k)) } catch { return null } }, set(k, v) { try { v == null ? localStorage.removeItem('hengshi.' + k) : localStorage.setItem('hengshi.' + k, JSON.stringify(v)) } catch { } } }
  const of = (l, id) => l.find(x => x.id === id) || l[0], money = n => n.toLocaleString('en-US')
  const saved = store.get('pick') || {}, pick = { dial: of(DIALS, saved.dial).id, strap: of(STRAPS, saved.strap).id }
  const cost = p => BASE + of(DIALS, p.dial).p + of(STRAPS, p.strap).p, label = p => `${of(DIALS, p.dial).n}錶盤，${of(STRAPS, p.strap).n}`
  const ref = p => `HS ${of(DIALS, p.dial).c} ${of(STRAPS, p.strap).c}`, brief = p => `${of(DIALS, p.dial).n}，${of(STRAPS, p.strap).n}`

  // 一支錶：照片疊錶盤，再疊指針
  const kite = (w, v, l, t) => [`M0 ${-l}L${w} ${-v}L0 ${t}Z`, `M0 ${-l}L${-w} ${-v}L0 ${t}Z`]
  const svg = (cls, body) => `<svg class="${cls}" viewBox="-.9 -.9 1.8 1.8" aria-hidden="true">${body}</svg>`
  const face = { h: kite(.046, .10, .50, .085), m: kite(.038, .12, .765, .10) }, secD = 'M-.0034-.81H.0034L.0066.23H-.0066Z'
  function build(host, lazy) {
    const l = lazy ? ' loading="lazy"' : ''
    host.innerHTML = `<div class="watch" role="img">${STRAPS.map(s => `<img data-strap="${s.id}" src="img/strap-${s.id}.webp" width="1500" height="1800" alt=""${l}>`).join('')}<div class="face">${DIALS.map(d => `<img data-dial="${d.id}" src="img/dial-${d.id}.webp" width="1000" height="1000" alt=""${l}>`).join('')}${svg('sh h', `<path d="${face.h.join('')}"/>`)}${svg('sh m', `<path d="${face.m.join('')}"/>`)}${svg('h', `<path d="${face.h[0]}"/><path d="${face.h[1]}"/>`)}${svg('m', `<path d="${face.m[0]}"/><path d="${face.m[1]}"/>`)}${svg('sh s', `<path d="${secD}"/>`)}${svg('s', `<path d="${secD}" fill="#d9dadb"/>`)}${svg('cap', '<circle r=".031" fill="#33363a"/><circle r=".029" fill="url(#capg)"/><defs><linearGradient id="capg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6e6e6"/><stop offset=".5" stop-color="#8a8c8f"/><stop offset="1" stop-color="#2d2f31"/></linearGradient></defs>')}</div></div>`
    const w = host.firstElementChild, q = s => w.querySelector(s)
    return { w, sh: ['h', 'm', 's'].map(k => q('.sh.' + k)), hd: ['h', 'm', 's'].map(k => q(`svg.${k}:not(.sh)`)), now: [] }
  }
  // 指針兩個斜面各自對著燈的角度亮或暗
  const lit = a => { const c = (d, p) => Math.max(0, Math.cos((a - d) * Math.PI / 180)) ** p; return 48 + 200 * c(-40, 5) + 120 * c(84, 9) + 70 * c(-100, 9) }
  const grey = v => { v = Math.min(240, v) | 0; return `rgb(${v},${v},${Math.min(245, v + 2)})` }
  const steel = v => { v = Math.min(240, v); return `rgb(${6 + v * .13 | 0},${16 + v * .24 | 0},${44 + v * .56 | 0})` }
  function setTime(u, h, m, s) {
    const a = [(h % 12) * 30 + m / 2, m * 6 + s / 10, s * 6]
    a.forEach((d, i) => {
      if (u.now[i] !== undefined && Math.abs(u.now[i] - d) < .02) return
      u.now[i] = d; u.hd[i].style.transform = `rotate(${d}deg)`
      const o = [.9, 1.3, 1.6][i]; u.sh[i].style.transform = `translate(${o * .55}%,${o}%) rotate(${d}deg)`
      if (i < 2) { const [r, l] = u.hd[i].children; const ink = u.blue ? steel : grey; r.setAttribute('fill', ink(lit(d + 90))); l.setAttribute('fill', ink(lit(d - 90) * .78)) }
    })
  }
  function dress(u, p) { u.blue = p.dial === 'silver'; u.now = []; u.hd[2].firstElementChild.setAttribute('fill', u.blue ? '#2d4b9c' : '#d9dadb'); u.w.querySelectorAll('[data-strap]').forEach(i => i.classList.toggle('on', i.dataset.strap === p.strap)); u.w.querySelectorAll('[data-dial]').forEach(i => i.classList.toggle('on', i.dataset.dial === p.dial)); u.w.setAttribute('aria-label', `衡時三八，${label(p)}`) }

  const top = build($('#heroPlate')), main = build($('#stage'), true), side = build($('#visitPhoto'), true), units = [top, main, side]
  let held = null
  const live = new Set(), seen = new IntersectionObserver(es => es.forEach(e => live[e.isIntersecting ? 'add' : 'delete'](units.find(u => u.w === e.target))))
  units.forEach(u => seen.observe(u.w))
  const now = () => { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds() + (still.matches ? 0 : d.getMilliseconds() / 1000)] }
  // 線圖上的指針跟照片走同一個時間
  const pen = ['#dh', '#dm', '#ds'].map(q => $(q)), penNow = []
  function sketch(h, m, s) { [(h % 12) * 30 + m / 2, m * 6 + s / 10, s * 6].forEach((d, i) => { if (penNow[i] !== undefined && Math.abs(penNow[i] - d) < .02) return; penNow[i] = d; pen[i].setAttribute('transform', `rotate(${d.toFixed(2)})`) }) }
  const paint = u => { if (u === side && held) return setTime(u, held[0], held[1], 0); const t = now(); setTime(u, ...t); if (u === top) sketch(...t) }
  units.forEach(paint);
  (function tick() { live.forEach(paint); requestAnimationFrame(tick) })()

  // 選錶
  const radio = (name, l, kind) => l.map(x => `<label class="row"><input type="radio" name="${name}" value="${x.id}"${pick[name] === x.id ? ' checked' : ''} aria-label="${x.c} ${x.n}${x.p ? `，加 ${money(x.p)} 元` : ''}"><i class="dot"></i><span class="code">${x.c}</span><img src="img/${kind}-${x.id}-s.webp" width="160" height="160" alt="" loading="lazy"><span class="nm"><b>${x.n}</b>${x.d ? `<small>${x.d}</small>` : ''}</span><span class="pr">${x.p ? `加 ${money(x.p)}` : ''}</span></label>`).join('')
  $('#dialOpts').innerHTML = radio('dial', DIALS, 'dial'); $('#strapOpts').innerHTML = radio('strap', STRAPS, 'strap')
  const tag = (k, p) => { $(`#${k}Ref`).textContent = ref(p); $(`#${k}Cap`).textContent = brief(p) }
  function sync() { dress(top, pick); dress(main, pick); tag('hero', pick); tag('stage', pick); if (!held) { dress(side, pick); tag('visit', pick) } $('#heroNo').textContent = of(DIALS, pick.dial).c.slice(-1); $('#heroPrice').textContent = money(cost(pick)); $('#orderRef').textContent = ref(pick); $('#dialName').textContent = of(DIALS, pick.dial).n; $('#strapName').textContent = of(STRAPS, pick.strap).n; $('#price').textContent = money(cost(pick)); $('#bookItem').textContent = `會先幫你備好${label(pick)}。` }
  $('#picker').addEventListener('change', e => { pick[e.target.name] = e.target.value; store.set('pick', pick); sync() })
  $('#picker').addEventListener('submit', e => e.preventDefault())

  // 預約
  const TIMES = ['11:00', '12:30', '14:00', '15:30', '17:00', '18:30'], pad = n => String(n).padStart(2, '0')
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, day = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
  const at = (k, t) => { const d = day(k), [h, m] = t.split(':').map(Number); d.setHours(h, m); return d }
  const open = (k, t) => at(k, t) - Date.now() > 36e5, long = k => { const d = day(k); return `${d.getMonth() + 1} 月 ${d.getDate()} 日 星期${WEEK[d.getDay()]}` }
  const sel = { day: '', time: '' }
  function days() {
    const t = new Date(); t.setHours(0, 0, 0, 0)
    $('#days').innerHTML = Array.from({ length: 14 }, (_, i) => { const d = new Date(t); d.setDate(t.getDate() + i); const k = key(d), off = d.getDay() === 1 || !TIMES.some(x => open(k, x)); return `<label class="day"><input type="radio" name="day" value="${k}"${off ? ' disabled' : ''}${sel.day === k ? ' checked' : ''} aria-label="${long(k)}${off ? '，不開放' : ''}"><small>${WEEK[d.getDay()]}</small><b>${d.getDate()}</b></label>` }).join('')
  }
  function times() { if (sel.day && sel.time && !open(sel.day, sel.time)) sel.time = ''; $('#times').innerHTML = TIMES.map(t => `<label class="time"><input type="radio" name="time" value="${t}"${sel.day && !open(sel.day, t) ? ' disabled' : ''}${sel.time === t ? ' checked' : ''}><span>${t}</span></label>`).join('') }
  const err = (k, m = '') => { $('#e-' + k).textContent = m; return !m }
  const say = t => { const [h, m] = t.split(':').map(Number); return `${h < 12 ? '上午' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上'} ${t}` }
  $('#book').addEventListener('change', e => { const { name, value } = e.target; if (name === 'day') { sel.day = value; $('#dayName').textContent = long(value); times(); err('day') } if (name === 'time') { sel.time = value; err('time') } })
  $('#who').addEventListener('input', e => { if (e.target.value.trim()) { err('who'); e.target.removeAttribute('aria-invalid') } })
  $('#book').addEventListener('submit', e => {
    e.preventDefault(); const who = $('#who').value.trim()
    const a = err('day', sel.day ? '' : '還沒選日期，點一個有開放的日子。'), late = sel.day && sel.time && !open(sel.day, sel.time), b = err('time', late ? '這個時段剛剛過了，換一個晚一點的。' : sel.time ? '' : '還沒選時段，點一個你方便的時間。'), c = err('who', who ? '' : '留個稱呼，到店時我們才知道是你。')
    if (late) times(); c ? $('#who').removeAttribute('aria-invalid') : $('#who').setAttribute('aria-invalid', 'true')
    if (!(a && b && c)) { const t = !a ? $('#days input:not(:disabled)') : !b ? $('#times input:not(:disabled)') : $('#who'); t.focus({ preventScroll: true }); t.closest('fieldset,.field').scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); return }
    const v = { day: sel.day, time: sel.time, who, ...pick }; store.set('visit', v); finish(v, true)
  })
  function finish(v, go) {
    held = v.time.split(':').map(Number); dress(side, v); tag('visit', v); paint(side)
    $('#book').hidden = true; $('#done').hidden = false
    $('#h-done').textContent = `${v.who}，到時候見。`; $('#d-when').textContent = `${long(v.day)} ${say(v.time)}`; $('#d-ref').textContent = ref(v); $('#d-what').textContent = label(v); $('#d-price').textContent = `NT$ ${money(cost(v))}`
    if (go) { $('#visit').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' }); $('#done').focus({ preventScroll: true }) }
  }
  $('#again').addEventListener('click', () => { const v = store.get('visit') || {}; store.set('visit', null); held = null; if (v.day && day(v.day) >= new Date().setHours(0, 0, 0, 0)) { sel.day = v.day; sel.time = v.time || '' } $('#who').value = v.who || $('#who').value; $('#done').hidden = true; $('#book').hidden = false; days(); times(); $('#dayName').textContent = sel.day ? long(sel.day) : ''; sync(); ($('#days input:checked') || $('#days input:not(:disabled)')).focus({ preventScroll: true }) })
  $('#ics').addEventListener('click', () => {
    const v = store.get('visit') || { ...sel, ...pick }, s = at(v.day, v.time), f = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
    const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//hengshi//visit//ZH', 'BEGIN:VEVENT', `UID:${f(s)}@hengshi`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(new Date(+s + 24e5))}`, 'SUMMARY:衡時 到店試戴', 'LOCATION:衡時 台北門市', `DESCRIPTION:${ref(v)} ${label(v)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.download = '衡時試戴.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  })
  days(); times(); sync()
  const v = store.get('visit'); if (v && v.day && v.time && at(v.day, v.time) > Date.now() - 36e5) finish(v); else if (v) store.set('visit', null)

  // 線圖進到畫面才落筆
  const draws = document.querySelectorAll('.draw'), ink = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ink.unobserve(e.target) } }), { threshold: .3 })
  draws.forEach(d => ink.observe(d))

  // 捲動：頁首的線、錶盤上的光慢慢移過去
  const bar = $('#bar'), sun = $('#sun'), suns = [...sun.querySelectorAll('img')], ease = t => t * t * (3 - 2 * t)
  let due = false
  function onScroll() {
    due = false; const H = innerHeight; bar.classList.toggle('on', scrollY > 8)
    if (still.matches) return
    const r = sun.getBoundingClientRect(); if (r.bottom < -H || r.top > H * 2) return
    const t = Math.min(1, Math.max(0, (H * .72 - r.top) / (H * .12 + r.height))) * (suns.length - 1)
    suns.forEach((im, i) => { if (i) im.style.opacity = ease(Math.min(1, Math.max(0, t - i + 1))) })
  }
  const ask = () => { if (!due) { due = true; requestAnimationFrame(onScroll) } }
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); onScroll()
})()
