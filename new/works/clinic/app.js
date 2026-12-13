'use strict'
const $ = (q, e = document) => e.querySelector(q), KEY = 'qingri-clinic', calm = matchMedia('(prefers-reduced-motion:reduce)')
const WHY = {
  pain: { t: '牙齒痛', s: '會痠、會抽痛、咬東西會痛', cat: '一般牙科', min: 40, p: '第一次會先檢查，需要時拍一張 <span class="nb">X 光片</span>，醫師再跟您說接下來怎麼做。', w: '臉腫起來、發燒，或嘴巴張不開，請不要等，直接去醫院急診。', d: ['lin', 'zhou'] },
  clean: { t: '想洗牙', s: '定期洗牙，或牙齦容易流血', cat: '洗牙與牙周', min: 30, p: '洗牙前會先看牙齦。怕痠的話，躺下來之前跟醫師說一聲。', d: ['lin', 'zhou', 'ye'] },
  miss: { t: '缺牙', s: '牙齒掉了，或假牙不合', cat: '假牙與植牙', min: 50, p: '第一次只檢查和討論，不會當天就做。有舊的假牙，請一起帶來。', d: ['ye', 'lin'] },
  line: { t: '想變整齊', s: '暴牙、牙縫大、咬不合', cat: '齒列矯正', min: 40, p: '第一次先看咬合，聽您想改善的地方。要不要做，可以回家想好再決定。', d: ['xu'] },
  kid: { t: '小朋友看牙', s: '十二歲以下', cat: '兒童牙科', min: 30, p: '第一次先坐坐看椅子，再數一數牙齒。請帶健保卡和兒童健康手冊。', d: ['zhou', 'xu'] },
}
const DOC = {
  lin: { n: '林予安', r: 1, day: [1, 2, 4, 6], s: '星期一、二、四、六' },
  zhou: { n: '周以恬', r: 2, day: [2, 3, 5, 6], s: '星期二、三、五、六' },
  ye: { n: '葉景川', r: 3, day: [2, 4, 6], s: '星期二、四、六' },
  xu: { n: '許書寧', r: 4, day: [1, 3, 5], s: '星期一、三、五' },
}
const PART = [['上午', ['9:00', '9:30', '10:00', '10:30', '11:00', '11:30']], ['下午', ['14:00', '14:30', '15:00', '15:30', '16:00', '16:30']], ['晚上', ['18:30', '19:00', '19:30', '20:00', '20:30']]]
const ALL = PART.flatMap(p => p[1]), WK = '日一二三四五六'

/* 日期與診次 */
const pad = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, day = s => new Date(s + 'T00:00:00')
const mins = t => { const [h, m] = t.split(':'); return h * 60 + +m }, partOf = t => PART.find(p => p[1].includes(t))[0]
const clock = t => { const [h, m] = t.split(':'); return `${h > 12 ? h - 12 : h}:${m}` }, sayDay = s => { const d = day(s); return `${d.getMonth() + 1} 月 ${d.getDate()} 日` }, week = s => '星期' + WK[day(s).getDay()]
const near = s => { const n = Math.round((day(s) - day(iso(new Date()))) / 864e5); return ['今天', '明天', '後天'][n] || '' }
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0 }
const mine = (id, date, t) => ticket && ticket.id === id && ticket.date === date && ticket.time === t
const open = (id, date, t) => {
  const w = day(date).getDay(), now = new Date(); if (!DOC[id].day.includes(w) || (w === 6 && partOf(t) === '晚上')) return null
  if (date === iso(now) && mins(t) < now.getHours() * 60 + now.getMinutes() + 30) return null
  if (mine(id, date, t)) return false
  const h = hash(id + date + t) % 100, whole = hash(date + id) % 9 === 0; return !whole && h >= (near(date) ? 62 : 40)
}
const docs = () => d.doc === 'any' ? WHY[d.why].d : [d.doc]
const slot = (date, t) => { const r = docs().map(i => [i, open(i, date, t)]); const ok = r.find(x => x[1]); return ok ? ok[0] : r.some(x => x[1] === false) ? false : null }
const days = () => { const out = []; for (let i = 0, c = new Date(); i < 24 && out.length < 8; i++, c.setDate(c.getDate() + 1)) { const s = iso(c), st = ALL.map(t => slot(s, t)); if (st.some(x => x !== null)) out.push([s, st.filter(Boolean).length]) } return out }
const number = k => ALL.indexOf(k.time) * 2 + 1 + hash(k.id + k.date) % 2

