const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const S = [
  { n: '初潮', t: '退潮後的石頭，曬了一個早上。', d: '先是鹹的，像剛上岸的皮膚；乾了以後，剩下木頭的暖。', k: '海鹽、佛手柑、漂流木', tone: '#3a281a', notes: [['海鹽', 0, .9], ['佛手柑', .2, 1], ['岩薔薇', 2.2, 1.4], ['鳶尾', 3.4, 1.5], ['漂流木', 6, 2.2], ['龍涎香', 8, 2.6]] },
  { n: '苔徑', t: '雨停了，鞋底還帶著泥土。', d: '一開始很綠，有點辣，慢慢沉成潮濕的樹皮和土。', k: '青草、橡木苔、岩蘭草', tone: '#2b352f', notes: [['青草', 0, .8], ['黑胡椒', .4, 1.1], ['橡木苔', 2.4, 1.6], ['扁柏', 3.6, 1.6], ['岩蘭草', 6.2, 2.2], ['濕土', 8, 2.4]] },
  { n: '暮色', t: '天黑以前，最後一點粉紅。', d: '荔枝的甜只停一下子，接著是玫瑰，最後貼著皮膚。', k: '荔枝、玫瑰、檀木', tone: '#392c30', notes: [['荔枝', 0, .9], ['粉紅胡椒', .3, 1], ['玫瑰', 2.4, 1.7], ['晚香玉', 3.8, 1.5], ['檀木', 6, 2.2], ['麝香', 8, 2.8]] },
]
const Z = [['10 ml', 980], ['50 ml', 3200], ['100 ml', 4800]], nt = v => 'NT$' + v.toLocaleString('en-US'), root = document.documentElement
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { } }
let c = Math.max(0, S.findIndex(x => x.n === decodeURIComponent(location.hash.slice(1)))), z = 1
let bag = load('mist-bag', []).filter(b => S[b.c] && Z[b.z] && b.q > 0)

const pic = i => `<picture><source media="(max-width:820px),(max-aspect-ratio:1/1)" srcset="img/p${i}.webp"><img src="img/h${i}.webp" alt=""></picture>`
$('.shots').innerHTML = pic(c)
const radios = (box, list, name, on) => $(box).insertAdjacentHTML('beforeend', list.map((t, i) => `<label><input type="radio" name="${name}" value="${i}"${i === on ? ' checked' : ''}><span>${t}</span></label>`).join(''))
radios('.scent', S.map(s => s.n), 'c', c); radios('.size', Z.map(s => s[0]), 'z', z)
// 三支並列，點了就換上面那一瓶
$('.three').innerHTML = S.map((s, i) => `<button class="card" type="button" data-i="${i}"><span class="ph"><img src="img/p${i}.webp" width="1000" height="1778" loading="lazy" alt=""></span><b>${s.n}</b><span class="d">${s.d}</span><span class="k">${s.k}</span></button>`).join('')
$('.three').addEventListener('click', e => { const b = e.target.closest('.card'); if (!b) return; pick(+b.dataset.i); scrollTo({ top: 0 }) })
// 其他兩款等首屏好了再載，切換才不用等
const pics = { [c]: $('.shots picture') }
const need = i => pics[i] ??= ($('.shots').insertAdjacentHTML('beforeend', pic(i)), $('.shots').lastElementChild)
addEventListener('load', () => setTimeout(() => S.forEach((_, i) => need(i)), 300))

async function pick(i, first) {
  c = i; root.dataset.c = i; $('meta[name=theme-color]').content = S[i].tone; $('.who h1').textContent = S[i].n; $('.who p').textContent = S[i].t; notes()
  $$('.scent input')[i].checked = true; $$('.card').forEach((b, k) => b.setAttribute('aria-pressed', k === i))
  const p = need(i); if (!first) { history.replaceState(null, '', '#' + encodeURIComponent(S[i].n)); try { await $('img', p).decode() } catch { } if (c !== i) return }
  Object.values(pics).forEach(x => x.classList.toggle('on', x === p))
}
const price = () => $('.price').textContent = nt(Z[z][1])
$('.buy').addEventListener('change', e => { if (e.target.name === 'c') pick(+e.target.value); else { z = +e.target.value; price() } })
$('.buy').addEventListener('submit', e => { e.preventDefault(); const h = bag.find(b => b.c === c && b.z === z); h ? h.q = Math.min(9, h.q + 1) : bag.push({ c, z, q: 1 }); keep(); step = 'bag'; open() })

// 香調：每個味道有自己的時間，字的大小和深淺跟著走
const h = $('#h')
function notes() {
  const v = +h.value; h.style.setProperty('--v', v / 8)
  const t = v < .1 ? '剛噴上' : v >= 7.9 ? '隔天早上' : v < 1 ? `${Math.round(v * 12) * 5 || 5} 分鐘後` : `${Math.floor(v)} 小時${v % 1 >= .5 ? '半' : ''}後`
  $('.hr').textContent = t; h.setAttribute('aria-valuetext', t)
  const box = $('.notes'); if (box.dataset.c !== String(c)) { box.dataset.c = c; box.innerHTML = S[c].notes.map(n => `<span>${n[0]}</span>`).join('') }
  $$('span', box).forEach((s, i) => { const [, at, w] = S[c].notes[i], k = Math.exp(-(((v - at) / w) ** 2)); s.style.opacity = .13 + .87 * k; s.style.transform = `scale(${(.8 + .2 * k).toFixed(3)})`; k < .25 ? s.setAttribute('aria-hidden', 'true') : s.removeAttribute('aria-hidden') })
}
h.addEventListener('input', notes)

