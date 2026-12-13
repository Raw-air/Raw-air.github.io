(() => {
  const $ = id => document.getElementById(id), NUM = '一二三四五六七八', WEEK = '日一二三四五六'
  const TIMES = ['17:30', '20:30'], FEE = 3200, MAX = 4, DIET = ['牛肉', '豬肉', '蝦蟹', '貝類', '生食', '堅果', '蛋', '奶', '酒']
  const book = $('book'), stage = $('stage'), room = $('room'), still = matchMedia('(prefers-reduced-motion: reduce)')
  const load = (s, k) => { try { return JSON.parse(s.getItem(k)) } catch { return null } }, save = (s, k, v) => { try { v ? s.setItem(k, JSON.stringify(v)) : s.removeItem(k) } catch { } }

  /* ---- 日期：明天起的十四個營業日 ---- */
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const days = []
  for (let d = new Date(), i = 0; days.length < 14; i++) { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1 + i); if (t.getDay() !== 1 && t.getDay() !== 2) days.push(t) }
  const dayOf = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
  const say = k => { const d = dayOf(k); return `${d.getMonth() + 1} 月 ${d.getDate()} 日，週${WEEK[d.getDay()]}` }

  /* ---- 哪些位子已經被訂走：由日期和場次算出來，重開都一樣 ---- */
  function taken(k, t) {
    let h = 2166136261; for (const c of k + t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
    const r = () => { h = h + 0x6D2B79F5 | 0; let x = Math.imul(h ^ h >>> 15, 1 | h); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296 }
    r(); r()
    const busy = [5, 6].includes(dayOf(k).getDay()), s = new Set(), q = r()
    const n = busy ? (q < .3 ? 8 : q < .65 ? 6 : 4) : q < .1 ? 8 : q < .45 ? 4 : 2
    while (s.size < n) { const a = Math.floor(r() * 8); s.add(a); if (a < 7 && s.size < n && r() < .75) s.add(a + 1) } // 多半是兩個人一起來
    return s
  }

  let done = load(localStorage, 'baxi-booking')
  if (done && (!done.k || done.k < key(new Date()))) { done = null; save(localStorage, 'baxi-booking') }
  const draft = load(sessionStorage, 'baxi-draft') || {}
  const st = { k: days.some(d => key(d) === draft.k) ? draft.k : '', t: TIMES.includes(draft.t) ? draft.t : '', seats: [], diet: draft.diet || [], name: draft.name || '', tel: draft.tel || '', note: draft.note || '', step: 'seat' }
  const left = (k, t) => 8 - taken(k, t).size
  if (!st.k) { const d = days.find(d => left(key(d), TIMES[0]) >= 4 && left(key(d), TIMES[0]) < 8) || days[0]; st.k = key(d); st.t = TIMES[0] }
  st.t ||= TIMES[0]
  st.seats = (draft.seats || []).filter(i => i >= 0 && i < 8 && !taken(st.k, st.t).has(i)).slice(0, MAX)
  const keep = () => save(sessionStorage, 'baxi-draft', { k: st.k, t: st.t, seats: st.seats, diet: st.diet, name: st.name, tel: st.tel, note: st.note })

  const list = a => a.map(i => `第${NUM[i]}席`).join('、'), money = n => (n * FEE).toLocaleString('en-US')

  /* ---- 照片上的座標（照片縮成 1600 寬） ---- */
  const ROOM = /*ROOM*/{ x0: 271.4, dx: 151, top: 392, bottom: 778, label: 748, lamps: [[38.7, 250.0, 712.7, 618.0], [117.3, 250.0, 784.7, 616.7], [232.0, 250.0, 821.3, 618.7], [244.0, 250.0, 960.0, 626.7], [395.3, 250.0, 956.7, 620.7], [546.0, 250.0, 822.7, 620.0], [697.3, 250.0, 783.3, 628.0], [854.7, 250.0, 707.3, 624.7]] }/**/
  const sx = i => ROOM.x0 + ROOM.dx * i
  $('lamps').innerHTML = ROOM.lamps.map((l, i) => `<img class="lamp" src="img/lamp-${i + 1}.webp" alt="" style="left:${l[0]}px;top:${l[1]}px;width:${l[2]}px;height:${l[3]}px">`).join('')
  $('seats').innerHTML = [...NUM].map((c, i) => `<button class="seat" type="button" data-i="${i}" style="left:${sx(i) - ROOM.dx / 2}px;top:${ROOM.top}px;width:${ROOM.dx}px;height:${ROOM.bottom - ROOM.top}px"><b style="left:50%;top:${ROOM.label - ROOM.top}px"></b></button>`).join('')
  const lamps = [...document.querySelectorAll('.lamp')], seats = [...document.querySelectorAll('.seat')]

  function layout(now) {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return
    const turn = st.step === 'seat' && innerWidth < 640; let s, r = 0, cx = 800, cy = ROOM.cy || 520, px = w / 2, py = h / 2
    if (turn) { r = 90; s = Math.max(h / (ROOM.dx * 8 + 60), w / 1000); cy = 552 }
    else if (st.step === 'seat') {
      const all = w / (ROOM.dx * 8 + (w > 1100 ? 150 : 60)), cover = Math.max(w / 1600, h / 1000); s = Math.min(all, cover)
      const a = $('pick').offsetHeight, b = h - $('sum').offsetHeight + 14; s = Math.min(s, Math.max(.5, (b - a) / 430)); py = Math.max(h * .53, a + (b - a) / 2 + 10); py = Math.min(py, b - (766 - cy) * s); if (s * 1000 > h) py = Math.min(Math.max(py, h - (1000 - cy) * s), cy * s)
    } else {
      const a = (done && st.step === 'done' ? done : st).seats, lo = Math.min(...a), hi = Math.max(...a); cx = (sx(lo) + sx(hi)) / 2; cy = (ROOM.top + ROOM.bottom) / 2 - 40
      s = Math.min(w / ((hi - lo + 1) * ROOM.dx + 190), innerWidth < 900 ? h / 420 : 2.1, 2.1); s = Math.max(s, Math.min(h / 1000, w / 900))
    }
    const a = r * Math.PI / 180, c = Math.cos(a), n = Math.sin(a)
    if (now || turn) { room.classList.add('now'); clearTimeout(layout.t); layout.t = setTimeout(() => room.classList.remove('now'), 60) }
    room.style.transform = `translate(${px - (c * cx - n * cy) * s}px,${py - (n * cx + c * cy) * s}px) rotate(${r}deg) scale(${s})`
    room.style.setProperty('--s', s); room.style.setProperty('--r', r)
  }

  /* ---- 選日期、場次 ---- */
  let month = -1
  $('dates').innerHTML = days.map(d => { const m = d.getMonth(), show = m !== month; month = m; return `<label><input type="radio" name="date" value="${key(d)}" aria-label="${say(key(d))}"><i>${show ? `${m + 1} 月` : ''}</i><span class="n">${d.getDate()}</span><small>${WEEK[d.getDay()]}</small></label>` }).join('')
  $('times').innerHTML = TIMES.map(t => `<label><input type="radio" name="time" value="${t}"><span class="n">${t}</span><small></small></label>`).join('')
  $('diet').innerHTML = DIET.map(d => `<label><input type="checkbox" name="diet" value="${d}">${d}</label>`).join('')

  let msg = ''
  function paint() {
    const view = st.step === 'done' && done ? done : st, off = taken(view.k, view.t)
    document.querySelectorAll('[name=date]').forEach(e => e.checked = e.value === st.k)
    document.querySelectorAll('[name=time]').forEach(e => { e.checked = e.value === st.t; const n = left(st.k, e.value); e.parentNode.querySelector('small').textContent = n ? `剩 ${n} 席` : '客滿'; e.setAttribute('aria-label', `${e.value}，${n ? `剩 ${n} 席` : '客滿'}`) })
    seats.forEach((b, i) => {
      const gone = off.has(i), on = view.seats.includes(i)
      b.setAttribute('aria-disabled', gone); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `第${NUM[i]}席${gone ? '，已訂走' : ''}`); b.querySelector('b').textContent = gone ? '已訂' : NUM[i]
      lamps[i]?.classList.toggle('on', on); lamps[i]?.classList.toggle('free', !gone)
    })
    const n = st.seats.length, full = off.size === 8, other = TIMES.find(t => t !== st.t), o = left(st.k, other), p = $('sum-t')
    if (full && st.step === 'seat') p.innerHTML = o ? `這一場客滿了。<button class="link" type="button" id="swap">看 <span class="n">${other}</span>，還有 ${o} 席</button>` : '這一天兩場都客滿了，請換一天。'
    else p.innerHTML = msg ? msg : n ? `${list(st.seats)}<br>共 <span class="n">${money(n)}</span> 元，到店付款` : '還沒選座位'
    $('swap')?.addEventListener('click', () => { st.t = other; st.seats = []; msg = ''; keep(); paint() })
    $('next').setAttribute('aria-disabled', !n)
    $('form-when').innerHTML = `<span>${say(st.k)} <span class="n">${st.t}</span>，</span><span>${st.seats.map(i => `第${NUM[i]}席`).join('、</span><span>')}</span>`
    if (done) {
      $('c-date').textContent = say(done.k); $('c-time').textContent = done.t; $('c-seat').textContent = list(done.seats)
      $('c-row').innerHTML = [...NUM].map((_, i) => `<i class="${done.seats.includes(i) ? 'on' : ''}"></i>`).join('')
      $('c-name').textContent = done.name; $('c-diet').textContent = [...done.diet, done.note].filter(Boolean).join('、') || '沒有忌口'; $('c-fee').innerHTML = `<span class="n">${money(done.seats.length)}</span> 元`
    }
  }
  $('pick').addEventListener('change', e => {
    if (e.target.name === 'date') st.k = e.target.value; else st.t = e.target.value
    const off = taken(st.k, st.t), lost = st.seats.filter(i => off.has(i)); st.seats = st.seats.filter(i => !off.has(i))
    msg = lost.length && off.size < 8 ? `${list(lost)}這一場已經訂走，請再選。` : ''; keep(); paint()
  })
  $('seats').addEventListener('click', e => {
    const b = e.target.closest('.seat'); if (!b) return; const i = +b.dataset.i; msg = ''
    if (b.getAttribute('aria-disabled') === 'true') msg = `第${NUM[i]}席已經訂走了。`
    else if (st.seats.includes(i)) st.seats = st.seats.filter(x => x !== i)
    else if (st.seats.length >= MAX) msg = '一次最多訂四席，要換的話先點掉一席。'
    else st.seats = [...st.seats, i].sort((a, b) => a - b)
    keep(); paint()
  })
  const near = (e, on) => { const b = e.target.closest?.('.seat'); if (b && b.getAttribute('aria-disabled') !== 'true') lamps[b.dataset.i]?.classList.toggle('near', on) }
  if (matchMedia('(hover:hover)').matches) { $('seats').addEventListener('pointerover', e => near(e, true)); $('seats').addEventListener('pointerout', e => near(e, false)) }
  $('seats').addEventListener('focusin', e => e.target.matches(':focus-visible') && near(e, true)); $('seats').addEventListener('focusout', e => near(e, false))
  $('seats').addEventListener('keydown', e => { // 左右鍵在座位間走
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = seats.indexOf(document.activeElement); if (!d || i < 0) return; e.preventDefault(); seats[(i + d + 8) % 8].focus()
  })

  /* ---- 換步驟 ---- */
  function go(step, focus) {
    st.step = step; book.dataset.step = step; paint(); layout()
    book.scrollIntoView({ block: 'start', behavior: 'auto' }); focus?.focus({ preventScroll: true })
  }
  $('next').addEventListener('click', () => {
    if (!st.seats.length) { msg = left(st.k, st.t) ? '先在照片上點一個位子。' : ''; return paint() }
    msg = ''; go('form', $('form-h'))
  })
  $('back').addEventListener('click', () => go('seat', $('pick-h')))

  /* ---- 資料 ---- */
  const form = $('form')
  for (const k of ['name', 'tel', 'note']) { $(k).value = st[k]; $(k).addEventListener('input', () => { st[k] = $(k).value; keep(); if ($(k + '-e')?.textContent) check(k) }) }
  document.querySelectorAll('[name=diet]').forEach(e => { e.checked = st.diet.includes(e.value); e.addEventListener('change', () => { st.diet = DIET.filter(d => document.querySelector(`[name=diet][value="${d}"]`).checked); keep() }) })
  const tel = v => v.replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[\s\-－()（）]/g, '').replace(/^\+?886/, '0')
  function check(k) {
    let m = ''
    if (k === 'name' && !st.name.trim()) m = '請留個稱呼，帶位時會用到。'
    if (k === 'tel') { const t = tel(st.tel); m = !t ? '請留手機，有變動時聯絡您。' : /\D/.test(t) ? '手機只能填數字。' : !t.startsWith('09') ? '手機要從 09 開始。' : t.length !== 10 ? `手機要十碼，現在是 ${t.length} 碼。` : '' }
    $(k + '-e').textContent = m; $(k).setAttribute('aria-invalid', !!m); return !m
  }
  for (const k of ['name', 'tel']) $(k).addEventListener('blur', () => st[k] && check(k))
  form.addEventListener('submit', e => {
    e.preventDefault(); const a = check('name'), b = check('tel'); if (!a || !b) return $(a ? 'tel' : 'name').focus()
    done = { k: st.k, t: st.t, seats: st.seats, diet: st.diet, note: st.note.trim(), name: st.name.trim(), tel: tel(st.tel) }
    save(localStorage, 'baxi-booking', done); go('done', $('card'))
  })

  /* ---- 訂位卡 ---- */
  $('ics').addEventListener('click', () => {
    const [h, m] = done.t.split(':').map(Number), d = dayOf(done.k), p = n => String(n).padStart(2, '0'), f = x => `${x.getFullYear()}${p(x.getMonth() + 1)}${p(x.getDate())}T${p(x.getHours())}${p(x.getMinutes())}00`
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m), b = new Date(+a + 9e6), esc = s => s.replace(/[\;,]/g, '\\$&')
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//baxi//booking//ZH', 'BEGIN:VEVENT', `UID:${done.k}-${done.t.replace(':', '')}-${done.seats.join('')}@baxi`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(a)}`, `DTEND:${f(b)}`, 'SUMMARY:八席', `DESCRIPTION:${esc(list(done.seats) + '，' + done.name)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); l.download = `八席-${done.k}.ics`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 4000)
  })
  const ask = on => { $('ask').hidden = !on; $('done-end').hidden = on; (on ? $('cancel-n') : $('cancel')).focus({ preventScroll: true }) }
  $('cancel').addEventListener('click', () => ask(true)); $('cancel-n').addEventListener('click', () => ask(false))
  $('cancel-y').addEventListener('click', () => { ask(false); done = null; save(localStorage, 'baxi-booking'); st.seats = []; msg = '已經取消，位子放出來了。'; keep(); go('seat', $('pick-h')) })

  /* ---- 捲動：封面慢慢推近 ---- */
  const photo = document.querySelector('.cover'), head = $('head'); let tick = 0
  function scroll() {
    tick = 0; const y = scrollY, H = innerHeight, p = Math.min(1, Math.max(0, y / H))
    photo.style.setProperty('--p', still.matches ? 0 : p.toFixed(4)); photo.style.setProperty('--q', Math.min(1, p / .62).toFixed(4)); photo.style.setProperty('--t', Math.min(1, p / .34).toFixed(4)); photo.classList.toggle('off', p > .34)
    $('sum').classList.toggle('wait', innerWidth < 640 && stage.getBoundingClientRect().top > H - 190)
    const b = book.getBoundingClientRect(); head.hidden = y < H * .6 || (b.top < H * .5 && b.bottom > 80)
  }
  addEventListener('scroll', () => { tick ||= requestAnimationFrame(scroll) }, { passive: true })
  new ResizeObserver(() => layout(true)).observe(stage); addEventListener('resize', () => { layout(true); scroll() })
  document.fonts?.ready.then(() => layout(true))

  if (done) { st.step = 'done'; book.dataset.step = 'done' }
  paint(); layout(true); scroll()
  const c = document.querySelector('[name=date]:checked'); if (c) $('dates').scrollLeft = c.parentNode.offsetLeft - $('dates').offsetLeft - 60
})()
