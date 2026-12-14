import { UNITS, facts, draw, fmt } from './plans.js'
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const f3 = n => +n.toFixed(3), pad = n => String(n).padStart(2, '0')
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set: (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k) } catch { } } }

/* —— 光線：五張同機位照片，相鄰兩張交疊 —— */
const KEY = [['dawn', 340], ['noon', 720], ['dim', 1010], ['dusk', 1075], ['night', 1170]], pics = KEY.map(k => $(`#sky [data-t=${k[0]}]`)), hour = $('#hour')
const loadSky = () => { for (const p of pics) if (p.dataset.src) { p.decoding = 'async'; p.src = p.dataset.src; delete p.dataset.src } }
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { loadSky(); o.disconnect() } }, { rootMargin: '900px' }).observe($('#sky'))
const span = m => m < 420 ? '清晨' : m < 660 ? '上午' : m < 800 ? '正午' : m < 1005 ? '午後' : m < 1120 ? '黃昏' : '入夜'
const lo = +hour.min, hi = +hour.max, at = m => (m - lo) / (hi - lo) * 100, stops = $$('#stops button')
function paint(m) {
  const i = Math.max(0, Math.min(KEY.length - 2, KEY.filter(k => k[1] <= m).length - 1)), a = KEY[i][1], b = KEY[i + 1][1], x = Math.min(1, Math.max(0, (m - a) / (b - a))), f = x * x * (3 - 2 * x)
  pics.forEach((p, k) => { p.style.opacity = k === i ? 1 : k === i + 1 ? f : 0 })
  const h = Math.floor(m / 60), n = Math.floor(m % 60); $('#now b').textContent = `${pad(h)}:${pad(n)}`; $('#now span').textContent = span(m); hour.setAttribute('aria-valuetext', `${span(m)} ${h} 點 ${n} 分`)
  for (const s of stops) s.classList.toggle('on', Math.abs(s.dataset.m - m) < 12)
}
$('#ticks').innerHTML = Array.from({ length: 56 }, (_, i) => 345 + i * 15).filter(m => m <= hi).map(m => `<i${m % 60 ? '' : ' class="h"'} style="left:${at(m).toFixed(3)}%"></i>`).join('')
let run = 0
function glide(to) {
  cancelAnimationFrame(run); loadSky(); const from = +hour.value, t0 = performance.now(), T = calm ? 1 : 900 + Math.abs(to - from) * 2.6
  const step = t => { const x = Math.min(1, Math.max(0, (t - t0) / T)), e = x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2; hour.value = from + (to - from) * e; paint(+hour.value); if (x < 1) run = requestAnimationFrame(step) }
  run = requestAnimationFrame(step)
}
for (const s of stops) { s.style.left = at(+s.dataset.m) + '%'; s.addEventListener('click', () => glide(+s.dataset.m)) }
hour.addEventListener('input', () => { cancelAnimationFrame(run); loadSky(); paint(+hour.value) })
hour.addEventListener('keydown', e => { const d = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key]; if (d) { e.preventDefault(); hour.value = +hour.value + d; hour.dispatchEvent(new Event('input')) } })
paint(+hour.value)

