// PaperStage: crumpled office paper in raw WebGL2. One sheet = one hierarchical crease network (successive
// fragmentation of the rectangle), folded once per seed with position-based dynamics into keyframes flat..ball.
//
//   const s = new PaperStage(canvas, {quality: 'high' | 'medium' | 'low'})
//   s.setSheet(0, {before, after, aspect})        aspect = width / height; before / after may be null (blank paper)
//   s.prepare(seed, aspect)                       optional: run the one-off fold solve early
//   s.render([{sheet, x, y, w, rx, ry, rz, crumple, seed, light, shadow, bounce}])
// x, y = centre, w = flat width, all CSS px of the canvas. Rotations act like CSS rotateX() rotateY() rotateZ().
// light = relief strength (default 1), shadow = backdrop shadow opacity (default 1),
// bounce = [r, g, b] 0..1 linear, optional backdrop colour that reflects into the folds.

const KEYS = 21
const QUALITY = {
  high: { key: 12, sky: 16, cols: 7, tile: 320, floor: 320, dpr: 2, map: 2048 },
  medium: { key: 9, sky: 11, cols: 5, tile: 256, floor: 256, dpr: 1.75, map: 1536 },
  low: { key: 7, sky: 5, cols: 4, tile: 224, floor: 192, dpr: 1.5, map: 1024 }
}
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }
const random = s => {
  let a = (Math.imul(s | 0, 2654435761) ^ 0x9e3779b9) >>> 0
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}

// ---------------------------------------------------------------- crease network
function cut(P, nx, ny, d) {              // split a convex polygon by the line n.p = d
  const A = [], B = [], S = []
  for (let i = 0; i < P.length; i++) {
    const p = P[i], q = P[(i + 1) % P.length], a = nx * p[0] + ny * p[1] - d, b = nx * q[0] + ny * q[1] - d
    ;(a < 0 ? A : B).push(p)
    if (a < 0 !== b < 0) { const t = a / (a - b), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; A.push(m); B.push(m); S.push(m) }
  }
  return S.length === 2 ? { A, B, S } : null
}
function measure(p) {                     // area, centroid, long axis
  let a = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0; const P = p.pts
  for (let i = 0; i < P.length; i++) { const u = P[i], v = P[(i + 1) % P.length], c = u[0] * v[1] - v[0] * u[1]; a += c / 2; x += (u[0] + v[0]) * c / 6; y += (u[1] + v[1]) * c / 6 }
  x /= a; y /= a
  for (const q of P) { const dx = q[0] - x, dy = q[1] - y; xx += dx * dx; yy += dy * dy; xy += dx * dy }
  p.area = Math.abs(a); p.x = x; p.y = y; p.dir = .5 * Math.atan2(2 * xy, xx - yy)
  return p
}
function fragment(polys, count, R, segs, level) {
  while (polys.length < count) {
    let best = 0, bv = -1
    for (let i = 0; i < polys.length; i++) { const v = polys[i].area * polys[i].luck; if (v > bv) { bv = v; best = i } }
    const p = polys[best], ang = p.dir + (R() - .5) * 2.2, off = (R() - .5) * .42 * Math.sqrt(p.area)
    const nx = Math.cos(ang), ny = Math.sin(ang), c = cut(p.pts, nx, ny, nx * p.x + ny * p.y + off)
    if (!c) { p.luck *= .5; continue }
    const len = Math.sqrt(p.area), tilt = (R() < .5 ? -1 : 1) * (.3 + .7 * R()) * level * p.rough * Math.min(1.6, Math.pow(len * 12, .5)), at = nx * p.x + ny * p.y + off
    const kid = (pts, s) => measure({ pts, luck: .25 + 1.6 * R() * R(), macro: p.macro, rough: p.rough, bends: level ? [...p.bends, [nx, ny, at, s * tilt, 1 / (.55 * len)]] : [] })
    segs.push([c.S[0], c.S[1], Math.sqrt(p.area), nx, ny])
    polys[best] = kid(c.A, -1); polys.push(kid(c.B, 1))
  }
  return polys
}
function delaunay(P) {
  const n = P.length, V = [...P, [-60, -50], [60, -50], [0, 70]]
  const tri = (a, b, c) => {
    const [ax, ay] = V[a], bx = V[b][0] - ax, by = V[b][1] - ay, cx = V[c][0] - ax, cy = V[c][1] - ay, d = 2 * (bx * cy - by * cx)
    const ux = (cy * (bx * bx + by * by) - by * (cx * cx + cy * cy)) / d, uy = (bx * (cx * cx + cy * cy) - cx * (bx * bx + by * by)) / d
    return { v: d > 0 ? [a, b, c] : [a, c, b], x: ax + ux, y: ay + uy, r: ux * ux + uy * uy }
  }
  let T = [tri(n, n + 1, n + 2)]
  for (let i = 0; i < n; i++) {
    const E = new Map(), keep = []
    for (const t of T) {
      const dx = V[i][0] - t.x, dy = V[i][1] - t.y
      if (dx * dx + dy * dy < t.r * (1 - 1e-11)) for (let k = 0; k < 3; k++) { const a = t.v[k], b = t.v[(k + 1) % 3], key = Math.min(a, b) * 8192 + Math.max(a, b); E.has(key) ? E.delete(key) : E.set(key, [a, b]) }
      else keep.push(t)
    }
    for (const [a, b] of E.values()) keep.push(tri(a, b, i))
    T = keep
  }
  return T.map(t => t.v).filter(([a, b, c]) => a < n && b < n && c < n && (V[b][0] - V[a][0]) * (V[c][1] - V[a][1]) - (V[b][1] - V[a][1]) * (V[c][0] - V[a][0]) > 1e-6)
}