// 瓶蓋照片比捲動慢一點點
const cap = $('.cap'), ci = $('.cap img')
if (!matchMedia('(prefers-reduced-motion:reduce)').matches) new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; const f = () => { const r = cap.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return; ci.style.transform = `translateY(${((r.top + r.height / 2 - innerHeight / 2) / (innerHeight + r.height) * -10).toFixed(2)}%)`; requestAnimationFrame(f) }; f() }).observe(cap)

// 購物袋
const dlg = $('.bag'), body = $('.bag .body'); let step = 'bag', who = {}
const count = () => bag.reduce((s, b) => s + b.q, 0), total = () => bag.reduce((s, b) => s + b.q * Z[b.z][1], 0)
function keep() { save('mist-bag', bag); const n = $('.n'); n.textContent = count(); n.hidden = !count(); $('.bagbtn').setAttribute('aria-label', `購物袋，${count()} 件`) }
function open() { draw(); dlg.open || dlg.showModal() }
function draw() {
  $('#bt').textContent = { bag: '購物袋', pay: '結帳', done: '訂單' }[step]
  if (step === 'done') body.innerHTML = `<div class="done"><h3>訂好了，${who.name}。</h3><p>${who.way === 'shop' ? '兩天後可以到店裡拿，報名字就好。' : '兩天內寄到' + who.addr + '。'}<br>訂單編號 ${who.id}</p><button class="btn" data-a="close">回到香水</button></div>`
  else if (!bag.length) { step = 'bag'; body.innerHTML = '<p class="empty">還沒有東西。</p><button class="btn" data-a="close">挑一瓶</button>' }
  else if (step === 'bag') body.innerHTML = `<ul>${bag.map((b, i) => `<li><img src="img/p${b.c}.webp" alt="" width="76" height="96"><b>${S[b.c].n}<small>${Z[b.z][0]}</small></b><span class="amt">${nt(b.q * Z[b.z][1])}</span><div class="qty"><button type="button" data-q="-1" data-i="${i}" aria-label="${S[b.c].n}減一瓶">−</button><output>${b.q}</output><button type="button" data-q="1" data-i="${i}" aria-label="${S[b.c].n}加一瓶">+</button></div></li>`).join('')}</ul><div class="sum"><div><span>合計</span><b>${nt(total())}</b></div><button class="btn" data-a="pay">結帳</button></div>`
  else body.innerHTML = `<form novalidate><label class="fld"><span>收件人</span><input name="name" autocomplete="name" value="${who.name || ''}"><em>填一個名字，我們才知道要交給誰。</em></label><div class="way"><label><input type="radio" name="way" value="shop"${who.way !== 'home' ? ' checked' : ''}><span>到店取貨</span></label><label><input type="radio" name="way" value="home"${who.way === 'home' ? ' checked' : ''}><span>寄到家</span></label></div><label class="fld adr"${who.way === 'home' ? '' : ' hidden'}><span>地址</span><input name="addr" autocomplete="street-address"><em>要寄到家的話，需要完整地址。</em></label><div class="sum"><div><span>合計</span><b>${nt(total())}</b></div><button class="btn">確認訂購</button></div></form>`
}
body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return
  if (b.dataset.q) { const i = +b.dataset.i, q = +b.dataset.q; bag[i].q = Math.min(9, bag[i].q + q); if (bag[i].q < 1) bag.splice(i, 1); keep(); draw(); ($(`[data-i="${i}"][data-q="${q}"]`) || $('.bag .btn')).focus() }
  if (b.dataset.a === 'close') dlg.close()
  if (b.dataset.a === 'pay') { step = 'pay'; draw(); $('[name=name]').focus() }
})
body.addEventListener('change', e => { if (e.target.name === 'way') { who.way = e.target.value; $('.adr').hidden = who.way !== 'home' } })
body.addEventListener('input', e => e.target.closest('.fld')?.classList.remove('bad'))
body.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, home = f.way.value === 'home', bad = [f.elements.name.value.trim() ? null : f.elements.name, home && f.elements.addr.value.trim().length < 6 ? f.elements.addr : null].filter(Boolean)
  bad.forEach(i => { i.closest('.fld').classList.add('bad'); i.setAttribute('aria-invalid', 'true') }); if (bad.length) return bad[0].focus()
  const esc = s => s.trim().replace(/[<>&"]/g, ''); who = { name: esc(f.elements.name.value), way: f.way.value, addr: esc(f.elements.addr.value), id: 'W' + String(Date.now()).slice(-6) }
  bag = []; keep(); step = 'done'; draw(); $('.bag .btn').focus()
})
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() }); dlg.addEventListener('close', () => { if (step === 'done') { step = 'bag'; who = {} } })
$('.x').onclick = () => dlg.close(); $('.bagbtn').onclick = () => { if (step === 'done') step = 'bag'; open() }
$('.up').onclick = () => scrollTo({ top: 0 })
pick(c, true); price(); keep()
