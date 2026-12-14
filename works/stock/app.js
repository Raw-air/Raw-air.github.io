const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)]
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), nf = n => Math.round(n).toLocaleString('en-US')
const BY = new Map(ITEMS.map(i => [i.sku, i])), KEY = 'jinchu-ledger', full = i => `${i.name} ${i.spec}`
const KIND = { in: '進貨', out: '出貨', adj: '盤點' }, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const pad = n => String(n).padStart(2, '0'), md = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}` }, hm = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
const ymd = t => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }, day0 = t => new Date(t).setHours(0, 0, 0, 0)

/* ---------- 帳本：底稿由起始日推出來，之後每一筆都只往後加 ---------- */
let store, moves, stock, rate
const fresh = () => ({ v: 1, start: day0(Date.now()), ops: [], draft: {} })
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); store = s && s.v === 1 && Array.isArray(s.ops) && s.start > 0 ? { ...s, draft: s.draft || {} } : fresh() } catch { store = fresh() }
  store.ops = store.ops.filter(o => o && KIND[o.kind] && Array.isArray(o.lines) && o.lines.length && o.lines.every(l => BY.has(l.sku) && Number.isFinite(l.n)))
  build()
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)) } catch { setTimeout(toast, 50, '這台裝置沒辦法存檔，關掉頁面後這次的紀錄會不見。') } }
function build() {
  moves = seedMoves(store.start); stock = new Map(ITEMS.map(i => [i.sku, i.qty]))
  for (const o of store.ops) for (const l of o.lines) { const q = stock.get(l.sku) + l.n; stock.set(l.sku, q); moves.push({ t: o.t, kind: o.kind, sku: l.sku, n: l.n, after: q, who: o.who || '', note: o.note || '' }) }
  const since = day0(Date.now()) - 30 * 864e5; rate = new Map(ITEMS.map(i => [i.sku, 0])); for (const m of moves) if (m.kind === 'out' && m.t >= since) rate.set(m.sku, rate.get(m.sku) - m.n / 30)
}
let redo = null
function commit(kind, lines, who = '', note = '') { store.ops.push({ t: Date.now(), kind, lines, who, note }); redo = null; save(); build(); syncUndo() }
const opName = o => o.lines.length > 1 ? `${KIND[o.kind]} ${o.lines.length} 項` : `${full(BY.get(o.lines[0].sku))} ${KIND[o.kind]} ${nf(Math.abs(o.lines[0].n))} ${BY.get(o.lines[0].sku).unit}`
function undo() {
  const o = store.ops.pop(); if (!o) return
  redo = o; done = null; save(); build(); syncUndo(); route(false)
  toast(`已復原：${opName(o)}`, '取消復原', () => { if (redo !== o) return; store.ops.push(o); redo = null; save(); build(); syncUndo(); route(false); toast(`已改回：${opName(o)}`) })
}
function syncUndo() { const b = $('#undo'), o = store.ops.at(-1); b.disabled = !o; b.title = o ? opName(o) : '' }
const low = i => stock.get(i.sku) < i.safe
const days = i => { const r = rate.get(i.sku); return r > 0 ? Math.floor(stock.get(i.sku) / r) : Infinity }
const suggest = i => Math.max(1, Math.ceil((i.safe * 1.6 - stock.get(i.sku)) / i.pack)) * i.pack

/* ---------- 共用 ---------- */
// 底下有固定的操作列時，提示往上讓開
const lift = () => { const r = $('.reg-r, .count-foot')?.getBoundingClientRect(), up = r && r.bottom > innerHeight - 90 && r.top < innerHeight ? innerHeight - r.top + 12 : 0; $('#toast').style.bottom = up ? up + 'px' : '' }
let tt, tAt = 0; function toast(text, act, fn) { const t = $('#toast'); tAt = act ? Infinity : Date.now(); lift(); t.innerHTML = `<span>${esc(text)}</span>${act ? `<button type="button">${act}</button>` : ''}`; t.classList.add('on'); if (act) $('button', t).onclick = () => { t.classList.remove('on'); fn() }; clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), act ? 7000 : 4200) }
const ratio = i => stock.get(i.sku) / i.safe, hot = i => ratio(i) <= 1 / 3
const need = i => `<span class="lv to${hot(i) ? ' hot' : ''}" aria-hidden="true"><i style="width:${Math.max(2, Math.min(100, ratio(i) * 100)).toFixed(1)}%"></i></span><span class="pc">${Math.round(ratio(i) * 100)}%</span>`
const level = i => `<span class="lv${low(i) ? ' low' : ''}" aria-hidden="true"><i style="width:${Math.min(100, stock.get(i.sku) / i.safe / 2.5 * 100).toFixed(1)}%"></i></span>`
const nm = i => `<span class="nm"><b>${esc(i.name)}</b> <span>${esc(i.spec)}</span></span>`
const seg = (name, opts, cur, label) => `<div class="seg" role="radiogroup" aria-label="${label}">${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${String(v) === String(cur) ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`
const loc = l => `<span class="loc"><b>${l[0]}</b>${l.slice(2)}</span>`
const C39 = { 0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100', A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000', F: '001011000', G: '000001101', H: '100001100', I: '001001100', J: '000011100', K: '100000011', L: '001000011', M: '101000010', N: '000010011', O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110', U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000', Z: '011010000', '-': '010000101', '*': '010010100' }
const bars = s => { let x = 0, d = ''; for (const c of `*${s}*`) { const p = C39[c] || C39['-']; for (let k = 0; k < 9; k++) { const w = p[k] === '1' ? 3 : 1; if (k % 2 === 0) d += `M${x} 0h${w}v10h${-w}z`; x += w } x++ } return `<svg class="bc" viewBox="0 0 ${x - 1} 10" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>` }
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + nf(Math.abs(n))
const logRow = (m, withName, when) => `<tr><td class="when">${when}</td><td class="kind k-${m.kind}"><span>${KIND[m.kind]}</span></td>${withName ? `<td class="grow"><a href="#items/${m.sku}">${nm(BY.get(m.sku))}</a></td>` : ''}<td class="who">${esc([m.who, m.note].filter(Boolean).join('，'))}</td><td class="num"><b>${signed(m.n)}</b></td><td class="num dim after">${nf(m.after)}</td></tr>`
const download = (name, rows) => { const s = '﻿' + rows.map(r => r.map(c => { c = String(c); return /[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c }).join(',')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(`已匯出 ${rows.length - 1} 筆，檔名 ${name}`) }

const view = $('#view'), title = $('#title'), app = $('#app'), wide = matchMedia('(min-width: 1180px)'), narrow = matchMedia('(max-width: 759px)')
const ui = { bay: 'HB-0830', q: '', cat: 'all', only: false, sort: 'loc', dir: 1, sku: null, kind: 'in', log: 'all', logN: 40, zone: 'A', range: 90, countDone: null }
const V = {}

/* ---------- 總覽 ---------- */
V.overview = () => {
  const L = ITEMS.filter(low).sort((a, b) => ratio(a) - ratio(b) || days(a) - days(b)), total = ITEMS.reduce((s, i) => s + stock.get(i.sku) * i.cost, 0), last = moves.slice(-6).reverse()
  const d30 = day0(Date.now()) - 30 * 864e5, n30 = k => nf(moves.filter(m => m.t >= d30 && m.kind === k).length)
  return {
    title: L.length ? `${L.length} 項該補貨` : '目前沒有缺貨',
    html: (L.length ? `<table class="t short"><thead><tr><th class="c-loc">儲位</th><th>品名</th><th class="c-lv">現有 ÷ 安全量</th><th class="num">現有</th><th class="num c-safe">安全量</th><th class="num c-days">還能撐</th><th><span class="sr">補貨</span></th></tr></thead><tbody>${L.map(i => `<tr${hot(i) ? ' class="hot"' : ''}><td class="c-loc">${loc(i.loc)}</td><td class="grow"><a href="#items/${i.sku}">${nm(i)}</a></td><td class="c-lv">${need(i)}</td><td class="num q low"><span class="v">${nf(stock.get(i.sku))}</span><small>${i.unit}</small></td><td class="num dim c-safe">${nf(i.safe)}</td><td class="num c-days">${Number.isFinite(days(i)) ? `${days(i)} 天` : '沒有出貨'}</td><td class="act"><a class="btn quiet small" href="#move/in/${i.sku}/${suggest(i)}" aria-label="${esc(full(i))} 進貨 ${nf(suggest(i))} ${i.unit}">補 ${nf(suggest(i))} ${i.unit}</a></td></tr>`).join('')}</tbody></table>`
      : '<p class="empty">每一項都在安全量以上。</p>')
      + `<dl class="sum"><div><dt>商品</dt><dd>${ITEMS.length}<small>項</small></dd></div><div><dt>庫存金額</dt><dd>${nf(total)}<small>元</small></dd></div><div><dt>近 30 天進貨</dt><dd>${n30('in')}<small>筆</small></dd></div><div><dt>近 30 天出貨</dt><dd>${n30('out')}<small>筆</small></dd></div></dl>`
      + `<div class="h"><h3>最近進出</h3><a class="link" href="#log">全部紀錄</a></div><table class="t log last"><tbody>${last.map(m => logRow(m, true, `${md(m.t)} ${hm(m.t)}`)).join('')}</tbody></table>`,
    csv: () => download(`補貨清單-${ymd(Date.now())}.csv`, [['貨號', '品名', '規格', '儲位', '現有', '安全量', '建議進貨', '單位'], ...L.map(i => [i.sku, i.name, i.spec, i.loc, stock.get(i.sku), i.safe, suggest(i), i.unit])]),
  }
}

/* ---------- 商品 ---------- */
const COLS = [['name', '品名', i => full(i)], ['sku', '貨號', i => i.sku], ['loc', '儲位', i => i.loc], ['qty', '現有', i => stock.get(i.sku)], ['safe', '安全量', i => i.safe], ['lv', '水位', i => stock.get(i.sku) / i.safe]]
const norm = s => s.toLowerCase().replace(/[×x*＊]/g, 'x').replace(/[\s\-－]/g, '')
function found() {
  const q = ui.q.trim().split(/\s+/).map(norm).filter(Boolean), f = COLS.find(c => c[0] === ui.sort)[2]
  return ITEMS.filter(i => (ui.cat === 'all' || i.cat === +ui.cat) && (!ui.only || low(i)) && q.every(w => norm(i.sku + i.name + i.spec + i.loc + CATS[i.cat]).includes(w)))
    .sort((a, b) => { const x = f(a), y = f(b); return (typeof x === 'number' ? x - y : x.localeCompare(y, 'zh-Hant-TW', { numeric: true })) * ui.dir || a.loc.localeCompare(b.loc) })
}
const listRows = L => L.length ? L.map(i => `<tr data-sku="${i.sku}" tabindex="-1" aria-selected="${i.sku === ui.sku}"><td class="grow">${nm(i)}</td><td class="c-sku">${i.sku}</td><td class="c-loc">${loc(i.loc)}</td><td class="num q${low(i) ? ' low' : ''}"><span class="v">${nf(stock.get(i.sku))}</span><small>${i.unit}</small></td><td class="num dim c-safe">${nf(i.safe)}</td><td class="c-lv">${level(i)}</td></tr>`).join('') : `<tr class="none"><td colspan="6">找不到${ui.q.trim() ? `「${esc(ui.q.trim())}」` : '符合的商品'}。<button type="button" class="link" data-act="clear">清除條件</button></td></tr>`
function drawList() {
  const b = $('#rows'); if (!b) return; const L = found(); b.innerHTML = listRows(L); $('#found').textContent = L.length === ITEMS.length ? `${L.length} 項` : `${L.length} 項，共 ${ITEMS.length} 項`
  const r = $('tr[aria-selected=true]', b) || $('tr[data-sku]', b); if (r) r.tabIndex = 0
  $$('th[data-sort]').forEach(h => h.setAttribute('aria-sort', h.dataset.sort === ui.sort ? (ui.dir > 0 ? 'ascending' : 'descending') : 'none'))
}
V.items = ([sku]) => {
  if (sku && !BY.has(sku)) { history.replaceState(0, '', '#items'); sku = null }
  if (sku) ui.sku = sku; else if (wide.matches) ui.sku ??= 'HB-0830'
  const alone = sku && !wide.matches
  const list = `<div class="find"><input id="q" type="search" placeholder="品名、規格、貨號、儲位" aria-label="搜尋商品" value="${esc(ui.q)}" autocomplete="off" enterkeyhint="search"><label class="check"><input type="checkbox" id="only"${ui.only ? ' checked' : ''}><span>只看該補的</span></label></div>
   <div class="cats">${seg('cat', [['all', '全部'], ...CATS.map((c, k) => [k, c])], ui.cat, '分類')}</div>
   <div class="meta"><span id="found" aria-live="polite"></span><label class="sortby">排序 <select id="sortby">${[['loc1', '儲位'], ['lv1', '水位低的在前'], ['qty-1', '數量多的在前'], ['qty1', '數量少的在前'], ['name1', '品名'], ['sku1', '貨號']].map(([v, t]) => `<option value="${v}"${v === ui.sort + ui.dir ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
   <table class="t items" aria-label="商品"><thead><tr>${COLS.map(([k, t]) => `<th data-sort="${k}" class="c-${k}${['qty', 'safe'].includes(k) ? ' num' : ''}"><button type="button">${t}</button></th>`).join('')}</tr></thead><tbody id="rows"></tbody></table>`
  return {
    title: alone ? BY.get(sku).name : '商品', back: alone,
    html: alone ? `<div class="detail solo">${detail(sku)}</div>` : `<div class="split"><div class="list">${list}</div>${wide.matches ? `<div class="detail" id="detail">${detail(ui.sku)}</div>` : ''}</div>`,
    after() { drawList(); chart() },
    csv: () => download(`庫存-${ymd(Date.now())}.csv`, [['貨號', '品名', '規格', '分類', '儲位', '現有', '單位', '安全量', '單價', '金額'], ...(alone ? [BY.get(sku)] : found()).map(i => [i.sku, i.name, i.spec, CATS[i.cat], i.loc, stock.get(i.sku), i.unit, i.safe, i.cost, Math.round(stock.get(i.sku) * i.cost)])]),
  }
}
function detail(sku) {
  const i = BY.get(sku), q = stock.get(sku), L = moves.filter(m => m.sku === sku).slice(-8).reverse(), d = days(i)
  return `<div class="d-head"><h3>${esc(i.name)}<span>${esc(i.spec)}</span></h3><p class="big${low(i) ? ' low' : ''}"><b>${nf(q)}</b>${i.unit}</p></div>
  <p class="say">${low(i) ? `比安全量少 ${nf(i.safe - q)} ${i.unit}${Number.isFinite(d) ? `，照最近的速度還能撐 ${d} 天` : ''}。` : Number.isFinite(d) ? `照最近的速度還能撐 ${d} 天。` : '最近 30 天沒有出貨。'}</p>
  <div class="two">${low(i) ? `<a class="btn" href="#move/in/${sku}/${suggest(i)}">進貨</a><a class="btn quiet" href="#move/out/${sku}">出貨</a>` : `<a class="btn" href="#move/out/${sku}">出貨</a><a class="btn quiet" href="#move/in/${sku}">進貨</a>`}</div>
  <div class="ch-head"><p id="read" aria-live="polite"></p>${seg('range', [[30, '30 天'], [90, '90 天']], ui.range, '期間')}</div>
  <div class="chart" id="chart" data-sku="${sku}" tabindex="0" role="group" aria-label="${esc(full(i))} 庫存折線，左右鍵看每一天"></div>
  <dl class="spec"><div><dt>儲位</dt><dd>${loc(i.loc)}</dd></div><div class="s-code"><dt>貨號</dt><dd>${bars(i.sku)}<span>${i.sku}</span></dd></div><div><dt>安全量</dt><dd>${nf(i.safe)} ${i.unit}</dd></div><div><dt>包裝</dt><dd>每${i.packName} ${nf(i.pack)} ${i.unit}</dd></div></dl>
  <table class="t log mini"><thead><tr><th>日期</th><th>類型</th><th>來源去處</th><th class="num">數量</th><th class="num">結餘</th></tr></thead><tbody>${L.map(m => logRow(m, false, md(m.t))).join('')}</tbody></table>`
}
/* 折線：一天一階，高度是當天收工時的數量 */
let chartRO
function chart() {
  chartRO?.disconnect(); const box = $('#chart'); if (!box) return
  const i = BY.get(box.dataset.sku), N = ui.range, t0 = day0(Date.now()), ms = moves.filter(m => m.sku === i.sku), pts = []
  const at = k => { const d = new Date(t0); d.setDate(d.getDate() - (N - 1 - k)); return +d }
  for (let k = 0, p = 0, q = i.open; k < N; k++) { const a = at(k), e = new Date(a).setHours(24, 0, 0, 0); let n = 0, o = 0, adj = 0; while (p < ms.length && ms[p].t < e) { q = ms[p].after; if (ms[p].t >= a) { if (ms[p].kind === 'in') n += ms[p].n; else if (ms[p].kind === 'out') o -= ms[p].n; else adj += ms[p].n } p++ } pts.push({ a, q, n, o, adj }) }
  const top = Math.max(i.safe, ...pts.map(x => x.q)), mag = 10 ** Math.floor(Math.log10(top)), max = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12].map(m => m * mag).find(m => m >= top * 1.04)
  let cur = -1, g
  const lo = pts.reduce((a, x) => x.q < a.q ? x : a), idle = () => { $('#read').innerHTML = `<span>${md(lo.a)} 最低</span><b>${nf(lo.q)}</b>${i.unit}` }
  const read = k => { const x = pts[k], e = [x.n && `進 ${nf(x.n)}`, x.o && `出 ${nf(x.o)}`, x.adj && `盤點 ${signed(x.adj)}`].filter(Boolean).join('，'); $('#read').innerHTML = `<span>${k === N - 1 ? '今天' : md(x.a)}</span><b>${nf(x.q)}</b>${i.unit}${e ? `<span>${e}</span>` : ''}` }
  function draw() {
    if (!box.isConnected) return
    const W = box.clientWidth, H = box.clientHeight, r = 48, t = 12, b = 26, X = k => (W - r) * k / (N - 1), Y = v => t + (H - t - b) * (1 - v / max); g = { W, X, Y, r }
    let d = `M0 ${Y(pts[0].q).toFixed(1)}`; for (let k = 1; k < N; k++) d += `H${X(k).toFixed(1)}V${Y(pts[k].q).toFixed(1)}`
    const ticks = N === 90 ? [0, 30, 60, 89] : [0, 10, 20, 29], near = v => Math.abs(Y(v) - Y(i.safe)) < 15
    box.innerHTML = `<svg width="${W}" height="${H}" aria-hidden="true"><g class="ax"><line x2="${W - r}" y1="${Y(0)}" y2="${Y(0)}"/><line x2="${W - r}" y1="${Y(max)}" y2="${Y(max)}"/><text x="${W}" y="${Y(0) + 4}" text-anchor="end">${near(0) ? '' : 0}</text><text x="${W}" y="${Y(max) + 5}" text-anchor="end">${near(max) ? '' : nf(max)}</text>${ticks.map((k, n) => `<text x="${X(k)}" y="${H - 4}" text-anchor="${n === 0 ? 'start' : n === 3 ? 'end' : 'middle'}">${k === N - 1 ? '今天' : md(pts[k].a)}</text>`).join('')}</g><line class="safe" x2="${W - r}" y1="${Y(i.safe)}" y2="${Y(i.safe)}"/><rect class="safe-b" x="${W - r + 6}" y="${Y(i.safe) - 9}" width="${r - 6}" height="18"/><text class="safe-t" x="${W - 4}" y="${Y(i.safe) + 4}" text-anchor="end">${nf(i.safe)}</text><path class="ln" d="${d}"/><circle class="end" r="4" cx="${X(N - 1)}" cy="${Y(pts[N - 1].q)}"/><g class="cur" display="none"><line y1="${t}" y2="${Y(0)}"/><circle r="4.5"/></g></svg>`
    mark()
  }
  function mark() { const c = $('.cur', box); if (!c) return; box.classList.toggle('on', cur >= 0); if (cur < 0) { c.setAttribute('display', 'none'); idle(); return } c.removeAttribute('display'); const x = g.X(cur); $('line', c).setAttribute('x1', x); $('line', c).setAttribute('x2', x); $('circle', c).setAttribute('cx', x); $('circle', c).setAttribute('cy', g.Y(pts[cur].q)); read(cur) }
  const move = e => { const R = box.getBoundingClientRect(); cur = Math.max(0, Math.min(N - 1, Math.round((e.clientX - R.left) / (g.W - g.r) * (N - 1)))); mark() }
  box.onpointermove = move; box.onpointerdown = move; box.onpointerleave = e => { if (e.pointerType === 'mouse') { cur = -1; mark() } }
  box.onkeydown = e => { const s = { ArrowLeft: -1, ArrowRight: 1, PageUp: -7, PageDown: 7, Home: -999, End: 999 }[e.key]; if (s) { e.preventDefault(); cur = Math.max(0, Math.min(N - 1, (cur < 0 ? N - 1 : cur) + s)); mark() } else if (e.key === 'Escape') { cur = -1; mark() } }
  box.onblur = () => { cur = -1; mark() }
  chartRO = new ResizeObserver(draw); chartRO.observe(box); draw()
}

/* ---------- 登記 ---------- */
const form = { sku: null, n: '', who: '', note: '' }; let done = null
V.move = ([kind, sku, n]) => {
  if (kind === 'done') { if (done) return finish() } else ui.kind = kind === 'out' ? 'out' : 'in'
  if (sku && BY.has(sku)) { form.sku = sku; form.n = /^\d{1,6}$/.test(n || '') ? String(+n) : ''; form.note = '' }
  if (sku || kind === 'done') history.replaceState(0, '', '#move/' + ui.kind)
  const who = ui.kind === 'in' ? FROM : TO; if (!who.includes(form.who)) form.who = who[0]
  return {
    title: '登記', nocsv: true,
    html: `<form class="reg" id="reg" novalidate autocomplete="off">
     <div class="reg-l"><div class="f">${seg('kind', [['in', '進貨'], ['out', '出貨']], ui.kind, '進貨或出貨')}</div>
      <div class="f pick"><label for="item">商品</label><input id="item" type="text" role="combobox" aria-expanded="false" aria-controls="opts" aria-autocomplete="list" aria-describedby="item-e" placeholder="品名、規格或貨號" value="${form.sku ? esc(full(BY.get(form.sku))) : ''}"><ul id="opts" role="listbox" aria-label="商品" hidden></ul><p class="err" id="item-e" role="alert"></p></div>
      <div class="f qty"><label for="n">數量</label><div class="n"><input id="n" type="text" inputmode="numeric" maxlength="7" placeholder="0" aria-describedby="n-e"><span id="unit"></span></div><p class="err" id="n-e" role="alert"></p><div class="packs" id="packs"></div></div>
      <div class="pad" id="pad" role="group" aria-label="數字鍵">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '00', 0, 'del'].map(k => `<button type="button" data-k="${k}">${k === 'del' ? '刪除' : k}</button>`).join('')}</div>
      <div class="f"><span class="lab">${ui.kind === 'in' ? '來源' : '去處'}</span>${seg('who', who.map(w => [w, w]), form.who, ui.kind === 'in' ? '來源' : '去處')}</div>
      <div class="f"><label for="note">備註</label><input id="note" type="text" maxlength="40" placeholder="可不填" value="${esc(form.note)}"></div>
     </div>
     <div class="reg-r" id="after"></div>
    </form>`,
    after: regInit,
  }
}
const bar = (i, q, a) => { const m = Math.max(i.safe * 2.5, a, q), pc = v => (Math.max(0, v) / m * 100).toFixed(2); return `<div class="af-b" aria-hidden="true"><i class="was" style="width:${pc(Math.max(q, a))}%"></i><i class="now${a < i.safe ? ' low' : ''}" style="width:${pc(Math.min(a, q))}%"></i><u style="left:${pc(i.safe)}%"><span>安全量 ${nf(i.safe)}</span></u></div>` }
function finish() {
  const { sku, n, kind, before } = done, i = BY.get(sku), q = stock.get(sku)
  return {
    title: kind === 'in' ? '已進貨' : '已出貨', nocsv: true,
    html: `<div class="reg"><div class="fin"><p class="fin-i">${nm(i)}</p><p class="big"><b>${signed(n)}</b>${i.unit}</p>${bar(i, before, q)}<p class="fin-s">原本 ${nf(before)}，現在 ${nf(q)} ${i.unit}，放在 ${i.loc}。${low(i) ? `<br><span class="low">比安全量少 ${nf(i.safe - q)} ${i.unit}，記得補貨。</span>` : ''}</p><div class="two"><a class="btn" href="#move/${kind}">再登記一筆</a><a class="btn quiet" href="#items/${sku}">看這項的進出</a></div></div><div class="fin-r"><h3>這項最近的進出</h3><table class="t log mini"><tbody>${moves.filter(m => m.sku === sku).slice(-6).reverse().map(m => logRow(m, false, md(m.t))).join('')}</tbody></table></div></div>`,
  }
}
const calc = () => { const i = BY.get(form.sku), n = +form.n || 0, q = i ? stock.get(form.sku) : 0; return { i, n, q, a: ui.kind === 'in' ? q + n : q - n, over: !!i && ui.kind === 'out' && n > q } }
function regInit() {
  const it = $('#item'), n = $('#n'), ul = $('#opts'), reg = $('#reg'), touch = () => narrow.matches; let hot = -1, L = [], tried = false
  const setN = v => { form.n = v.replace(/\D/g, '').replace(/^0+/, '').slice(0, 6); n.value = form.n ? nf(+form.n) : ''; tried = false; draw() }
  function draw() {
    const { i, n: k, q, a, over } = calc(), word = KIND[ui.kind]
    $('#unit').textContent = i ? i.unit : ''
    $('#packs').innerHTML = i ? [1, 5].map(x => `<button type="button" data-add="${x * i.pack}">加 ${x} ${i.packName}<small>${nf(x * i.pack)} ${i.unit}</small></button>`).join('') + `<button type="button" data-add="0"${form.n ? '' : ' disabled'}>清除</button>` : ''
    n.setAttribute('aria-invalid', over || (tried && !k)); $('#n-e').innerHTML = over ? `${i.loc} 只有 ${nf(q)} ${i.unit}，出不了 ${nf(k)} ${i.unit}。${q ? `<button type="button" class="link" data-fit="${q}">改成 ${nf(q)} ${i.unit}</button>` : '要先進貨才能出。'}` : tried && !k ? '還沒填數量。' : ''
    $('#after').innerHTML = (i ? `<p class="af-h">${k && !over ? word + '後' : '現有'}</p><p class="big${(over ? q : a) < i.safe ? ' low' : ''}"><b>${nf(over ? q : a)}</b>${i.unit}</p>
      ${bar(i, q, over ? q : a)}
      <dl class="spec">${k && !over ? `<div><dt>現有</dt><dd>${nf(q)} ${i.unit}</dd></div><div><dt>${word}</dt><dd>${signed(ui.kind === 'in' ? k : -k)} ${i.unit}</dd></div>` : `<div><dt>還能撐</dt><dd>${Number.isFinite(days(i)) ? days(i) + ' 天' : '沒有出貨'}</dd></div>`}<div><dt>儲位</dt><dd>${loc(i.loc)}</dd></div></dl>
      <p class="af-s">${over ? '<span>數量超過現有庫存，</span><span>這筆還不能登記。</span>' : k && a < i.safe ? `登記後會比安全量少 ${nf(i.safe - a)} ${i.unit}。` : ''}</p>` : '<p class="af-h">先選一項商品。</p>') + `<button class="btn wide" type="submit"${over ? ' aria-disabled="true"' : ''}>${i && k && !over ? `${word} ${nf(k)} ${i.unit}` : `登記${word}`}</button>`
  }
  const close = () => { ul.hidden = true; it.setAttribute('aria-expanded', false); it.removeAttribute('aria-activedescendant'); hot = -1 }
  const heat = () => { $$('li', ul).forEach((l, k) => l.setAttribute('aria-selected', k === hot)); const l = $('#o' + hot); if (l) { it.setAttribute('aria-activedescendant', l.id); const a = l.offsetTop, b = a + l.offsetHeight; if (a < ul.scrollTop) ul.scrollTop = a; else if (b > ul.scrollTop + ul.clientHeight) ul.scrollTop = b - ul.clientHeight } }
  const open = q => {
    const w = q.trim().split(/\s+/).map(norm).filter(Boolean); L = ITEMS.filter(i => w.every(x => norm(i.sku + full(i) + i.loc).includes(x))); hot = L.length && w.length ? 0 : -1
    ul.innerHTML = L.length ? L.map((i, k) => `<li role="option" id="o${k}" data-k="${k}">${nm(i)}<span class="num${low(i) ? ' low' : ''}">${nf(stock.get(i.sku))} ${i.unit}</span></li>`).join('') : `<li class="none">找不到「${esc(q.trim())}」。也可以打貨號，像 HB-0830。</li>`; ul.hidden = false; ul.scrollTop = 0; it.setAttribute('aria-expanded', true); heat()
  }
  const choose = i => { form.sku = i.sku; it.value = full(i); $('#item-e').textContent = ''; close(); draw(); touch() ? it.blur() : n.focus() }
  const revert = () => { close(); it.value = form.sku ? full(BY.get(form.sku)) : '' }
  it.onfocus = () => { it.select(); open('') }; it.oninput = () => open(it.value); it.onblur = () => setTimeout(() => { if (document.activeElement !== it && it.isConnected) revert() }, 120)
  it.onclick = () => { if (ul.hidden) open('') }
  it.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ul.hidden) return open(''); if (L.length) { hot = hot < 0 && e.key === 'ArrowUp' ? L.length - 1 : (hot + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length; heat() } }
    else if (e.key === 'Enter') { e.preventDefault(); if (!ul.hidden && L[hot]) choose(L[hot]) } else if (e.key === 'Escape' && !ul.hidden) { e.preventDefault(); revert() }
  }
  ul.onpointerdown = e => { if (e.pointerType === 'mouse') e.preventDefault() }; ul.onmousedown = e => e.preventDefault(); ul.onclick = e => { const l = e.target.closest('li[data-k]'); if (l) choose(L[+l.dataset.k]) }
  // 手機用頁面上的大數字鍵，不叫出系統鍵盤
  n.inputMode = touch() ? 'none' : 'numeric'
  n.oninput = () => { const tail = n.value.length - n.selectionStart; setN(n.value); const p = Math.max(0, n.value.length - tail); n.setSelectionRange(p, p) }
  reg.onclick = e => {
    const d = e.target.closest('button')?.dataset; if (!d) return; const keep = () => { if (!touch()) n.focus() }
    if (d.k) setN(d.k === 'del' ? form.n.slice(0, -1) : form.n.length + d.k.length > 6 ? form.n : form.n + d.k)
    else if (d.add) { setN(d.add === '0' ? '' : String(Math.min(999999, (+form.n || 0) + +d.add))); keep() } else if (d.fit) { setN(d.fit); keep() }
  }
  reg.onchange = e => { if (e.target.name === 'kind') { history.replaceState(0, '', '#move/' + e.target.value); route(false); $('input[name=kind]:checked').focus() } else if (e.target.name === 'who') form.who = e.target.value }
  $('#note').oninput = e => form.note = e.target.value
  reg.onsubmit = e => {
    e.preventDefault(); const { i, n: k, q, over } = calc()
    if (!i) { $('#item-e').textContent = '還沒選商品。'; $('.pick').scrollIntoView({ block: 'nearest' }); if (!touch()) it.focus(); return }
    if (!k || over) { tried = true; draw(); $('.qty').scrollIntoView({ block: 'nearest' }); n.focus({ preventScroll: true }); return }
    const d = ui.kind === 'in' ? k : -k; commit(ui.kind, [{ sku: i.sku, n: d }], form.who, form.note.trim()); done = { sku: i.sku, n: d, kind: ui.kind, before: q }; Object.assign(form, { n: '', note: '', sku: null }); location.hash = '#move/done'
  }
  setN(form.n)
}

