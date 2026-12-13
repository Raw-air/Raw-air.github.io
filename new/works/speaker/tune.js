// 試聽曲：樂譜加上四種樂器，邊播邊排音
const Tune = (() => {
  const BPM = 69, beat = 60 / BPM, BARS = 12, LEN = BARS * 4 * beat + 2.4, SHELF = 115
  // 三段低音：低架濾波的增益，加上低音那一軌的份量
  const LEVEL = { light: { shelf: -8, gain: .68 }, mid: { shelf: 0, gain: 1 }, deep: { shelf: 5, gain: 1.15 } }
  const hz = m => 440 * 2 ** ((m - 69) / 12)
  // 每小節：低音、和弦
  const prog = [
    [33, [55, 60, 64, 71]], [29, [57, 60, 64, 67]], [36, [55, 59, 62, 64]], [31, [57, 60, 62, 65]],
    [33, [55, 60, 64, 71]], [29, [57, 60, 64, 67]], [26, [57, 60, 64, 65]], [28, [56, 59, 62, 67]],
    [29, [57, 60, 64, 67]], [31, [57, 59, 62, 65]], [28, [55, 59, 62, 66]], [33, [55, 59, 60, 64]],
  ]
  // 旋律：小節、拍、音、拍長
  const lead = [
    [1, 2.5, 76, 1], [1, 3.5, 79, .5], [2, 0, 74, 2.5], [3, 1.5, 72, .5], [3, 2, 74, .5], [3, 2.67, 69, 2],
    [5, 1, 76, .67], [5, 1.67, 79, .33], [5, 2, 81, 1.5], [6, 0, 77, 1.5], [6, 2, 76, .5], [6, 2.67, 72, 1], [7, .5, 71, 2.5],
    [8, 1, 72, .67], [8, 1.67, 76, .33], [8, 2, 79, 2], [9, 1, 77, .67], [9, 1.67, 74, 1.5], [10, .5, 74, .5], [10, 1, 71, 2], [11, 0, 72, .67], [11, .67, 71, .33], [11, 1, 69, 3],
  ]
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const swing = b => { const i = Math.floor(b), f = b - i; return (i + f) * beat }

  function room(c) { // 小房間殘響
    const SR = c.sampleRate, n = SR * 1.7 | 0, b = c.createBuffer(2, n, SR)
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const t = i / SR; lp += ((rnd() * 2 - 1) - lp) * (.45 * Math.exp(-t * 1.6) + .04); d[i] = lp * Math.exp(-t * 3.4) * Math.min(1, t / .006) } }
    return b
  }
  function bus(c, out, dry, wet) {
    const g = c.createGain(); g.gain.value = dry; g.connect(out)
    const inp = c.createGain(); inp.connect(g)
    if (wet) { const r = c.createConvolver(), w = c.createGain(), h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 220; r.buffer = room(c); w.gain.value = wet; inp.connect(h).connect(r).connect(w).connect(out) }
    return inp
  }
  // 電鋼琴：一個正弦波推另一個，敲下去亮、馬上變柔
  function keys(c, out, t, m, len, vel, pan) {
    const f = hz(m), car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), tine = c.createOscillator(), tg = c.createGain(), a = c.createGain(), p = c.createStereoPanner(), lp = c.createBiquadFilter()
    car.frequency.value = f * (1 + (rnd() - .5) * .0012); mod.frequency.value = f; tine.frequency.value = f * 7.01; lp.type = 'lowpass'; lp.frequency.value = 2600; p.pan.value = pan
    mg.gain.setValueAtTime(f * (.7 + vel * 1.5), t); mg.gain.exponentialRampToValueAtTime(f * .16, t + .9); mg.gain.exponentialRampToValueAtTime(f * .03, t + len + 1)
    tg.gain.setValueAtTime(vel * .10, t); tg.gain.exponentialRampToValueAtTime(.0002, t + .22)
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vel, t + .006); a.gain.exponentialRampToValueAtTime(vel * .42, t + 1.1); a.gain.setTargetAtTime(0, t + len, .16)
    mod.connect(mg).connect(car.frequency); car.connect(a); tine.connect(tg).connect(a); a.connect(lp).connect(p).connect(out)
    for (const o of [car, mod, tine]) { o.start(t); o.stop(t + len + 1.6) }
  }
  // 旋律：像悶住的鐵琴
  function bell(c, out, t, m, len, vel) {
    const f = hz(m), a = c.createGain(), v = c.createOscillator(), vg = c.createGain(); v.frequency.value = 4.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .0028, t + .7); v.connect(vg)
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vel, t + .009); a.gain.exponentialRampToValueAtTime(vel * .28, t + .9); a.gain.setTargetAtTime(0, t + len, .28); a.connect(out)
    for (const [k, g, d] of [[1, 1, 9], [2, .10, .9], [4, .13, .28]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = f * k; vg.connect(o.frequency); q.gain.setValueAtTime(g, t); q.gain.exponentialRampToValueAtTime(.0003, t + d); o.connect(q).connect(a); o.start(t); o.stop(t + len + 2) }
    v.start(t); v.stop(t + len + 2)
  }
  // 低音提琴：指頭撥下去的一點木頭聲，後面是很深的基音
  function bass(c, out, t, m, len, vel) {
    const f = hz(m), a = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(f * 13, t); lp.frequency.exponentialRampToValueAtTime(f * 3.2, t + .35)
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vel, t + .012); a.gain.exponentialRampToValueAtTime(vel * .5, t + .8); a.gain.setTargetAtTime(0, t + len * .92, .07)
    for (const [k, g, type] of [[1, 1, 'sine'], [1, .34, 'triangle'], [2, .26, 'sine'], [3, .10, 'sine']]) { const o = c.createOscillator(), q = c.createGain(); o.type = type; o.frequency.setValueAtTime(f * k * .985, t); o.frequency.exponentialRampToValueAtTime(f * k, t + .05); q.gain.value = g; o.connect(q).connect(lp); o.start(t); o.stop(t + len + .8) }
    lp.connect(a).connect(out)
  }
  function kick(c, out, t, vel) { const o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(47, t + .07); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vel, t + .004); a.gain.exponentialRampToValueAtTime(.0005, t + .36); o.connect(a).connect(out); o.start(t); o.stop(t + .4) }
  function brush(c, out, t, len, vel, f, pan, slow) {
    if (!c._n) { const SR = c.sampleRate; c._n = c.createBuffer(1, SR, SR); const d = c._n.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = rnd() * 2 - 1 }
    const s = c.createBufferSource(), bp = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner(); s.buffer = c._n; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = .6; p.pan.value = pan
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(vel, t + (slow ? len * .55 : .004)); a.gain.exponentialRampToValueAtTime(.0002, t + len); s.connect(bp).connect(a).connect(p).connect(out); s.start(t, rnd() * .8); s.stop(t + len + .02)
  }
  // 樂譜：每個音的時間與怎麼彈
  const score = []
  const put = (t, b, fn) => score.push({ t, b, fn })
  for (let b = 0; b < BARS; b++) {
    const [root, ch] = prog[b], at = x => .05 + b * 4 * beat + swing(x), last = b === BARS - 1, next = prog[(b + 1) % BARS][0]
    ch.forEach((m, i) => { const pan = (i - 1.5) * .18; put(at(0) + i * .019, 'keys', (c, o, t) => keys(c, o, t, m, last ? 4.6 : beat * 2.3, .50 + rnd() * .06, pan)); if (!last) put(at(2.67) + i * .013, 'keys', (c, o, t) => keys(c, o, t, m, beat * 1.1, .30 + rnd() * .05, pan)) })
    const lo = (x, m, l, v) => put(at(x), 'low', (c, o, t) => bass(c, o, t, m, l, v)), kk = (x, v) => put(at(x), 'low', (c, o, t) => kick(c, o, t, v)), br = (x, ...a) => put(at(x), 'brush', (c, o, t) => brush(c, o, t, ...a))
    if (last) { lo(0, root, 4.4, .86); kk(0, .5); continue }
    lo(0, root, beat * 1.55, .86); lo(1.67, root + 12, beat * .3, .30); lo(2, root + 7, beat * 1.5, .62); lo(3.67, next + (next > root ? -1 : 1), beat * .3, .44)
    if (b > 0) { kk(0, .50); kk(2.67, .30) }
    if (b > 1) { for (const [x, v] of [[1, .10], [3, .11]]) { br(x, .16, v, 2100, .1); br(x - .9, beat * .95, .020, 3600, -.2, true) } for (const x of [0, 1, 1.67, 2, 3, 3.67]) br(x, .05, .022, 8200, .3) }
  }
  for (const [b, x, m, l] of lead) put(.055 + b * 4 * beat + swing(x), 'lead', (c, o, t) => bell(c, o, t, m, l * beat, .50 + rnd() * .08))
  score.sort((a, b) => a.t - b.t)

  // 接線：low 走自己的音量，跟其他合在一起後過低架濾波，再過一個溫和的限制器
  function rig(c) {
    const out = c.createGain(), lim = c.createDynamicsCompressor(), shelf = c.createBiquadFilter(), low = c.createGain(), vol = c.createGain(), end = c.createAnalyser()
    shelf.type = 'lowshelf'; shelf.frequency.value = SHELF; vol.gain.value = .34; lim.threshold.value = -9; lim.ratio.value = 8; lim.knee.value = 8; lim.attack.value = .004; lim.release.value = .18; end.fftSize = 8192; end.smoothingTimeConstant = .86
    low.connect(shelf); shelf.connect(vol).connect(lim).connect(out).connect(end).connect(c.destination)
    const take = () => { const g = c.createGain(); g.connect(low); const h = c.createGain(); h.connect(shelf); return { gate: [g, h], low: bus(c, g, .52, 0), keys: bus(c, h, .20, .30), lead: bus(c, h, .20, .42), brush: bus(c, h, .55, .25) } }
    const set = (k, now) => { const L = LEVEL[k], t = c.currentTime; for (const [p, v] of [[shelf.gain, L.shelf], [low.gain, L.gain]]) { if (now) p.value = v; else p.setTargetAtTime(v, t, .09) } }
    return { out, shelf, end, take, set }
  }
  return { score, rig, LEN }
})()