/* —— 立面：四戶就是四個選項。尺寸和平面圖同一套座標 —— */
const ids = ['2w', '2e', '1w', '1e'], BOX = { '2w': [-11.95, 4.25, 10.35, 2.3], '2e': [-1.48, 4.25, 10.23, 2.3], '1w': [-10.35, .45, 9.15, 2.85], '1e': [1.9, .45, 8.45, 2.85] }
const muls = { '2w': [-10.1, -8.25, -3.96], '2e': [.57, 2.61, 4.66, 6.7], '1w': [-8.06, -5.78, -3.49], '1e': [4.01, 6.12, 8.24] }
const Y = v => +(7 - v).toFixed(3), R = (x, b, w, h, c) => `<rect class="${c}" x="${x}" y="${Y(b + h)}" width="${w}" height="${h}"/>`, V = (x, a, b, c) => `<path class="${c}" d="M${x} ${Y(a)}V${Y(b)}"/>`
$('#elev').innerHTML = `<svg viewBox="-15 0 32.8 7.1" role="radiogroup" aria-label="選擇戶別">${ids.map(id => { const [a, b, w, h] = BOX[id]; return `<g class="u" role="radio" tabindex="-1" data-id="${id}" aria-checked="false" aria-label="${UNITS[id].name}，${fmt(facts(id).inside)} 坪">${R(a, b, w, h, 'hit')}${muls[id].map(x => V(x, b, b + h, 'hl')).join('')}${R(a + .2, b + .2, w - .4, h - .4, 'ring')}</g>` }).join('')}
${R(-14.9, 6.55, 26.5, .31, 'slab')}<path class="ln" d="M-12.2 ${Y(4.25)}H9V${Y(3.3)}H-12.2Z"/><path class="hl" d="M-12.2 ${Y(4.58)}H9"/>${V(-12.2, 4.25, 6.55, 'ln')}${V(9, 4.25, 6.55, 'ln')}${V(-1.6, 4.25, 6.55, 'ln')}${V(-6.3, 4.25, 6.55, 'ln')}${V(-10.5, .45, 3.3, 'ln')}${V(10.5, .45, 3.3, 'ln')}${V(-1.2, .45, 3.3, 'ln')}${V(1.9, .45, 3.3, 'ln')}<path class="ln" d="M10.5 ${Y(3.3)}H17.6V${Y(0)}"/>${R(-13.2, .19, 25.6, .26, 'slab')}<path class="ln" d="M-15 ${Y(0)}H17.8"/></svg>`
$('#tabs').innerHTML = ['1w', '1e', '2w', '2e'].map(id => `<button type="button" data-id="${id}" aria-pressed="false"><span>${UNITS[id].name}</span><b>${fmt(facts(id).inside)}<i>坪</i></b></button>`).join('')
let cur = null, tw = 0
function pick(id, focus) {
  if (id === cur) return
  const first = cur === null, d = facts(id); cur = id
  for (const g of $$('.u')) { const on = g.dataset.id === id; g.setAttribute('aria-checked', on); g.setAttribute('tabindex', on ? 0 : -1); if (on && focus) g.focus() }
  for (const b of $$('#tabs button')) b.setAttribute('aria-pressed', b.dataset.id === id)
  $('#u-name').textContent = d.name; $('#u-say').textContent = d.line; $('#u-lay').innerHTML = `<b>${d.layout[0]}</b> 房 <b>${d.layout[1]}</b> 廳 <b>${d.layout[2]}</b> 衛`
  const el = $('#u-ping'), a = +el.textContent, b = d.inside, t0 = performance.now(); cancelAnimationFrame(tw)
  const roll = t => { const x = Math.min(1, Math.max(0, (t - t0) / 620)), e = 1 - (1 - x) ** 3; el.textContent = fmt(a + (b - a) * e); if (x < 1) tw = requestAnimationFrame(roll) }
  if (first || calm) el.textContent = fmt(b); else roll(t0)
  $('#u-rooms').innerHTML = d.list.map(r => `<tr data-room="${r.name}"><td>${r.name}</td><td>${fmt(r.ping)}</td></tr>`).join(''); $('#u-foot').innerHTML = `<tr><td>${d.out[0]}（另計）</td><td>${fmt(d.outside)}</td></tr>`
  const g = $('#sheet-g'), put = () => { const p = draw(id); $('#sheet').setAttribute('viewBox', `-1.5 -1.6 ${Math.max(p.w, 10.4) + 1.65} ${f3(p.d + p.o + 1.75)}`); g.innerHTML = p.svg; $('#sheet-t').textContent = `${d.name}平面圖，${d.list.map(r => `${r.name} ${fmt(r.ping)} 坪`).join('、')}`; g.classList.remove('off') }
  if (first || calm) put(); else { g.classList.add('off'); setTimeout(() => cur === id && put(), 300) }
  $('#unit').value = id; $('#u-go').setAttribute('aria-label', `約看這一戶，${d.name}`)
}
$('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(b.dataset.id) })
for (const g of $$('.u')) {
  g.addEventListener('click', () => pick(g.dataset.id))
  g.addEventListener('keydown', e => { const i = ids.indexOf(g.dataset.id), n = { ArrowRight: i ^ 1, ArrowLeft: i ^ 1, ArrowDown: i ^ 2, ArrowUp: i ^ 2 }[e.key]; if (n !== undefined) { e.preventDefault(); pick(ids[n], true) } })
}
// 名單和平面圖互相對照
const glow = n => { for (const r of $$('#sheet .area-r')) r.classList.toggle('on', r.dataset.room === n); for (const t of $$('#u-rooms tr')) t.classList.toggle('on', t.dataset.room === n) }
for (const z of [$('#u-rooms'), $('#sheet')]) { z.addEventListener('pointerover', e => glow(e.target.closest('[data-room]')?.dataset.room)); z.addEventListener('pointerleave', () => glow()) }

/* —— 預約 —— */
const SLOT = [['06:30', '清晨', 'dawn'], ['12:00', '正午', 'noon'], ['17:30', '黃昏', 'dusk'], ['19:00', '入夜', 'night']], W = '日一二三四五六', BOOK = 'zhishui-visit', F = { date: null, slot: '17:30', ppl: 2 }
const unitName = u => u === 'all' ? '四戶都看' : UNITS[u].name, telFmt = v => [v.slice(0, 4), v.slice(4, 7), v.slice(7, 10)].filter(Boolean).join(' ')
$('#unit').innerHTML = ['1w', '1e', '2w', '2e'].map(id => `<option value="${id}">${UNITS[id].name}，${fmt(facts(id).inside)} 坪</option>`).join('') + '<option value="all">四戶都看</option>'
$('#slots').innerHTML = SLOT.map(s => `<label><input type="radio" name="slot" value="${s[0]}"${s[0] === F.slot ? ' checked' : ''}><b>${s[0]}</b>${s[1]}</label>`).join('')
$('#vpic').innerHTML = SLOT.map(s => `<img data-v="${s[0]}" alt="">`).join('')
function look(v) { const p = $(`#vpic [data-v="${v}"]`); if (!p.getAttribute('src')) p.src = `img/t-${SLOT.find(s => s[0] === v)[2]}.webp`; p.decode().catch(() => { }).then(() => { if (F.slot === v) for (const q of $$('#vpic img')) q.classList.toggle('on', q === p) }) }
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { look(F.slot); o.disconnect() } }, { rootMargin: '700px' }).observe($('#visit'))
$('#slots').addEventListener('change', e => { F.slot = e.target.value; look(F.slot) })