/* ---------- 盤點 ---------- */
const ZONES = ['A', 'B', 'C', 'D', 'E'], BYLOC = [...ITEMS].sort((a, b) => a.loc < b.loc ? -1 : 1)
V.count = () => {
  if (ui.countDone) {
    const r = ui.countDone; ui.countDone = null
    return { title: '盤點完成', nocsv: true, html: `<div class="fin wide"><p class="fin-s">${r.zone} 區點了 ${r.n} 項，${r.lines.length ? `改了 ${r.lines.length} 項。` : '全部和帳上一樣。'}</p>${r.lines.length ? `<table class="t"><thead><tr><th>品名</th><th class="num">原本</th><th class="num">現在</th><th class="num">差異</th></tr></thead><tbody>${r.lines.map(l => `<tr><td class="grow">${nm(BY.get(l.sku))}</td><td class="num dim">${nf(stock.get(l.sku) - l.n)}</td><td class="num">${nf(stock.get(l.sku))}</td><td class="num"><b>${signed(l.n)}</b></td></tr>`).join('')}</tbody></table>` : ''}<div class="two"><a class="btn" href="#count">點 ${ui.zone} 區</a><a class="btn quiet" href="#log">看紀錄</a></div></div>` }
  }
  const L = BYLOC.filter(i => i.loc[0] === ui.zone)
  return {
    title: '盤點', nocsv: true,
    html: `${seg('zone', ZONES.map(z => [z, z + ' 區']), ui.zone, '儲位區')}<table class="t count"><thead><tr><th class="c-loc">儲位</th><th>品名</th><th class="num c-book">帳上</th><th class="num">實際</th><th class="num diff">差異</th></tr></thead><tbody>${L.map(i => `<tr><td class="c-loc">${loc(i.loc)}</td><td class="grow">${nm(i)}<span class="bk">${i.loc}，帳上 ${nf(stock.get(i.sku))} ${i.unit}</span></td><td class="num c-book">${nf(stock.get(i.sku))}<small>${i.unit}</small></td><td class="num"><input data-sku="${i.sku}" inputmode="numeric" maxlength="6" autocomplete="off" enterkeyhint="next" aria-label="${esc(full(i))} 實際數量，帳上 ${stock.get(i.sku)}" value="${esc(store.draft[i.sku] ?? '')}"></td><td class="num diff"></td></tr>`).join('')}</tbody></table><div class="count-foot"><p id="cs" aria-live="polite"></p><div class="two"><button type="button" class="btn quiet" id="same">其餘都相符</button><button type="button" class="btn" id="apply">完成盤點</button></div></div>`,
    after() {
      const ins = $$('.count input'), val = x => store.draft[x.dataset.sku], diff = x => val(x) == null ? null : +val(x) - stock.get(x.dataset.sku)
      const sum = () => { let n = 0, k = 0; ins.forEach(x => { const d = diff(x), c = $('.diff', x.closest('tr')); c.textContent = d == null ? '' : d ? signed(d) : '相符'; c.classList.toggle('low', !!d); if (d != null) { n++; if (d) k++ } }); $('#cs').textContent = n ? `點了 ${n} 項，共 ${L.length} 項${k ? `，${k} 項有差異` : ''}` : `${ui.zone} 區共 ${L.length} 項`; $('#same').disabled = n === L.length; $('#apply').disabled = !n; return n }
      ins.forEach((x, k) => {
        x.oninput = () => { x.value = x.value.replace(/\D/g, ''); if (x.value) store.draft[x.dataset.sku] = x.value; else delete store.draft[x.dataset.sku]; save(); sum() }; x.onfocus = () => x.select()
        x.onkeydown = e => { const s = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); (ins[k + s] || (s > 0 ? $('#apply') : x)).focus() } }
      })
      $('#same').onclick = () => { ins.forEach(x => { if (!x.value) { x.value = stock.get(x.dataset.sku); store.draft[x.dataset.sku] = x.value } }); save(); sum(); $('#apply').focus() }
      $('#apply').onclick = () => { const n = sum(), lines = ins.map(x => ({ sku: x.dataset.sku, n: diff(x) })).filter(l => l.n); L.forEach(i => delete store.draft[i.sku]); if (lines.length) commit('adj', lines, `${ui.zone} 區盤點`); else save(); ui.countDone = { zone: ui.zone, n, lines }; ui.zone = ZONES[(ZONES.indexOf(ui.zone) + 1) % 5]; route(); title.focus({ preventScroll: true }) }
      sum()
    },
  }
}