// ---------------------------------------------------------------- fold solve (once per seed)
export function fold(seed, aspect) {
  const R = random(seed * 7919 + 13), H = 1 / aspect, unit = Math.sqrt(H), hw = .5, hh = H / 2, step = .047 * unit
  const segs = [], rect = measure({ pts: [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], luck: 1, macro: 0, rough: 1, bends: [] })
  const macro = fragment([rect], 72, R, segs, 0)
  macro.forEach((p, i) => { p.macro = i; p.hull = p.pts; p.rough = .2 + 1.05 * Math.pow(R(), 2) })
  const V = [], add = (x, y, d) => { for (const q of V) { const a = q[0] - x, b = q[1] - y; if (a * a + b * b < d * d) return } V.push([x, y]) }
  const line = (a, b, s, d) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / s)); for (let i = 0; i <= n; i++) add(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, d) }
  rect.pts.forEach((p, i) => line(p, rect.pts[(i + 1) % 4], step, step * .4))
  for (const s of segs) { add(...s[0], step * .42); add(...s[1], step * .42) }
  for (const s of segs) line(s[0], s[1], step * .85, step * .5)
  for (let i = 0; i < 2600; i++) add((R() - .5) * .97, (R() - .5) * .97 * H, step * .88)
  const tris = delaunay(V), n = V.length, m = tris.length
  const inside = (p, x, y) => { for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-9) return false } return true }
  const cell = tris.map(([a, b, c]) => { const x = (V[a][0] + V[b][0] + V[c][0]) / 3, y = (V[a][1] + V[b][1] + V[c][1]) / 3; return Math.max(0, macro.findIndex(p => inside(p.hull, x, y))) })
  // edges, bends and smoothing groups: normals are shared inside a facet and split across creases
  const edge = new Map(), group = new Int32Array(m * 3).map((_, i) => i), find = i => { while (group[i] !== i) i = group[i] = group[group[i]]; return i }
  tris.forEach((t, f) => { for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], key = Math.min(a, b) * 8192 + Math.max(a, b); edge.has(key) ? edge.get(key).push(f, k) : edge.set(key, [f, k]) } })
  const dist2 = (a, b) => Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]), E = [], B = [], near = new Set()
  for (const [key, e] of edge) {
    const a = Math.floor(key / 8192), b = key % 8192; E.push([a, b, dist2(a, b)]); near.add(key)
    if (e.length < 4) continue
    const p = tris[e[0]][(e[1] + 2) % 3], q = tris[e[2]][(e[3] + 2) % 3], crease = cell[e[0]] !== cell[e[2]]
    B.push([p, q, dist2(p, q), crease]); near.add(Math.min(p, q) * 8192 + Math.max(p, q))
    if (!crease) for (const v of [a, b]) { const i = find(e[0] * 3 + tris[e[0]].indexOf(v)), j = find(e[2] * 3 + tris[e[2]].indexOf(v)); group[i] = j }
  }
  const P = new Float64Array(n * 3)
  for (let i = 0; i < n; i++) {
    let z = 0; segs.slice(0, 24).forEach((s, k) => { z += (Math.imul(k + 3, 2654435761) >>> 17 & 1 ? 1 : -1) * Math.abs((V[i][0] - s[0][0]) * s[3] + (V[i][1] - s[0][1]) * s[4]) * s[2] })
    P[i * 3] = V[i][0]; P[i * 3 + 1] = V[i][1]; P[i * 3 + 2] = z * .12 + (R() - .5) * .01
  }
  const pull = (a, b, rest, k, mode) => {  // distance constraint; mode 1 only pushes apart
    a *= 3; b *= 3; const x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], d = Math.sqrt(x * x + y * y + z * z) + 1e-9
    if (mode && d > rest) return
    const s = k * .5 * (d - rest) / d; P[a] += x * s; P[a + 1] += y * s; P[a + 2] += z * s; P[b] -= x * s; P[b + 1] -= y * s; P[b + 2] -= z * s
  }
  const hits = [], gap = step * .74, skip = new Uint8Array(n * n); for (const k of near) skip[Math.floor(k / 8192) * n + k % 8192] = 1
  const order = Int32Array.from({ length: n }, (_, i) => i)
  const collide = () => {                  // sweep along x for the pairs that could touch before the next refresh
    hits.length = 0; const r = gap * 1.25, rr = r * r
    for (let i = 1; i < n; i++) { const v = order[i], x = P[v * 3]; let j = i - 1; while (j >= 0 && P[order[j] * 3] > x) { order[j + 1] = order[j]; j-- } order[j + 1] = v }
    for (let u = 0; u < n; u++) {
      const i = order[u], x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
      for (let w = u + 1; w < n; w++) {
        const j = order[w], dx = P[j * 3] - x; if (dx > r) break
        const dy = P[j * 3 + 1] - y, dz = P[j * 3 + 2] - z; if (dx * dx + dy * dy + dz * dz < rr && !skip[i < j ? i * n + j : j * n + i]) hits.push(i, j)
      }
    }
  }
  const ne = E.length, E0 = Int32Array.from(E, e => e[0]), E1 = Int32Array.from(E, e => e[1]), EL = Float64Array.from(E, e => e[2])
  const nb = B.length, B0 = Int32Array.from(B, b => b[0]), B1 = Int32Array.from(B, b => b[1]), BC = Uint8Array.from(B, b => b[3] ? 1 : 0), BL = Float64Array.from(B, b => b[2]), BB = BL.slice()
  const relax = (iters, soft, angle = -1) => {
    for (let it = 0; it < iters; it++) {
      if (it % 8 === 0) collide()
      for (let i = 0; i < nb; i++) if (!BC[i]) pull(B0[i], B1[i], BL[i], soft); else if (angle >= 0) pull(B0[i], B1[i], BL[i] + (BB[i] - BL[i]) * angle, .25)
      for (let i = 0; i < hits.length; i += 2) pull(hits[i], hits[i + 1], gap, .8, 1)
      for (let i = 0; i < ne; i++) pull(E0[i], E1[i], EL[i], 1)
      for (let i = ne - 1; i >= 0; i--) pull(E0[i], E1[i], EL[i], 1)
    }
  }
  const centre = () => { const c = [0, 0, 0]; for (let i = 0; i < n * 3; i++) c[i % 3] += P[i] / n; for (let i = 0; i < n * 3; i++) P[i] -= c[i % 3] }
  const R1 = .178 * unit, w1 = R() * 6, w2 = R() * 6, tw = (R() - .5) * 1.2, ct = Math.cos(tw), st = Math.sin(tw), press = (v, l) => Math.abs(v) > l ? Math.sign(v) * l : v
  for (let s = 0, S = 90; s < S; s++) {  // a hand pushes the sheet together sideways, then rounds it off
    const t = (s + 1) / S, bx = .56 * unit + (R1 * 1.05 - .56 * unit) * smooth(-.2, .8, t), by = .75 * unit + (R1 * .95 - .75 * unit) * smooth(0, .85, t), bz = (.09 + .12 * t * t) * unit, r = R1 * (3.6 - 2.6 * smooth(.1, 1, t))
    for (let i = 0; i < n * 3; i += 3) {
      let x = press(P[i] * ct - P[i + 1] * st, bx), y = press(P[i] * st + P[i + 1] * ct, by), z = press(P[i + 2], bz)
      const d = Math.hypot(x, y, z) + 1e-9, k = Math.min(1, r / d * (1 + .05 * Math.sin(3 * x / d + w1) + .05 * Math.sin(3.4 * y / d + 2 * z / d + w2)))
      P[i] = (x * ct + y * st) * k; P[i + 1] = (y * ct - x * st) * k; P[i + 2] = z * k
    }
    relax(5, .5); centre()
  }
  relax(30, .5); centre()
  const ball = P.slice(), dist3 = (a, b) => Math.hypot(ball[a * 3] - ball[b * 3], ball[a * 3 + 1] - ball[b * 3 + 1], ball[a * 3 + 2] - ball[b * 3 + 2])
  for (let i = 0; i < nb; i++) BB[i] = Math.min(BL[i], dist3(B0[i], B1[i]))
  const far = []; for (let i = 0; i < n * 2; i++) { const a = Math.floor(R() * n), b = Math.floor(R() * n), d = dist2(a, b); if (d > .18) far.push([a, b, d, dist3(a, b)]) }
  const keys = []; keys[KEYS - 1] = P.slice()
  for (let k = KEYS - 2; k > 0; k--) {
    const c = k / (KEYS - 1), open = Math.pow(c, 1.55), angle = Math.pow(c, 1.15), curl = .16 * smooth(0, .25, c) * (1 - smooth(.5, .9, c))
    for (let r = 0; r < 5; r++) {
      for (const f of far) pull(f[0], f[1], f[2] + (f[3] - f[2]) * open, .17)
      for (let i = 0; i < n; i++) {
        const x = V[i][0], y = V[i][1], e = Math.pow(Math.abs(2 * x), 3) * Math.pow(Math.abs(2 * y / H), 3), q = .06 * (1 - c) + .1 * (1 - smooth(.1, .42, c)), u = 1 - open * .75
        P[i * 3] += (x * u - P[i * 3]) * q; P[i * 3 + 1] += (y * u - P[i * 3 + 1]) * q; P[i * 3 + 2] += (e * curl - P[i * 3 + 2]) * q * 1.4
      }
      relax(5, .35, angle)
    }
    relax(10, .3); centre(); keys[k] = P.slice()
  }
  keys[0] = new Float64Array(n * 3); for (let i = 0; i < n; i++) { keys[0][i * 3] = V[i][0]; keys[0][i * 3 + 1] = V[i][1] }
  for (const [k, v] of [[1, .62], [2, .86]]) for (let i = 0; i < n * 3; i++) keys[k][i] = keys[0][i] + (keys[k][i] - keys[0][i]) * v
  const ids = new Map(), corner = new Int32Array(m * 3); for (let i = 0; i < m * 3; i++) { const g = find(i); if (!ids.has(g)) ids.set(g, ids.size); corner[i] = ids.get(g) }
  const inv = new Float32Array(m * 4)
  tris.forEach((t, f) => { const [a, b, c] = t.map(i => V[i]), x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - a[0], y2 = c[1] - a[1], d = x1 * y2 - x2 * y1; inv.set([y2 / d, -y1 / d, -x2 / d, x1 / d], f * 4) })
  // fine creases: keep fragmenting the same facets and record the slope of every fragment
  const fine = [], leaves = fragment(macro, 700, random(seed * 31 + 7), fine, .34), map = [], lines = []
  for (const p of leaves) { const id = (p.macro * .618034 + .31) % 1; for (let i = 2; i < p.pts.length; i++) for (const q of [p.pts[0], p.pts[i - 1], p.pts[i]]) {
    let gx = 0, gy = 0; for (const b of p.bends) { const t = b[3] * Math.max(0, 1 - Math.abs(b[0] * q[0] + b[1] * q[1] - b[2]) * b[4]); gx += b[0] * t; gy += b[1] * t }
    map.push(q[0], q[1] / H, gx, gy, 0, id)
  } }
  for (const [list, wd] of [[fine, .0011], [segs, .0019]]) for (const s of list) {
    const a = s[0], b = s[1], x = s[3] * wd, y = s[4] * wd, q = [[a[0] - x, a[1] - y], [a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y]]
    for (const i of [0, 1, 2, 0, 2, 3]) lines.push(q[i][0], q[i][1] / H, 0, 0, clamp(s[2] * 3, .25, 1), 0)
  }
  return { n, m, H, tris: new Uint16Array(tris.flat()), corner, groups: ids.size, inv, keys, map: new Float32Array(map), lines: new Float32Array(lines), uv: new Float32Array(tris.flat().flatMap(i => [V[i][0] + .5, V[i][1] / H + .5])) }
}