const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, from = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c) }, now = new Date()
const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 60), open = d => d >= first && d <= last && d.getDay() !== 1
let view = new Date(first.getFullYear(), first.getMonth(), 1), roving = null
const sameM = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
function cal(focus) {
  const y = view.getFullYear(), m = view.getMonth(), n = new Date(y, m + 1, 0).getDate(), cells = [...Array(view.getDay()).fill(null), ...Array.from({ length: n }, (_, i) => new Date(y, m, i + 1))]; while (cells.length % 7) cells.push(null)
  if (!roving || !sameM(from(roving), view)) roving = F.date && sameM(from(F.date), view) ? F.date : iso(cells.find(d => d && open(d)) || cells.find(Boolean))
  const day = d => { if (!d) return '<td></td>'; const s = iso(d), ok = open(d); return `<td><button type="button" data-d="${s}" tabindex="${s === roving ? 0 : -1}" aria-pressed="${F.date === s}" aria-disabled="${!ok}" aria-label="${m + 1} 月 ${d.getDate()} 日，星期${W[d.getDay()]}${ok ? '' : '，不開放'}">${d.getDate()}</button></td>` }
  const rows = []; for (let i = 0; i < cells.length; i += 7) rows.push(`<tr>${cells.slice(i, i + 7).map(day).join('')}</tr>`)
  const nav = (id, label, off, path) => `<button type="button" id="${id}" aria-label="${label}"${off ? ' disabled' : ''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg></button>`
  $('#cal').innerHTML = `<div class="cal-h"><b aria-live="polite">${y} 年 ${m + 1} 月</b><div>${nav('pm', '上個月', sameM(view, first), 'M10 3 5 8l5 5')}${nav('nm', '下個月', sameM(view, last), 'm6 3 5 5-5 5')}</div></div><table><thead><tr>${[...W].map(w => `<th scope="col">${w}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
  if (focus) $(`#cal [data-d="${roving}"]`)?.focus()
}
$('#cal').addEventListener('click', e => {
  const nav = e.target.closest('#pm,#nm'); if (nav) { const k = nav.id; view = new Date(view.getFullYear(), view.getMonth() + (k === 'nm' ? 1 : -1), 1); cal(); const b = $('#' + k); (b.disabled ? $(k === 'nm' ? '#pm' : '#nm') : b).focus(); return }
  const b = e.target.closest('[data-d]'); if (!b) return; const d = from(b.dataset.d); roving = b.dataset.d
  if (!open(d)) { $('#e-date').textContent = d < first ? '最早可以約明天。' : d > last ? '目前開放到兩個月內。' : '週一休息，請選別天。'; return }
  F.date = b.dataset.d; $('#e-date').textContent = ''; cal(true)
})
$('#cal').addEventListener('keydown', e => {
  const b = e.target.closest('[data-d]'), k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key]; if (!b || !k) return; e.preventDefault(); const d = from(b.dataset.d); d.setDate(d.getDate() + k)
  if (d < new Date(first.getFullYear(), first.getMonth(), 1) || d > new Date(last.getFullYear(), last.getMonth() + 1, 0)) return; roving = iso(d); view = new Date(d.getFullYear(), d.getMonth(), 1); cal(true)
})
const ppl = n => { F.ppl = Math.min(6, Math.max(1, n)); $('#ppl').textContent = F.ppl; $('#minus').disabled = F.ppl === 1; $('#plus').disabled = F.ppl === 6 }
$('#minus').addEventListener('click', () => { ppl(F.ppl - 1); if (F.ppl === 1) $('#plus').focus() }); $('#plus').addEventListener('click', () => { ppl(F.ppl + 1); if (F.ppl === 6) $('#minus').focus() })