/* ---------- 紀錄 ---------- */
V.log = () => {
  const L = moves.filter(m => ui.log === 'all' || m.kind === ui.log).reverse(), S = L.slice(0, ui.logN); let d = ''
  return {
    title: '紀錄',
    html: `${seg('log', [['all', '全部'], ['in', '進貨'], ['out', '出貨'], ['adj', '盤點']], ui.log, '類型')}${L.length ? `<table class="t log full"><thead><tr><th>時間</th><th>類型</th><th>品名</th><th class="who">來源去處</th><th class="num">數量</th><th class="num">結餘</th></tr></thead><tbody>${S.map(m => { const k = ymd(m.t), h = k === d ? '' : `<tr class="day"><th colspan="6" scope="rowgroup">${k === ymd(Date.now()) ? '今天' : `${md(m.t)}（${'日一二三四五六'[new Date(m.t).getDay()]}）`}</th></tr>`; d = k; return h + logRow(m, true, hm(m.t)) }).join('')}</tbody></table>${S.length < L.length ? '<button type="button" class="btn quiet more" data-act="more">再看 40 筆</button>' : ''}` : '<p class="empty">還沒有盤點過。點完一區後，差異會記在這裡。</p>'}<div class="own"><button type="button" class="text" data-act="reset">還原成原本的資料</button><p><span>資料只存在</span><span>這台裝置。</span></p></div>`,
    csv: () => download(`進出紀錄-${ymd(Date.now())}.csv`, [['日期', '時間', '類型', '貨號', '品名', '規格', '數量', '單位', '結餘', '來源去處', '備註'], ...L.map(m => { const i = BY.get(m.sku); return [ymd(m.t), hm(m.t), KIND[m.kind], i.sku, i.name, i.spec, m.n, i.unit, m.after, m.who, m.note || ''] })]),
  }
}

