// 四戶的平面。單位公尺，x 由西往東，y 由水邊往後；坪數全部由座標算出
const PING = 3.305785
const E = .25, I = .12 // 外牆、隔間牆厚

// 房間 [名稱, x0, y0, x1, y1]；同一間有兩塊就寫兩次
// 門 [軸, 位置, 起點, 寬, 開向, 鉸鏈在哪一端]；開口 [軸, 位置, 起點, 終點]
export const UNITS = {
  '1w': {
    name: '一樓西', w: 9.15, d: 11, out: ['水邊平台', 3], x: -10.35,
    line: '客廳在西，餐桌在東，兩邊都貼著水。',
    layout: [2, 2, 2],
    rooms: [['客廳', 0, 0, 5.35, 6], ['餐廚', 5.35, 0, 9.15, 6], ['玄關走道', 0, 6, 9.15, 7.15], ['主臥', 0, 7.15, 3.85, 11], ['主浴', 3.85, 9, 5.75, 11], ['客浴', 3.85, 7.15, 5.75, 9], ['次臥', 5.75, 7.15, 9.15, 11]],
    open: [['h', 6, .6, 2.2], ['v', 5.35, 0, 6], ['h', 6, 5.9, 8.4]],
    doors: [['h', 7.15, 2.75, .85, 1, 1], ['v', 3.85, 9.25, .75, -1, 0], ['h', 7.15, 4.45, .75, 1, 0], ['h', 7.15, 6, .85, 1, 0], ['v', 9.15, 6.1, .95, -1, 0, 'main']],
    win: [['h', 11, .9, 3], ['h', 11, 6.5, 8.5], ['v', 0, 8.2, 9.9]],
    glass: [[0, 9.15, 4]],
    items: [['sofa', 1.45, 3.1, 3.4, 1.15, 0], ['rug', 1.1, 1.1, 4.1, 2.6], ['table', 2.35, 1.5, 1.6, .75], ['dine', 5.75, 2.6, 2.4, 1, 3], ['counter', 6.1, 5.3, 2.95, .64], ['sink', 6.5, 5.42], ['hob', 8.1, 5.42], ['fridge', 5.5, 5.3], ['bed', .95, 8.95, 1.8, 2, 2], ['wardrobe', .14, 7.22, 2.4, .58], ['wc', 4.1, 10.25, 3], ['basin', 4.95, 9.1, .75, .45], ['shower', 4.75, 9.95, .95, .95], ['wc', 4.1, 8.25, 3], ['basin', 5.1, 7.95, .6, .45], ['bed', 6.35, 9.15, 1.5, 1.8, 2], ['wardrobe', 7.1, 7.22, 1.9, .58]],
  },
  '1e': {
    name: '一樓東', w: 8.45, d: 11, out: ['水邊平台', 3], x: 1.9,
    line: '中島正對水面，洗菜也看得到山。',
    layout: [2, 2, 1],
    rooms: [['客餐廚', 0, 0, 8.45, 6], ['玄關走道', 0, 6, 8.45, 7.15], ['次臥', 0, 7.15, 3.05, 11], ['浴室', 3.05, 7.15, 4.75, 11], ['主臥', 4.75, 7.15, 8.45, 11]],
    open: [['h', 6, .6, 2.4], ['h', 6, 6.9, 8.3]],
    doors: [['v', 0, 6.1, .95, 1, 0, 'main'], ['h', 7.15, 2.05, .85, 1, 1], ['h', 7.15, 3.35, .8, 1, 0], ['h', 7.15, 4.95, .85, 1, 0]],
    win: [['h', 11, .7, 2.5], ['h', 11, 5.5, 7.7], ['v', 8.45, 8.2, 9.9], ['h', 11, 3.55, 4.25]],
    glass: [[0, 8.45, 4]],
    items: [['counter', 1.5, 2.4, 3.6, .85], ['stool', 1.75, 1.95, 3, .85, 3], ['sink', 2.1, 2.62], ['hob', 3.9, 2.62], ['counter', .14, 5.3, 6.5, .64], ['fridge', .2, 5.3], ['sofa', 6.95, 2.2, 1.2, 2.9, 1], ['table', 5.7, 3.1, .75, 1.2], ['bed', .7, 8.9, 1.5, 2, 2], ['wardrobe', .14, 7.22, 1.7, .58], ['wc', 3.3, 9.3, 3], ['basin', 4.1, 8.35, .55, .85], ['tub', 3.2, 10.12, 1.45, .75], ['bed', 5.75, 8.9, 1.8, 2, 2], ['wardrobe', 6.1, 7.22, 2.2, .58]],
  },
  '2w': {
    name: '二樓西', w: 10.35, d: 11, out: ['水側陽台', 1.3], x: -11.95,
    line: '最大的一戶。主臥在屋子最西邊，懸在水上。',
    layout: [3, 2, 2],
    rooms: [['主臥', 0, 0, 5.65, 4.15], ['更衣室', 3.05, 4.15, 5.65, 6], ['主浴', 0, 4.15, 3.05, 6], ['客廳', 5.65, 0, 10.35, 6], ['走道', 0, 6, 5.65, 7.15], ['次臥一', 0, 7.15, 2.85, 11], ['次臥二', 2.85, 7.15, 5.65, 11], ['餐廚', 5.65, 6, 10.35, 9.05], ['餐廚', 7.55, 9.05, 10.35, 11], ['客浴', 5.65, 9.05, 7.55, 11]],
    open: [['h', 6, 5.65, 10.35], ['v', 5.65, 6, 7.15], ['v', 7.55, 9.05, 11, 'none']],
    doors: [['v', 5.65, 3.1, .85, -1, 1], ['h', 4.15, 4.5, .8, 1, 0], ['v', 3.05, 4.9, .75, -1, 0], ['h', 7.15, 1.85, .85, 1, 1], ['h', 7.15, 3, .85, 1, 0], ['h', 9.05, 6.65, .75, -1, 1], ['v', 10.35, 6.15, .95, -1, 0, 'main']],
    win: [['h', 11, .6, 2.3], ['h', 11, 3.4, 5.1], ['v', 0, 8.2, 9.9], ['h', 11, 8, 9.9]],
    glass: [[0, 5.65, 3], [5.65, 10.35, 2]],
    items: [['bed', 1.75, 1.95, 2, 2.1, 2], ['wardrobe', 3.15, 5.36, 2.1, .58], ['tub', .16, 5.15, 1.6, .75], ['wc', .3, 4.35, 3], ['basin', 1.3, 4.24, 1.2, .48], ['sofa', 6.2, 3.05, 3.1, 1.1, 0], ['rug', 5.95, 1.1, 3.7, 2.5], ['table', 7.05, 1.55, 1.4, .7], ['dine', 6.6, 6.9, 1.9, .95, 2], ['counter', 7.75, 10.3, 2.45, .64], ['counter', 9.6, 7.9, .64, 2.4], ['sink', 8.3, 10.42], ['hob', 9.72, 8.5], ['fridge', 9.6, 7.25], ['bed', .65, 9, 1.4, 1.9, 2], ['wardrobe', .14, 7.22, 1.5, .58], ['bed', 3.55, 9, 1.4, 1.9, 2], ['wardrobe', 4, 7.22, 1.55, .58], ['wc', 5.9, 10.3, 3], ['basin', 6, 9.18, .55, .42], ['shower', 6.6, 10, .85, .88]],
  },
  '2e': {
    name: '二樓東', w: 10.23, d: 11, out: ['水側陽台', 1.3], x: -1.48,
    line: '一間臥房，一整面書牆，其餘全部打開。',
    layout: [1, 2, 1], notch: [0, 6.3, 3.38, 11],
    rooms: [['客餐廳', 0, 0, 10.23, 6.3], ['玄關走道', 3.38, 6.3, 10.23, 7.4], ['主臥', 6.4, 7.4, 10.23, 11], ['浴室', 3.38, 7.4, 6.4, 9.35], ['廚房', 3.38, 9.35, 6.4, 11, 'x']],
    open: [],
    doors: [],
    win: [],
    glass: [[0, 10.23, 5]],
    items: [],
  },
}
// 二樓東：廚房放在前段，後段是浴室與儲藏
Object.assign(UNITS['2e'], {
  rooms: [['客廳', 0, 0, 4.4, 6.3], ['餐廚書房', 4.4, 0, 10.23, 6.3], ['玄關走道', 3.38, 6.3, 10.23, 7.4], ['儲藏室', 3.38, 7.4, 4.95, 11], ['浴室', 4.95, 7.4, 6.75, 11], ['主臥', 6.75, 7.4, 10.23, 11]],
  open: [['v', 4.4, 0, 6.3], ['h', 6.3, 3.38, 4.3]],
  doors: [['v', 3.38, 6.38, .95, 1, 0, 'main'], ['h', 7.4, 3.65, .8, 1, 0], ['h', 7.4, 5.2, .8, 1, 0], ['h', 7.4, 6.95, .85, 1, 0]],
  win: [['h', 11, 7.4, 9.4], ['v', 10.23, 8.4, 9.9], ['h', 11, 5.5, 6.2]],
  items: [['sofa', .25, 1.5, 1.1, 2.9, 3], ['rug', 1.1, 1.3, 2.6, 3.3], ['table', 1.95, 2.3, .75, 1.3], ['dine', 5.1, 1.9, 2.2, .95, 3], ['counter', 9.45, .6, .64, 4.2], ['sink', 9.57, 1.4], ['hob', 9.57, 3.2], ['fridge', 9.45, 4.8], ['shelf', 4.4, 5.86, 5.68, .36], ['wc', 5.2, 9.35, 3], ['basin', 6.1, 8.4, .55, .85], ['tub', 5.1, 10.12, 1.5, .75], ['bed', 7.6, 8.9, 1.8, 2, 2], ['wardrobe', 8.1, 7.47, 2, .58], ['shelf', 3.5, 9.9, 1.34, .95]],
})