const tel = $('#tel'), who = $('#who'), digits = () => tel.value.replace(/\D/g, ''), mark = (el, id, msg) => { $(id).textContent = msg; el.setAttribute('aria-invalid', !!msg); return !!msg }
const badTel = () => { const v = digits(); return mark(tel, '#e-tel', !v ? '請留手機號碼，方便當天聯絡。' : !v.startsWith('09') ? '手機號碼要從 09 開頭。' : v.length < 10 ? `還少 ${10 - v.length} 個數字。` : v.length > 10 ? `多了 ${v.length - 10} 個數字。` : '') }
const badWho = () => mark(who, '#e-who', who.value.trim() ? '' : '請告訴我們怎麼稱呼您。')
tel.addEventListener('input', () => { if (tel.selectionStart === tel.value.length && digits().length <= 10) tel.value = telFmt(digits()); if (tel.getAttribute('aria-invalid') === 'true') badTel() })
tel.addEventListener('blur', () => tel.value && badTel()); who.addEventListener('input', () => who.getAttribute('aria-invalid') === 'true' && badWho())
$('#unit').addEventListener('change', e => e.target.value !== 'all' && pick(e.target.value))

function finish(b, focus) {
  const s = SLOT.find(x => x[0] === b.slot), d = from(b.date); F.slot = b.slot; $('#form').hidden = true; $('#done').hidden = false
  $('#d-h').textContent = `${b.who}，到時候見。`; $('#d-date').textContent = `${d.getMonth() + 1} 月 ${d.getDate()} 日`; $('#d-time').textContent = `星期${W[d.getDay()]} ${b.slot}`
  $('#d-list').replaceChildren(...[['光線', s[1]], ['戶別', unitName(b.unit)], ['人數', `${b.ppl} 位`], ['手機', telFmt(b.tel)]].map(r => { const w = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = r[0]; v.textContent = r[1]; w.append(t, v); return w }))
  $('#d-note').textContent = '全程大約 50 分鐘，請提早 10 分鐘到。'
  if (focus) { look(b.slot); $('#done').focus({ preventScroll: true }); $('#visit').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }) }
}
$('#form').addEventListener('submit', e => {
  e.preventDefault(); const bads = []; if (!F.date) { $('#e-date').textContent = '請先選一天。'; bads.push($(`#cal [data-d="${roving}"]`)) } if (badWho()) bads.push(who); if (badTel()) bads.push(tel)
  if (bads.length) { bads[0].focus(); bads[0].scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); return }
  const b = { date: F.date, slot: F.slot, ppl: F.ppl, unit: $('#unit').value, who: who.value.trim(), tel: digits() }; store.set(BOOK, b); last_ = b; finish(b, true)
})
let last_ = null
function reopen(keep) {
  const b = last_; $('#done').hidden = true; $('#form').hidden = false
  if (keep && b) { F.date = open(from(b.date)) ? b.date : null; roving = b.date; view = new Date(from(b.date).getFullYear(), from(b.date).getMonth(), 1); who.value = b.who; tel.value = telFmt(b.tel); $('#unit').value = b.unit; ppl(b.ppl); $(`#slots [value="${b.slot}"]`).checked = true }
  else { store.set(BOOK, null); last_ = null; F.date = null; who.value = tel.value = '' }
  cal(true)
}
$('#d-edit').addEventListener('click', () => reopen(true)); $('#d-cancel').addEventListener('click', () => reopen(false))
$('#d-ics').addEventListener('click', () => {
  const b = last_, a = b.date.replace(/-/g, ''), [h, m] = b.slot.split(':').map(Number), T = n => `${a}T${pad(Math.floor(n / 60))}${pad(n % 60)}00`
  const s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//zhishui//visit//ZH', 'BEGIN:VEVENT', `UID:${a}${pad(h)}${pad(m)}@zhishui`, `DTSTAMP:${T(0)}`, `DTSTART:${T(h * 60 + m)}`, `DTEND:${T(h * 60 + m + 50)}`, 'SUMMARY:止水 賞屋', `DESCRIPTION:${unitName(b.unit)}，${b.ppl} 位`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const u = URL.createObjectURL(new Blob([s], { type: 'text/calendar' })); Object.assign(document.createElement('a'), { href: u, download: '止水賞屋.ics' }).click(); setTimeout(() => URL.revokeObjectURL(u), 2000)
})

pick('1w'); ppl(2); cal()
const saved = store.get(BOOK)
if (saved?.date && (UNITS[saved.unit] || saved.unit === 'all') && SLOT.some(s => s[0] === saved.slot) && from(saved.date) >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) { last_ = saved; finish(saved) } else if (saved) store.set(BOOK, null)