// ---------------------------------------------------------------- shaders
const HEAD = '#version 300 es\nprecision highp float;precision highp sampler2DArrayShadow;\n'
const MAP_VS = HEAD + 'layout(location=0)in vec2 p;layout(location=1)in vec4 d;out vec4 v;void main(){v=d;gl_Position=vec4(p*2.,0,1);}'
const MAP_FS = HEAD + 'in vec4 v;out vec4 o;void main(){o=vec4(v.xy*.5+.5,v.z,v.w);}'
const SHADOW_VS = HEAD + `layout(location=0)in vec3 p;uniform mat3 uB;uniform vec4 uC;
void main(){vec3 q=(p-uC.xyz)*uB/uC.w;gl_Position=vec4(q.xy,-q.z,1);}`
const SHADOW_FS = HEAD + 'void main(){}'
const LIGHT = HEAD + `#define N %N
#define COLS %C
#define KEY %K
uniform sampler2DArrayShadow uS;uniform mat3 uB[N];uniform float uW[N];uniform vec4 uC,uT;uniform float uLayer,uFlat;
float seen(int i,vec3 q){ // visibility of light i from q (already relative to the bounding sphere)
  vec3 s=q*uB[i];if(max(abs(s.x),abs(s.y))>.995)return 1.;
  vec2 t=vec2(float(i%COLS),float(i/COLS))+clamp(s.xy*.5+.5,uT.z,1.-uT.z);
  return texture(uS,vec4(t*uT.xy,uLayer,.5-.5*s.z));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));} // blurs away cleanly
float grain(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`
const PROJECT = HEAD + `uniform vec4 uP;uniform vec2 uR; // uP: centre px, width px, eye distance in widths; uR: canvas px
vec4 project(vec3 p){float w=1.-p.z/uP.w;vec2 c=uP.xy/uR*2.-1.,q=p.xy*uP.z/uR*2.;return vec4(c.x*w+q.x,-c.y*w-q.y,1.222*w-.667,w);}
`
const PAPER_VS = PROJECT + `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 t;layout(location=3)in vec2 uv;
centroid out vec3 vP,vN,vT;out vec2 vU;void main(){vP=p;vN=n;vT=t;vU=uv;gl_Position=project(p);}`
const PAPER_FS = LIGHT + `centroid in vec3 vP,vN,vT;in vec2 vU;out vec4 o;
uniform sampler2D uBefore,uAfter,uMap,uFibre;uniform vec2 uHas;uniform vec4 uK;uniform vec3 uBounce;uniform float uH;
// uK: crumple, shading amount, fine crease slope, exposure
void main(){
  float c=uK.x;vec4 m=texture(uMap,vU);
  vec3 after=uHas.y>.5?texture(uAfter,vU,-.5).rgb:vec3(.93),col=after;
  if(uK.y>0.){
    bool front=gl_FrontFacing;
    vec3 before=uHas.x>.5?texture(uBefore,vU,-.4).rgb:vec3(.93,.925,.91);
    float k=c-.16*(vU.y*.7+vU.x*.3-.5)-.045*(m.a-.5); // the old ink fades into bare paper and the new print develops, facet by facet
    vec2 fu=vU*vec2(1.,uH);vec3 fib=texture(uFibre,fu*2.).rgb+texture(uFibre,fu.yx*.8).rgb-1.;
    vec3 blank=vec3(.91,.905,.89),ink=k>.40?mix(blank,before,smoothstep(.40,.46,k)):mix(after,blank,smoothstep(.34,.40,k));
    vec3 alb=(front?ink:blank*mix(vec3(1),ink/.93,.07))*(1.+fib.b*.07*uK.y);
    vec3 Ng=normalize(vN),T=normalize(vT-Ng*dot(Ng,vT)),B=cross(Ng,T);
    vec2 s=(m.xy*2.-1.)*uK.z+fib.rg*.16*uK.y;
    vec3 n=normalize(Ng-T*s.x-B*s.y);if(!front){n=-n;Ng=-Ng;}
    vec3 q0=(vP-uC.xyz)/uC.w,q;float j=grain(gl_FragCoord.xy)*6.2832;    vec3 off=Ng*uT.w*1.5;
    float E=0.,Tr=0.,open=0.;
    for(int i=0;i<N;i++){vec3 d=uB[i][2];float g=dot(Ng,d),a=j+float(i)*2.4;q=q0+(T*cos(a)+B*sin(a))*uT.w*.65;
      if(g>0.){float v=seen(i,q+off)*smoothstep(0.,.12,g);E+=uW[i]*max(dot(n,d),0.)*v;open+=uW[i]*g*v;}
      else Tr-=uW[i]*g*seen(i,q-off);}
    E/=uFlat;Tr/=uFlat;open/=uFlat;
    vec3 L=E*vec3(1.,.995,.985);
    L+=Tr*vec3(.30,.275,.235);                       // light through the sheet
    L+=(.10+.10*(1.-min(open,1.)))*vec3(.96,.98,1.); // paper lights paper inside the folds
    L+=uBounce*(.5-.5*n.z)*.45;                      // backdrop colour from below
    L*=uK.w/1.10*(1.-.085*m.b*min(1.,c*7.));
    L=mix(L,1.-.28*exp(-(L-.72)/.28),step(.72,L));
    col=mix(after,alb*L+.032*smoothstep(.75,1.7,E),front?uK.y:1.); // the last term keeps folds visible in black ink
  }
  col=clamp(col,0.,1.);
  o=vec4(mix(col*12.92,1.055*pow(col,vec3(1./2.4))-.055,step(.0031308,col)),1);
}`
const QUAD = 'uniform vec3 uF;out vec3 vP;out vec2 vQ;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=q*.5+.5;vP=vec3(q*uF.x,uF.y);gl_Position='
const GATHER_VS = HEAD + QUAD + 'vec4(q,0,1);}'
const GATHER_FS = LIGHT + `in vec3 vP;in vec2 vQ;out vec4 o;
void main(){vec3 q=vP-uC.xyz;q/=uC.w;float j=ign(gl_FragCoord.xy)*6.2832,E=0.;
  for(int i=0;i<N;i++){vec3 d=uB[i][2];float a=j+float(i)*2.4;E+=uW[i]*d.z*seen(i,q+vec3(cos(a),sin(a),0)*(i<KEY?.035:.06/d.z));}
  o=vec4(1.-E/uFlat);}`