/* ---------- 換頁 ---------- */
let now, jump = true, listY = 0, at = 'overview'
const hash = () => location.hash.slice(1), isV = s => !!V[s.split('/')[0]]
const appTop = () => app.getBoundingClientRect().top + scrollY, go = (top, smooth) => scrollTo({ top, behavior: smooth && !calm() ? 'smooth' : 'instant' })
function route(move = true) {
  if (isV(hash())) at = hash()
  const [name, ...a] = at.split('/'), y0 = appTop(), away = scrollY < y0 - 4 || scrollY > y0 + app.offsetHeight - 120
  now = V[name](a); if (isV(hash())) at = hash(); view.innerHTML = now.html; view.dataset.v = name; title.textContent = now.title; $('[data-act=back]').hidden = !now.back; $('#csv').hidden = !!now.nocsv
  $$('[data-nav]').forEach(n => n.dataset.nav === name ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'))
  now.after?.()
  if (move && isV(hash())) go(appTop(), !jump && away)
  home(); lift()
}
addEventListener('hashchange', e => {
  if (!isV(hash())) { if (!hash()) go(0, true); return }
  if (Date.now() - tAt > 600) $('#toast').classList.remove('on')
  const wasList = /#items$/.test(e.oldURL), toList = /#items$/.test(e.newURL) && /#items\//.test(e.oldURL), inApp = scrollY >= appTop() - 4
  if (wasList) listY = scrollY
  route()
  if (toList && !wide.matches) { go(Math.max(listY, appTop())); $(`tr[data-sku="${ui.sku}"]`)?.focus({ preventScroll: true }) } else if (inApp) title.focus({ preventScroll: true })
})
// 寬畫面：清單不動，只換右邊
function pick(sku, focus) { if (!BY.has(sku)) return; ui.sku = sku; $$('#rows tr[data-sku]').forEach(r => { const s = r.dataset.sku === sku; r.setAttribute('aria-selected', s); r.tabIndex = s ? 0 : -1; if (s && focus) { r.focus({ preventScroll: true }); r.scrollIntoView({ block: 'nearest' }) } }); $('#detail').innerHTML = detail(sku); chart(); history.replaceState(0, '', '#items/' + sku) }

const WK = '日一二三四五六'
function home() {
  const t = Date.now(), n = ITEMS.filter(low).length, last = moves.at(-1)
  $('#k-low').textContent = n ? `${n} 項` : '都夠'
  $('#k-loc').textContent = `${ITEMS.length} 格`
  $('#k-last').textContent = `${ymd(last.t) === ymd(t) ? '今天' : md(last.t)} ${hm(last.t)}`
  $('#k-bc').innerHTML = `${bars(ymd(t).replace(/-/g, ''))}<span>${ymd(t).replace(/-/g, ' ')}</span>`
  $('#k-day').innerHTML = `${md(t)}<small>（${WK[new Date(t).getDay()]}）</small>`
  $('#rack').innerHTML = ZONES.map(z => `<div class="zone"><b>${z}</b><div class="bays">${BYLOC.filter(i => i.loc[0] === z).map(i => `<button type="button" data-bay="${i.sku}" aria-pressed="${i.sku === ui.bay}"${low(i) ? ' class="low"' : ''} aria-label="${i.loc} ${esc(full(i))}，${nf(stock.get(i.sku))} ${i.unit}${low(i) ? '，低於安全量' : ''}">${i.loc.slice(2)}</button>`).join('')}</div></div>`).join('')
  $('#trail-rows').innerHTML = moves.slice(-8).reverse().map(m => logRow(m, true, `${md(m.t)} ${hm(m.t)}`)).join('')
  label()
}
function label() {
  const i = BY.get(ui.bay), q = stock.get(i.sku)
  $('#lbl').innerHTML = `<p class="lbl-n">${esc(i.name)}</p><p class="lbl-s">${esc(i.spec)}</p><div class="lbl-b"><div class="code">${bars(i.sku)}<span>${i.sku}</span></div><p class="lbl-q${low(i) ? ' low' : ''}"><b>${nf(q)}</b>${i.unit}</p><p class="lbl-l">${i.loc}</p></div>`
  $('#lbl-act').innerHTML = `<a class="btn" href="#items/${i.sku}">看這一項的進出</a><a class="btn quiet" href="#move/${low(i) ? 'in' : 'out'}/${i.sku}">登記${low(i) ? '進貨' : '出貨'}</a>`
}

const ACT = {
  undo, reset, csv: () => now.csv?.(), back: () => { location.hash = '#items' }, more: () => { ui.logN += 40; const y = scrollY; route(false); go(y) },
  clear: () => { ui.q = ''; ui.cat = 'all'; ui.only = false; route(false); $('#q').focus({ preventScroll: true }) },
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-top]')) { e.preventDefault(); history.replaceState(0, '', location.pathname); go(0, true); return }
  const sec = e.target.closest('a[data-go]'), bay = e.target.closest('[data-bay]')
  if (sec) { e.preventDefault(); const t = $(sec.getAttribute('href')); go(t.getBoundingClientRect().top + scrollY, true); t.focus({ preventScroll: true }); return }
  if (bay) { ui.bay = bay.dataset.bay; $$('[data-bay]').forEach(b => b.setAttribute('aria-pressed', b === bay)); label(); return }
  const same = e.target.closest('a[href^="#"]'); if (same) { if (same.getAttribute('href') === location.hash) { e.preventDefault(); route() } return }
  const b = e.target.closest('[data-act]'), r = e.target.closest('#rows tr[data-sku]'), h = e.target.closest('th[data-sort]')
  if (b) ACT[b.dataset.act]?.()
  else if (r) wide.matches ? pick(r.dataset.sku) : location.hash = '#items/' + r.dataset.sku
  else if (h) { const k = h.dataset.sort; ui.sort === k ? ui.dir *= -1 : (ui.sort = k, ui.dir = 1); drawList() }
})
view.addEventListener('input', e => { if (e.target.id === 'q') { ui.q = e.target.value; drawList() } })
view.addEventListener('change', e => {
  const t = e.target, keep = () => { const n = t.name, v = t.value; route(false); $(`input[name="${n}"][value="${v}"]`)?.focus({ preventScroll: true }) }
  if (t.name === 'cat') { ui.cat = t.value; drawList() } else if (t.id === 'only') { ui.only = t.checked; drawList() } else if (t.id === 'sortby') { const [, k, d] = t.value.match(/^([a-z]+)(-?1)$/); ui.sort = k; ui.dir = +d; drawList() }
  else if (t.name === 'range') { ui.range = +t.value; chart() } else if (t.name === 'log') { ui.log = t.value; ui.logN = 40; keep() } else if (t.name === 'zone') { ui.zone = t.value; keep() }
})
view.addEventListener('keydown', e => {
  const r = e.target.closest?.('#rows tr[data-sku]'), s = { ArrowDown: 1, ArrowUp: -1, Home: -999, End: 999, PageDown: 10, PageUp: -10 }[e.key], L = $$('#rows tr[data-sku]')
  const to = t => { if (!t) return; if (wide.matches) return pick(t.dataset.sku, true); L.forEach(x => x.tabIndex = -1); t.tabIndex = 0; t.focus() }
  if (e.target.id === 'q' && e.key === 'ArrowDown') { e.preventDefault(); to(L[0]) }
  else if (r && s) { e.preventDefault(); to(L[Math.max(0, Math.min(L.length - 1, L.indexOf(r) + s))]) }
  else if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); wide.matches ? $('#detail .btn').focus() : location.hash = '#items/' + r.dataset.sku }
})
addEventListener('keydown', e => {
  const f = document.activeElement, typing = /INPUT|SELECT|TEXTAREA/.test(f?.tagName) && f.value !== '' && !/radio|checkbox/.test(f.type)
  if ($('#ask').open) return
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !typing && store.ops.length) { e.preventDefault(); undo() }
  else if (e.key === '/' && !typing && $('#q')) { e.preventDefault(); $('#q').focus() }
})
function reset() {
  const n = store.ops.length, d = $('#ask'); $('#ask-p').innerHTML = n ? `<span>你登記的 ${n} 筆會全部清掉，</span><span>清掉就找不回來。</span>` : '<span>你還沒有登記過，</span><span>資料本來就是原本的樣子。</span><span>盤點填到一半的數字會清掉。</span>'; d.returnValue = 'no'; d.showModal()
  d.onclose = () => { if (d.returnValue !== 'yes') return; store = fresh(); redo = done = null; Object.assign(form, { sku: null, n: '', who: '', note: '' }); Object.assign(ui, { q: '', cat: 'all', only: false, sort: 'loc', dir: 1 }); save(); build(); syncUndo(); location.hash === '#overview' ? route() : location.hash = '#overview'; toast('已還原成原本的資料') }
}
addEventListener('storage', e => { if (e.key === KEY || e.key === null) { load(); syncUndo(); if (!/^(INPUT|SELECT)$/.test(document.activeElement?.tagName)) route(false) } })
wide.addEventListener('change', () => { if (view.dataset.v === 'items') route(false) })

// 內容捲到標題列底下時，標題列才畫底線
const stuck = () => $('.bar').classList.toggle('stuck', view.getBoundingClientRect().top < $('.bar').getBoundingClientRect().bottom - 1)
addEventListener('scroll', stuck, { passive: true })
load(); syncUndo(); if (V[location.hash.slice(1).split('/')[0]]) { history.scrollRestoration = 'manual'; addEventListener('load', () => go(appTop()), { once: true }) }
route(); jump = false