/* 記住 */
const read = (s, k) => { try { return JSON.parse(s.getItem(k)) } catch { return null } }, save = (s, k, v) => { try { v ? s.setItem(k, JSON.stringify(v)) : s.removeItem(k) } catch { } }
let d = read(sessionStorage, KEY) || {}, ticket = read(localStorage, KEY), flash = ''
if (ticket && (!WHY[ticket.why] || !DOC[ticket.id] || !ALL.includes(ticket.time) || !(ticket.date >= iso(new Date())))) { ticket = null; save(localStorage, KEY) }
if (!WHY[d.why]) d = {}
const keep = () => save(sessionStorage, KEY, d), nb = x => `<span class="nb">${x}</span>`, who = k => nb(k === 'any' ? '醫師都可以' : DOC[k].n + '醫師'), when = k => `${nb(sayDay(k.date) + ' ' + week(k.date))} ${nb(partOf(k.time) + ' ' + clock(k.time))}`
const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)

/* 每一頁只問一件事 */
const ORDER = ['why', 'plan', 'doctor', 'date', 'time', 'you']
const rows = a => `<div class="rows">${a.map(([v, t, s, o = {}]) => `<button type="button" class="row${o.side ? ' side' : ''}${o.on ? ' on' : ''}" data-v="${v}"${o.off ? ' disabled' : ''}><b>${t}</b><span>${s}</span></button>`).join('')}</div>`
const V = {
  why: () => [`<h1 tabindex="-1">哪裡不舒服？</h1>${rows(Object.entries(WHY).map(([k, w]) => [k, w.t, w.s, { on: d.why === k }]))}`, v => { if (d.why !== v) d = { why: v }; go('plan') }],
  plan: () => { const w = WHY[d.why]; return [`<h1 tabindex="-1">建議掛<br>${w.cat}</h1><p>大約 ${w.min} 分鐘。</p><p class="warn">${w.p}</p>${w.w ? `<p class="warn"><strong style="font-weight:400;color:#8c2d1f">${w.w}</strong></p>` : ''}<div class="acts"><button type="button" class="btn" data-v="ok">選醫師</button></div><p class="small">這是掛號的建議，實際狀況由醫師看過再判斷。</p>`, () => go('doctor')] },
  doctor: () => { const w = WHY[d.why]; return [`<h1 tabindex="-1">想給哪位醫師看？</h1><p class="sub">${w.cat}</p>${rows([...w.d.map(i => [i, DOC[i].n + ' 醫師', DOC[i].s, { on: d.doc === i }]), ...(w.d.length > 1 ? [['any', '都可以', '時間比較多', { on: d.doc === 'any' }]] : [])])}`, v => { d.doc = v; delete d.date; delete d.time; go('date') }] },
  date: () => [`<h1 tabindex="-1">${d.edit ? '改到哪一天？' : '哪一天方便？'}</h1><p class="sub">${who(d.doc)}</p>${rows(days().map(([s, n]) => [s, `${sayDay(s)} ${week(s)}`, n ? `${near(s) ? near(s) + '，' : ''}還有 ${n} 個時間` : '已滿', { off: !n, on: d.date === s }]))}`, v => { d.date = v; delete d.time; go('time') }],
  time: () => [`<h1 tabindex="-1">幾點過來？</h1><p class="sub">${sayDay(d.date)} ${week(d.date)}，${who(d.doc)}</p>${PART.map(([n, ts]) => { const b = ts.map(t => [t, slot(d.date, t)]).filter(x => x[1] !== null); return b.length ? `<section class="part"><h2>${n}</h2><div class="times">${b.map(([t, s]) => { const m = ticket && docs().some(i => mine(i, d.date, t)) && !s; return `<button type="button" class="t${d.time === t ? ' on' : ''}" data-v="${t}"${s ? '' : ' disabled'}>${clock(t)}${s ? '' : `<small>${m ? '目前的' : '已滿'}</small>`}</button>` }).join('')}</div></section>` : '' }).join('')}`, v => {
    d.time = v; d.id = slot(d.date, v)
    if (d.edit && ticket) { ticket = { ...ticket, why: d.why, id: d.id, date: d.date, time: v, doc: d.doc }; save(localStorage, KEY, ticket); d = {}; flash = '時間改好了。'; return go('done', true) }
    go('you')
  }],
  you: () => [`<h1 tabindex="-1">留個稱呼，<br>就掛好了。</h1><p class="sub">${when(d)}，${who(d.id)}</p>
    <form novalidate><div class="f"><label for="nm">怎麼稱呼您</label><input id="nm" autocomplete="name" maxlength="12" value="${esc(d.name || '')}" aria-describedby="nm-e"><p class="err" id="nm-e" role="alert"></p></div>
    <div class="f" style="margin-top:8px"><label for="tel">手機號碼後四碼</label><input id="tel" inputmode="numeric" autocomplete="off" maxlength="4" value="${esc(d.tel || '')}" aria-describedby="tel-e"><p class="err" id="tel-e" role="alert"></p></div>
    <button class="btn" style="margin-top:12px">完成掛號</button></form>`],
  done: () => { const k = ticket, w = WHY[k.why]; return [`<h1 tabindex="-1">${flash || `${esc(k.name)}，掛好了。`}</h1><p class="lead">您的看診號碼</p><p class="no" aria-label="看診號碼 ${number(k)} 號"><b>${number(k)}</b><span>號</span></p>
    <dl class="facts"><div><dt>時間</dt><dd>${when(k)}</dd></div><div><dt>醫師</dt><dd>${nb(DOC[k.id].n + '醫師，')}${nb(`第 ${DOC[k.id].r} 診間`)}</dd></div><div><dt>門診</dt><dd>${nb(w.cat + '，')}${nb(`約 ${w.min} 分鐘`)}</dd></div></dl>
    <p class="warn">請提早 10 分鐘到，跟櫃台說號碼就可以。</p>
    <div class="acts"><button type="button" class="btn" data-v="edit">改時間</button><button type="button" class="btn alt" data-v="ics">加到行事曆</button><button type="button" class="btn alt" data-v="drop">取消掛號</button></div>`, v => {
      if (v === 'ics') return ics(k)
      flash = ''; if (v === 'drop') return go('drop')
      d = { why: k.why, doc: k.doc, edit: 1 }; go('date')
    }] },
  drop: () => [`<h1 tabindex="-1">要取消這次掛號嗎？</h1><p class="sub">${when(ticket)}，${who(ticket.id)}</p><div class="acts"><button type="button" class="btn" data-v="no">不取消</button><button type="button" class="btn alt" data-v="yes">確定取消</button></div>`, v => { if (v === 'no') return go('done', true); ticket = null; save(localStorage, KEY); d = {}; go('gone', true) }],
  gone: () => [`<h1 tabindex="-1">已經取消了。</h1><p>要再來的時候，重新掛號就可以。</p><div class="acts"><button type="button" class="btn" data-v="x">重新掛號</button></div>`, () => go('why', true)],
}
// 資料不齊就回到該填的那一步
const fix = s => {
  if (!V[s]) s = 'why'
  if (ticket && !d.edit && s !== 'drop') return 'done'
  if (s === 'done' || s === 'drop') return ticket ? s : 'why'
  if (s === 'why' || s === 'gone') return d.edit ? 'date' : s
  if (!d.why) return 'why'; if (s === 'plan') return s
  if (s === 'doctor') return s; if (!d.doc) return 'doctor'
  if (s === 'date') return s; if (!d.date || !days().some(x => x[0] === d.date)) return 'date'
  if (s === 'time') return s; return d.time && d.id && open(d.id, d.date, d.time) ? s : 'time'
}
let cur = ''
const go = (s, swap) => { keep(); const h = '#book/' + s; if (location.hash === h) return route(); swap ? (history.replaceState(null, '', h), route()) : location.hash = h }
const back = { plan: 'why', doctor: 'plan', date: 'doctor', time: 'date', you: 'time', drop: 'done' }