const FLOOR_VS = PROJECT + QUAD + 'project(vP);}'
const FLOOR_FS = HEAD + `in vec3 vP;in vec2 vQ;out vec4 o;uniform vec3 uF;uniform sampler2D uG;uniform vec2 uI;uniform float uPx;
float g(vec2 d){vec2 p=clamp(vQ+d*uPx,uPx,1.-uPx);return texture(uG,vec2(p.x,(p.y+uI.x)/uI.y)).r;}
void main(){float s=g(vec2(0))*.1;for(int i=0;i<10;i++){float a=float(i)*2.4;s+=g(vec2(cos(a),sin(a))*(1.+float(i)*.45))*.09;}
  vec2 e=smoothstep(0.,.08,vQ)*smoothstep(0.,.08,1.-vQ);o=vec4(0,0,0,clamp(pow(s,1.2)*.68*uF.z*e.x*e.y,0.,1.));}`

// ---------------------------------------------------------------- stage
export class PaperStage {
  constructor(canvas, { quality = 'high' } = {}) {
    this.canvas = canvas; this.q = QUALITY[quality] || QUALITY.high
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' })
    if (!gl) throw new Error('WebGL2 is not available')
    this.sheets = []; this.folds = new Map(); this.poses = []; this.layers = 0
    const set = s => s.replace('%N', this.q.key + this.q.sky).replace('%C', this.q.cols).replace('%K', this.q.key)
    this.pMap = this.program(MAP_VS, MAP_FS); this.pShadow = this.program(SHADOW_VS, SHADOW_FS)
    this.pPaper = this.program(PAPER_VS, set(PAPER_FS)); this.pGather = this.program(GATHER_VS, set(GATHER_FS)); this.pFloor = this.program(FLOOR_VS, FLOOR_FS)
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); this.fbo = gl.createFramebuffer(); this.fbo2 = gl.createFramebuffer(); this.empty = gl.createVertexArray()
    this.lights(); this.fibre = this.fibres(); this.blank = this.texture(null); this.resize()
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram(), u = {}
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); gl.deleteShader(h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    for (let i = 0, c = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < c; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a) }
    return { p, u }
  }
  lights() {                              // a softbox at the upper left plus a sky dome, every sample casts a shadow
    const { key, sky } = this.q, B = [], W = [], unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    const push = (d, w) => { const x = unit(cross(Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0], d)), y = cross(d, x); B.push(...x, ...y, ...d); W.push(w) }
    const L = unit([-.55, -.53, .66]), X = unit(cross([0, 1, 0], L)), Y = cross(L, X)
    for (let i = 0; i < key; i++) { const r = .21 * Math.sqrt((i + .5) / key), a = i * 2.39996; push(unit(L.map((v, k) => v + X[k] * r * Math.cos(a) + Y[k] * r * Math.sin(a))), 1 / key) }
    for (let i = 0; i < sky; i++) { const z = 1 - .88 * (i + .5) / sky, r = Math.sqrt(1 - z * z), a = i * 2.39996 + .5, d = [r * Math.cos(a), r * Math.sin(a), z]; push(d, (.55 + .3 * (d[0] * L[0] + d[1] * L[1])) / sky) }
    this.B = new Float32Array(B); this.W = new Float32Array(W); this.flat = W.reduce((s, w, i) => s + w * B[i * 9 + 8], 0)
  }
  texture(src) {                          // sRGB, mipmapped, anisotropic
    const gl = this.gl, t = gl.createTexture(), max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 4096); gl.bindTexture(gl.TEXTURE_2D, t)
    if (src) {
      const w = src.naturalWidth || src.videoWidth || src.width, h = src.naturalHeight || src.videoHeight || src.height, k = Math.min(1, max / Math.max(w, h))
      if (k < 1) { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); src = c }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, src)
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]))
    this.filter(0, 8); return t
  }
  filter(wrap, aniso = 2) {
    const gl = this.gl, T = gl.TEXTURE_2D; gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(T, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE)
    if (this.aniso) gl.texParameterf(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(this.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  }
  fibres() {                              // tiling pulp texture: slope in rg, density in b
    const S = 512, R = random(5), h = new Float32Array(S * S), px = new Uint8Array(S * S * 4), at = (x, y) => h[(y & S - 1) * S + (x & S - 1)]
    for (let i = 0; i < 5200; i++) {
      let x = R() * S, y = R() * S, a = R() * 6.28; const v = (R() - .45) * .5, l = 6 + R() * 26, b = (R() - .5) * .12
      for (let k = 0; k < l; k++) { h[(y & S - 1) * S + (x & S - 1)] += v; x = (x + Math.cos(a) + S) % S; y = (y + Math.sin(a) + S) % S; a += b }
    }
    for (let i = 0; i < S * S; i++) h[i] = h[i] * .8 + (R() - .5) * .25
    for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++) for (const v of [60 * (at(x + 1, y) - at(x - 1, y)), 60 * (at(x, y + 1) - at(x, y - 1)), 70 * at(x, y), 127]) px[o++] = clamp(128 + v, 0, 255)
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); this.filter(gl.REPEAT); return t
  }
  setSheet(i, { before = null, after = null, aspect = Math.SQRT1_2 } = {}) {
    this.drop(this.sheets[i]); this.sheets[i] = { aspect, has: [before ? 1 : 0, after ? 1 : 0], before: before ? this.texture(before) : this.blank, after: after ? this.texture(after) : this.blank }
  }
  drop(s) { if (s) for (const t of [s.before, s.after]) if (t !== this.blank) this.gl.deleteTexture(t) }
  prepare(seed, aspect, solved) {
    const key = seed + '/' + aspect.toFixed(4); if (this.folds.has(key)) return this.folds.get(key)
    const gl = this.gl, T = gl.TEXTURE_2D, f = solved || fold(seed, aspect), M = this.q.map, w = Math.round(M / Math.max(1, f.H)), h = Math.round(M * Math.min(1, f.H))
    f.tex = gl.createTexture(); gl.bindTexture(T, f.tex); gl.texStorage2D(T, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, f.tex, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, null, 0)
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    for (const [k, s, o] of [[0, 2, 0], [1, 4, 8]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, s, gl.FLOAT, false, 24, o) }
    gl.useProgram(this.pMap.p); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE)
    gl.bufferData(gl.ARRAY_BUFFER, f.map, gl.STATIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, f.map.length / 6)
    gl.colorMask(false, false, true, false); gl.bufferData(gl.ARRAY_BUFFER, f.lines, gl.STATIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, f.lines.length / 6); gl.colorMask(true, true, true, true)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteBuffer(buf); gl.deleteVertexArray(vao)
    this.filter(); f.map = f.lines = null; this.folds.set(key, f); return f
  }
  pose(slot, f, it) {                     // interpolate keyframes, rotate, rebuild facet normals: a few thousand vertices, well under 1 ms
    const gl = this.gl, c = clamp(it.crumple || 0, 0, 1), sig = [c, it.rx, it.ry, it.rz].join()
    let s = this.poses[slot]
    if (!s) {
      s = this.poses[slot] = { vao: gl.createVertexArray(), buf: gl.createBuffer(), uv: gl.createBuffer() }; gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.buf)
      for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 36, k * 12) }
      gl.bindBuffer(gl.ARRAY_BUFFER, s.uv); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0)
    }
    if (s.sig === sig && s.f === f) return s
    if (s.f !== f) { gl.bindBuffer(gl.ARRAY_BUFFER, s.uv); gl.bufferData(gl.ARRAY_BUFFER, f.uv, gl.STATIC_DRAW); s.P = new Float32Array(f.n * 3); s.G = new Float32Array(f.groups * 3); s.data = new Float32Array(f.m * 27); s.f = f }
    s.sig = sig
    const t = c * (KEYS - 1), k = Math.min(KEYS - 2, Math.floor(t)), x = t - k, K = i => f.keys[clamp(i, 0, KEYS - 1)], A = K(k - 1), B = K(k), C = K(k + 1), D = K(k + 2), P = s.P, G = s.G, o = s.data, T = f.tris
    const a = x * (-.5 + x * (1 - .5 * x)), b = 1 + x * x * (-2.5 + 1.5 * x), d = x * (.5 + x * (2 - 1.5 * x)), e = x * x * (-.5 + .5 * x)
    const X = it.rx || 0, Y = it.ry || 0, Z = it.rz || 0, sx = Math.sin(X), cx = Math.cos(X), sy = Math.sin(Y), cy = Math.cos(Y), sz = Math.sin(Z), cz = Math.cos(Z), lo = [9, 9, 9], hi = [-9, -9, -9]
    for (let i = 0; i < P.length; i += 3) {
      let u = a * A[i] + b * B[i] + d * C[i] + e * D[i], v = a * A[i + 1] + b * B[i + 1] + d * C[i + 1] + e * D[i + 1], w = a * A[i + 2] + b * B[i + 2] + d * C[i + 2] + e * D[i + 2], q
      q = u * cz - v * sz; v = u * sz + v * cz; u = q; q = u * cy + w * sy; w = w * cy - u * sy; u = q; q = v * cx - w * sx; w = v * sx + w * cx; v = q
      P[i] = u; P[i + 1] = v; P[i + 2] = w; if (u < lo[0]) lo[0] = u; if (u > hi[0]) hi[0] = u; if (v < lo[1]) lo[1] = v; if (v > hi[1]) hi[1] = v; if (w < lo[2]) lo[2] = w; if (w > hi[2]) hi[2] = w
    }
    const M = lo.map((l, i) => (l + hi[i]) / 2); let r = 0; for (let i = 0; i < P.length; i += 3) r = Math.max(r, (P[i] - M[0]) ** 2 + (P[i + 1] - M[1]) ** 2 + (P[i + 2] - M[2]) ** 2)
    s.C = [...M, Math.sqrt(r) * 1.02 + .002]; s.low = lo[2]; G.fill(0)
    for (let i = 0, w = 0; i < f.m; i++, w += 27) {
      const p = T[i * 3] * 3, q = T[i * 3 + 1] * 3, g = T[i * 3 + 2] * 3, x1 = P[q] - P[p], y1 = P[q + 1] - P[p + 1], z1 = P[q + 2] - P[p + 2], x2 = P[g] - P[p], y2 = P[g + 1] - P[p + 1], z2 = P[g + 2] - P[p + 2]
      const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, i0 = f.inv[i * 4], i1 = f.inv[i * 4 + 1], tx = x1 * i0 + x2 * i1, ty = y1 * i0 + y2 * i1, tz = z1 * i0 + z2 * i1
      for (let j = 0, v = w; j < 3; j++, v += 9) { const l = T[i * 3 + j] * 3, h = f.corner[i * 3 + j] * 3; o[v] = P[l]; o[v + 1] = P[l + 1]; o[v + 2] = P[l + 2]; o[v + 6] = tx; o[v + 7] = ty; o[v + 8] = tz; G[h] += nx; G[h + 1] += ny; G[h + 2] += nz }
    }
    for (let i = 0, v = 0; i < f.m * 3; i++, v += 9) { const h = f.corner[i] * 3, l = 1 / (Math.hypot(G[h], G[h + 1], G[h + 2]) + 1e-12); o[v + 3] = G[h] * l; o[v + 4] = G[h + 1] * l; o[v + 5] = G[h + 2] * l }
    gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferData(gl.ARRAY_BUFFER, o, gl.DYNAMIC_DRAW); return s
  }
  atlas(layers) {                         // one layer per sheet, one tile per light sample
    const gl = this.gl, T = gl.TEXTURE_2D_ARRAY, { key, sky, cols, tile } = this.q; this.tiles = [cols, Math.ceil((key + sky) / cols)]
    if (this.layers >= layers) return
    if (this.depth) gl.deleteTexture(this.depth); this.layers = layers; this.depth = gl.createTexture(); gl.bindTexture(T, this.depth)
    gl.texStorage3D(T, 1, gl.DEPTH_COMPONENT16, cols * tile, this.tiles[1] * tile, layers)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(T, k, v)
    if (this.gather) gl.deleteTexture(this.gather); this.gather = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.gather); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, this.q.floor, this.q.floor * layers)
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.gather, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  resize() {
    const c = this.canvas, r = Math.min(globalThis.devicePixelRatio || 1, this.q.dpr); this.css = [c.clientWidth || c.width, c.clientHeight || c.height]
    const w = Math.round(this.css[0] * r), h = Math.round(this.css[1] * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
  }
  render(list) {
    const gl = this.gl, { tile } = this.q, n = this.W.length; list = list.filter(i => this.sheets[i.sheet]); if (list.length) this.atlas(list.length)
    const work = list.map((it, i) => { const f = this.prepare(it.seed || 0, this.sheets[it.sheet].aspect); return { it, f, s: this.pose(i, f, it) } })
    gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true)
    if (list.length) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.useProgram(this.pShadow.p); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2)
      work.forEach(({ f, s }, i) => {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.depth, 0, i); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(s.vao); gl.uniform4fv(this.pShadow.u.uC, s.C)
        for (let k = 0; k < n; k++) { gl.viewport(k % this.tiles[0] * tile, Math.floor(k / this.tiles[0]) * tile, tile, tile); gl.uniformMatrix3fv(this.pShadow.u.uB, false, this.B, k * 9, 9); gl.drawArrays(gl.TRIANGLES, 0, f.m * 3) }
      })
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    const G = this.q.floor, view = (u, it) => { gl.uniform4f(u.uP, it.x, it.y, it.w, 3.6); gl.uniform2fv(u.uR, this.css) }
    const bind = (unit, target, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, tex); gl.uniform1i(loc, unit) }
    const common = (u, it, s, i) => {
      bind(0, gl.TEXTURE_2D_ARRAY, this.depth, u.uS); gl.uniformMatrix3fv(u.uB, false, this.B); gl.uniform1fv(u.uW, this.W); gl.uniform4fv(u.uC, s.C); gl.uniform1f(u.uLayer, i); gl.uniform1f(u.uFlat, this.flat)
      gl.uniform4f(u.uT, 1 / this.tiles[0], 1 / this.tiles[1], 1 / tile, 2 / tile); if (u.uP) view(u, it)
    }
    if (list.length) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo2); gl.disable(gl.DEPTH_TEST); gl.useProgram(this.pGather.p); gl.bindVertexArray(this.empty)
      work.forEach(({ it, s }, i) => { const u = this.pGather.u, z = s.low - .012; s.plane = [s.C[3] * 1.7 + (s.C[2] - z) * 1.8, z]; gl.viewport(0, i * G, G, G); common(u, it, s, i); gl.uniform3f(u.uF, ...s.plane, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) })
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(this.pFloor.p); gl.bindVertexArray(this.empty)
    work.forEach(({ it, s }, i) => { const u = this.pFloor.u; bind(0, gl.TEXTURE_2D, this.gather, u.uG); view(u, it); gl.uniform2f(u.uI, i, this.layers); gl.uniform1f(u.uPx, 1 / G); gl.uniform3f(u.uF, s.plane[0], s.plane[1], it.shadow ?? 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) })
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.useProgram(this.pPaper.p); gl.frontFace(gl.CW)
    work.forEach(({ it, f, s }, i) => {
      const u = this.pPaper.u, sh = this.sheets[it.sheet], c = clamp(it.crumple || 0, 0, 1); gl.clear(gl.DEPTH_BUFFER_BIT); common(u, it, s, i)
      bind(1, gl.TEXTURE_2D, sh.before, u.uBefore); bind(2, gl.TEXTURE_2D, sh.after, u.uAfter); bind(3, gl.TEXTURE_2D, f.tex, u.uMap); bind(4, gl.TEXTURE_2D, this.fibre, u.uFibre)
      gl.uniform2fv(u.uHas, sh.has); gl.uniform1f(u.uH, f.H); gl.uniform3fv(u.uBounce, it.bounce || [0, 0, 0])
      gl.uniform4f(u.uK, c, smooth(0, .07, c) * (it.light ?? 1), .8 * smooth(0, .55, c) + .12 * smooth(0, .1, c), 1 - .16 * smooth(0, .3, c)); gl.bindVertexArray(s.vao); gl.drawArrays(gl.TRIANGLES, 0, f.m * 3)
    })
    gl.frontFace(gl.CCW); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0)
  }
  dispose() {
    const gl = this.gl; for (const p of [this.pMap, this.pShadow, this.pPaper, this.pGather, this.pFloor]) gl.deleteProgram(p.p)
    this.sheets.forEach(s => this.drop(s)); for (const f of this.folds.values()) gl.deleteTexture(f.tex)
    for (const s of this.poses) { gl.deleteVertexArray(s.vao); gl.deleteBuffer(s.buf); gl.deleteBuffer(s.uv) }
    for (const t of [this.depth, this.gather, this.fibre, this.blank]) if (t) gl.deleteTexture(t)
    gl.deleteFramebuffer(this.fbo); gl.deleteFramebuffer(this.fbo2); gl.deleteVertexArray(this.empty); this.folds.clear(); this.sheets = []; this.poses = []; this.layers = 0; this.depth = null
  }
}