const LABEL = {
  '1w': { 客廳: [2.7, 5.1], 餐廚: [7.4, 4.55], 主臥: [1.9, 8.38], 次臥: [7.1, 8.5], 主浴: [4.4, 9.62], 客浴: [5.14, 7.62] },
  '1e': { 客餐廚: [4.2, 4.35], 次臥: [1.45, 8.35], 浴室: [3.6, 8.68], 主臥: [6.65, 8.35] },
  '2w': { 主臥: [2.75, 1.1], 更衣室: [3.85, 4.72], 主浴: [1.9, 4.98], 客廳: [7.75, 5.05], 走道: [2.2, 6.58], 次臥一: [1.35, 8.4], 次臥二: [4.25, 8.4], 餐廚: [8.6, 9.6], 客浴: [6.95, 9.6] },
  '2e': { 客廳: [2.4, 5.5], 餐廚書房: [6.6, 4.3], 玄關走道: [6.8, 6.85], 儲藏室: [4.16, 9.1], 浴室: [5.55, 8.82], 主臥: [8.9, 8.48] },
}
const f = n => +n.toFixed(3)
export const ping = m2 => m2 / PING
export const fmt = n => n.toFixed(1)
export function facts(id) {
  const u = UNITS[id], rooms = new Map()
  for (const [n, a, b, c, d] of u.rooms) rooms.set(n, (rooms.get(n) || 0) + (c - a) * (d - b))
  const inside = [...rooms.values()].reduce((a, b) => a + b, 0), raw = [...rooms].map(([name, m2]) => { const t = ping(m2) * 10; return { name, n: Math.floor(t), r: t % 1 } })
  let rest = Math.round(ping(inside) * 10) - raw.reduce((a, b) => a + b.n, 0); for (const x of [...raw].sort((a, b) => b.r - a.r)) if (rest-- > 0) x.n++
  const list = raw.map(x => ({ name: x.name, ping: x.n / 10 }))
  return { ...u, id, list, inside: ping(inside), outside: ping(u.w * u.out[1]) }
}