function draw(s) {
  const [html, pick] = V[s](), p = $('#panel'); p.innerHTML = html; cur = s; scrollTo({ top: 0, behavior: 'instant' })
  const i = ORDER.indexOf(s); $('#step').textContent = i < 0 || d.edit ? (d.edit ? '改時間' : '') : `第 ${i + 1} 步，共 6 步`
  const b = $('#back'); b.style.visibility = back[s] ? '' : 'hidden'; b.textContent = d.edit && s === 'date' ? '不改了' : '上一步'; $('.leave').textContent = s === 'done' || s === 'gone' ? '回首頁' : '離開'
  let busy = false
  p.onclick = e => { const t = e.target.closest('[data-v]'); if (!t || t.disabled || busy || !pick) return; const v = t.dataset.v; if (!t.matches('.row,.t')) return pick(v); busy = true; p.querySelectorAll('.on').forEach(x => x.classList.remove('on')); t.classList.add('on'); setTimeout(() => pick(v), 220) }
  const f = $('form', p); if (f) form(f)
  $('h1', p).focus({ preventScroll: true })
}
function form(f) {
  const nm = $('#nm', f), tel = $('#tel', f), bad = (el, m) => { $('#' + el.id + '-e').textContent = m; el.parentNode.classList.toggle('bad', !!m); m ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'); return !!m }
  nm.oninput = () => { d.name = nm.value; keep(); bad(nm, '') }
  tel.oninput = () => { tel.value = tel.value.replace(/[０-９]/g, c => c.charCodeAt(0) - 65296).replace(/\D/g, ''); d.tel = tel.value; keep(); bad(tel, '') }
  f.onsubmit = e => {
    e.preventDefault(); const n = nm.value.trim(), t = tel.value
    const a = bad(nm, n ? '' : '請留個稱呼，例如「王太太」。'), b = bad(tel, t.length === 4 ? '' : t ? `要四個數字，現在只有 ${t.length} 個。` : '請填手機號碼最後四個數字。')
    if (a || b) return (a ? nm : tel).focus()
    if (!open(d.id, d.date, d.time)) return go('time', true)
    ticket = { why: d.why, doc: d.doc, id: d.id, date: d.date, time: d.time, name: n, tel: t }; save(localStorage, KEY, ticket); d = {}; flash = ''; go('done', true)
  }
}
function ics(k) {
  const s = new Date(`${k.date}T${k.time.padStart(5, '0')}:00`), e = new Date(+s + WHY[k.why].min * 6e4), f = x => iso(x).replace(/-/g, '') + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00'
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//clinic//TW', 'BEGIN:VEVENT', `UID:${k.date}-${k.time.replace(':', '')}-${k.id}@clinic`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:晴日牙醫 ${number(k)} 號`, `DESCRIPTION:${DOC[k.id].n}醫師，第 ${DOC[k.id].r} 診間`, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:晴日牙醫', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/calendar' })); a.download = '晴日牙醫掛號.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

/* 首頁和掛號之間切換 */
const home = $('#home'), book = $('#booking')
function route() {
  const m = location.hash.match(/^#book(?:\/(\w+))?/), inBook = !!m
  if (inBook) { const s = fix(m[1] || 'why'); if (m[1] !== s) history.replaceState(null, '', '#book/' + s); d.edit && s === 'done' && (d = {}) }
  const swap = () => {
    home.hidden = inBook; book.hidden = !inBook; document.title = inBook ? '掛號　晴日牙醫' : '晴日牙醫'
    if (inBook) draw(location.hash.split('/')[1]); else { if (d.edit) d = {}; flash = ''; label(); const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); t ? t.scrollIntoView({ behavior: 'instant' }) : scrollTo(0, 0) }
  }
  const moved = home.hidden !== inBook
  if (!moved && !inBook) return
  moved && document.startViewTransition && !calm.matches && ready ? document.startViewTransition(swap) : swap()
}
const label = () => document.querySelectorAll('[data-mine]').forEach(a => a.textContent = ticket ? '我的掛號' : '掛號')
$('#back').onclick = () => { if (d.edit && cur === 'date') { d = {}; return go('done', true) } go(back[cur]) }
$('#quick').className = 'rows'; $('#quick').innerHTML = Object.entries(WHY).map(([k, w]) => `<li><a class="row" href="#book/plan" data-k="${k}"><b>${w.t}</b><span>${w.s}</span></a></li>`).join('')
$('#quick').onclick = e => { const a = e.target.closest('a'); if (!a || ticket) return; if (d.why !== a.dataset.k) d = { why: a.dataset.k }; keep() }

// 現在有沒有看診
function now() {
  const n = new Date(), w = n.getDay(), m = n.getHours() * 60 + n.getMinutes(), S = w ? [[540, 720, '12:00'], [840, 1050, '下午 5:30'], ...(w < 6 ? [[1110, 1260, '晚上 9:00']] : [])] : [], on = S.find(s => m >= s[0] && m < s[1]), nx = S.find(s => m < s[0])
  const say = on ? `現在看診中，看到${on[2] === '12:00' ? '中午' : ''}${on[2].startsWith('1') ? ' ' : ''}${on[2]}。` : nx ? `現在休息，${{ 540: '上午 9:00', 840: '下午 2:00', 1110: '晚上 6:30' }[nx[0]]} 開始看診。` : w ? `今天看完了，${w === 6 ? '星期一' : '明天'}上午 9:00 開始看診。` : '今天休息，明天上午 9:00 開始看診。'
  $('#now').innerHTML = say.replace(/[^，]+[，。]?/g, nb)
}
now(); setInterval(now, 60000); label()
let ready = false
addEventListener('hashchange', route); if (/^#book/.test(location.hash)) route(); ready = true