// 畫成線稿。水在下方，跟站在水邊看房子的方向一致
export function draw(id) {
  const u = UNITS[id], o = u.out[1], Y = y => f(u.d - y), X = f, s = []
  const rect = (x, y, w, h, c, r = 0) => `<rect class="${c}" x="${X(x)}" y="${f(u.d - y - h)}" width="${f(w)}" height="${f(h)}"${r ? ` rx="${r}"` : ''}/>`
  const line = (a, b, c, d, k) => `<path class="${k}" d="M${X(a)} ${Y(b)}L${X(c)} ${Y(d)}"/>`
  const nt = u.notch
  // 房間底色（滑過名單時亮起）
  for (const [n, a, b, c, d] of u.rooms) s.push(`<rect class="area-r" data-room="${n}" x="${X(a)}" y="${Y(d)}" width="${f(c - a)}" height="${f(d - b)}"/>`)
  // 平台或陽台
  s.push(rect(0, -o, u.w, o, 'deck')); for (let y = .6; y < o - .05; y += .6) s.push(line(0, -y, u.w, -y, 'hair'))
  if (o > 2) for (let x = 1.2; x < u.w; x += 1.2) s.push(line(x, 0, x, -o, 'hair'))
  // 家具
  const it = { // 一律先畫在左下原點
    rug: ([x, y, w, h]) => rect(x, y, w, h, 'hair'),
    table: ([x, y, w, h]) => rect(x, y, w, h, 'thin', .03),
    shelf: ([x, y, w, h]) => { let g = rect(x, y, w, h, 'thin'); const v = w > h; for (let k = .6; k < (v ? w : h) - .1; k += .6) g += v ? line(x + k, y, x + k, y + h, 'hair') : line(x, y + k, x + w, y + k, 'hair'); return g },
    sofa: ([x, y, w, h, r]) => { const b = .26, v = h > w, n = 3; let g = rect(x, y, w, h, 'thin', .08); if (!v) { g += r === 0 ? rect(x, y + h - b, w, b, 'thin', .06) : rect(x, y, w, b, 'thin', .06); for (let i = 1; i < n; i++) g += line(x + w * i / n, y, x + w * i / n, y + h - b, 'hair') } else { g += r === 1 ? rect(x + w - b, y, b, h, 'thin', .06) : rect(x, y, b, h, 'thin', .06); for (let i = 1; i < n; i++) g += r === 1 ? line(x, y + h * i / n, x + w - b, y + h * i / n, 'hair') : line(x + b, y + h * i / n, x + w, y + h * i / n, 'hair') } return g },
    dine: ([x, y, w, h, n]) => { let g = ''; for (let i = 0; i < n; i++) { const c = x + w * (i + .5) / n - .22; g += rect(c, y - .34, .44, .42, 'thin', .07) + rect(c, y + h - .08, .44, .42, 'thin', .07) } return g + rect(x, y, w, h, 'thin fill', .03) },
    stool: ([x, y, w, st, n]) => Array.from({ length: n }, (_, i) => `<circle class="thin" cx="${X(x + .45 + i * st * 1.05)}" cy="${Y(y + .1)}" r=".17"/>`).join(''),
    counter: ([x, y, w, h]) => rect(x, y, w, h, 'thin fill'),
    sink: ([x, y]) => rect(x, y, .46, .4, 'hair', .05) + `<circle class="hair" cx="${X(x + .23)}" cy="${Y(y + .2)}" r=".03"/>`,
    hob: ([x, y]) => [[.1, .1], [.36, .1], [.1, .32], [.36, .32]].map(([a, b]) => `<circle class="hair" cx="${X(x + a)}" cy="${Y(y + b)}" r=".09"/>`).join(''),
    fridge: ([x, y]) => rect(x, y, .64, .64, 'thin fill') + line(x, y, x + .64, y + .64, 'hair'),
    wardrobe: ([x, y, w, h]) => { let g = rect(x, y, w, h, 'thin') + line(x, y + h / 2, x + w, y + h / 2, 'hair'); for (let k = .12; k < w - .05; k += .16) g += line(x + k, y + .12, x + k + .04, y + h - .12, 'hair'); return g },
    bed: ([x, y, w, h]) => rect(x, y, w, h, 'thin fill', .05) + rect(x + .1, y + h - .5, w / 2 - .15, .38, 'hair', .08) + rect(x + w / 2 + .05, y + h - .5, w / 2 - .15, .38, 'hair', .08) + line(x, y + h - .68, x + w, y + h - .68, 'hair') + line(x, y + h - .95, x + w, y + h - .95, 'hair'),
    wc: ([x, y]) => rect(x, y - .02, .17, .42, 'thin', .03) + `<ellipse class="thin" cx="${X(x + .40)}" cy="${Y(y + .19)}" rx=".25" ry=".18"/>`,
    basin: ([x, y, w, h]) => rect(x, y, w, h, 'thin') + `<ellipse class="hair" cx="${X(x + w / 2)}" cy="${Y(y + h / 2)}" rx="${f(Math.min(.2, w * .36))}" ry="${f(Math.min(.2, h * .34))}"/>`,
    shower: ([x, y, w, h]) => rect(x, y, w, h, 'thin') + line(x, y, x + w, y + h, 'hair') + line(x, y + h, x + w, y, 'hair'),
    tub: ([x, y, w, h]) => rect(x, y, w, h, 'thin') + rect(x + .07, y + .07, w - .14, h - .14, 'hair', .2),
  }
  for (const [k, ...a] of u.items) s.push(it[k](a))
  // 牆：先收集每條線段，再扣掉門窗與開口
  const seg = [], add = (ax, p, a, b, t) => { if (b - a > .01) seg.push([ax, p, a, b, t]) }, seen = new Set()
  const out = (ax, p, a, b) => nt ? (ax === 'v' && p === 0 && a < nt[1] ? [[ax, p, a, Math.min(b, nt[1])]] : ax === 'h' && p === u.d ? [[ax, p, Math.max(a, nt[2]), b]] : [[ax, p, a, b]]) : [[ax, p, a, b]]
  const O = [['v', 0, 0, u.d], ['v', u.w, 0, u.d], ['h', u.d, 0, u.w]].flatMap(q => out(...q)); if (nt) O.push(['h', nt[1], 0, nt[2]], ['v', nt[2], nt[1], u.d])
  const isOut = (ax, p, a, b) => O.some(q => q[0] === ax && Math.abs(q[1] - p) < .01 && a >= q[2] - .01 && b <= q[3] + .01)
  for (const [, a, b, c, d] of u.rooms) for (const q of [['v', a, b, d], ['v', c, b, d], ['h', b, a, c], ['h', d, a, c]]) { if (q[0] === 'h' && q[1] === 0) continue; const key = q.join(); if (seen.has(key) || isOut(...q)) continue; seen.add(key); add(...q, I) }
  for (const q of O) add(...q, E)
  const cuts = [...u.open.map(q => [q[0], q[1], q[2], q[3]]), ...u.doors.map(q => [q[0], q[1], q[2], q[2] + q[3]]), ...u.win.map(q => [q[0], q[1], q[2], q[3]])]
  const wall = []
  for (const [ax, p, a, b, t] of seg) {
    let parts = [[a, b]]
    for (const c of cuts) if (c[0] === ax && Math.abs(c[1] - p) < .01) parts = parts.flatMap(([m, n]) => c[3] <= m || c[2] >= n ? [[m, n]] : [[m, Math.max(m, c[2])], [Math.min(n, c[3]), n]].filter(r => r[1] - r[0] > .005))
    for (const [m, n] of parts) { const h = t / 2, e0 = m === a ? h : 0, e1 = n === b ? h : 0, m2 = Math.max(m - e0, ax === 'v' && m === 0 ? 0 : -h); wall.push(ax === 'v' ? [p - h, m2, t, n + e1 - m2] : [m2, p - h, n + e1 - m2, t]) }
  }
  s.push(`<path class="mass" d="${wall.map(([x, y, w, h]) => `M${X(x)} ${Y(y)}h${f(w)}v${f(-h)}h${f(-w)}z`).join('')}"/>`)
  // 開口的虛線（天花上的樑線）
  for (const [ax, p, a, b, k] of u.open) if (k !== 'none') s.push(ax === 'v' ? line(p, a, p, b, 'dash') : line(a, p, b, p, 'dash'))
  // 窗
  const win = (ax, p, a, b, t) => ax === 'h' ? rect(a, p - t / 2, b - a, t, 'win') + line(a, p, b, p, 'thin') : rect(p - t / 2, a, t, b - a, 'win') + line(p, a, p, b, 'thin')
  for (const [ax, p, a, b] of u.win) s.push(win(ax, p, a, b, E))
  for (const [a, b, n] of u.glass) { s.push(win('h', 0, a + (a === 0 ? E / 2 : I / 2), b - (b === u.w ? E / 2 : I / 2), .1)); for (let i = 1; i < n; i++) s.push(rect(a + (b - a) * i / n - .03, -.07, .06, .14, 'mass')) }
  // 門：門扇與弧線
  for (const [ax, p, a, w, dir, end] of u.doors) {
    const h = end ? a + w : a, t = end ? a : a + w, sw = (ax === 'v' ? (dir > 0) !== !!end : (dir > 0) === !!end) ? 0 : 1
    s.push(ax === 'h' ? `<path class="door" d="M${X(h)} ${Y(p)}L${X(h)} ${Y(p + dir * w)}A${w} ${w} 0 0 ${sw ? 0 : 1} ${X(t)} ${Y(p)}"/>` : `<path class="door" d="M${X(p)} ${Y(h)}L${X(p + dir * w)} ${Y(h)}A${w} ${w} 0 0 ${sw ? 0 : 1} ${X(p)} ${Y(t)}"/>`)
  }
  // 房名與尺寸
  const big = new Map(); for (const r of u.rooms) { const A = (r[3] - r[1]) * (r[4] - r[2]), q = big.get(r[0]); if (!q || q.A < A) big.set(r[0], { A, x: (r[1] + r[3]) / 2, y: (r[2] + r[4]) / 2, w: r[3] - r[1] }) }
  const spot = LABEL[id]
  for (const [n, r] of big) { const [x, y] = spot[n] || [r.x, r.y]; s.push(`<text class="rn" data-room="${n}" x="${X(x)}" y="${f(u.d - y + .1)}">${n}</text>`) }
  s.push(`<text class="rn" x="${X(u.w / 2)}" y="${f(u.d + o / 2 + .1)}">${u.out[0]}</text>`)
  const dim = (a, b, at, ax) => { const c = Math.round((b - a) * 100), m = (a + b) / 2, k = .09; return ax === 'x' ? `<path class="dim" d="M${X(a)} ${at}H${X(b)}M${X(a - k)} ${f(at + k)}l${2 * k} ${-2 * k}M${X(b - k)} ${f(at + k)}l${2 * k} ${-2 * k}"/><text class="dn" x="${X(m)}" y="${f(at - .16)}">${c}</text>` : `<path class="dim" d="M${at} ${Y(a)}V${Y(b)}M${f(at - k)} ${f(u.d - a + k)}l${2 * k} ${-2 * k}M${f(at - k)} ${f(u.d - b + k)}l${2 * k} ${-2 * k}"/><text class="dn" transform="translate(${f(at - .16)} ${Y(m)}) rotate(-90)">${c}</text>` }
  const xs = [...new Set(u.glass.flatMap(g => [g[0], g[1]]).concat(u.rooms.filter(r => r[2] === 0).flatMap(r => [r[1], r[3]])))].sort((a, b) => a - b), ys = [0, ...new Set(u.rooms.filter(r => r[3] === u.w).map(r => r[4]))].sort((a, b) => a - b)
  for (let i = 1; i < xs.length; i++) s.push(dim(xs[i - 1], xs[i], -.62, 'x')); if (xs.length > 2) s.push(dim(0, u.w, -1.2, 'x'))
  const yl = [...new Set([0, ...u.rooms.filter(r => r[1] === 0).map(r => r[4]), nt ? u.d : u.d])].sort((a, b) => a - b)
  for (let i = 1; i < yl.length; i++) s.push(dim(yl[i - 1], yl[i], -.62, 'y')); s.push(dim(0, u.d, -1.2, 'y')); s.push(dim(-o, 0, -.62, 'y'))
  return { svg: s.join(''), w: u.w, d: u.d, o }
}
