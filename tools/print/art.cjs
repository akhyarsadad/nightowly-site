// The drawings, flat. press.cjs prints them, bake.cjs writes the pictures. One unit is one CSS pixel on a wide screen.
const { C } = require('./press.cjs')
const f = (v) => +(+v).toFixed(1)
const ln = (d, c = C.ink, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
const g = (x, y, s, inner, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${s})">${inner}</g>`
const T = (x, y, s, t, c = C.paper, more = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Gabarito" font-weight="700" font-size="${s}" fill="${c}" ${more}>${t}</text>`

/* ---- houses: drawn up from the foot at (0,0) ---- */
const GABLE = {
  point: (w, q) => `L${w / 2} ${-q * 0.95}L${w} 0`,
  step: (w, q) => `V${-q * 0.22}H${w * 0.12}V${-q * 0.45}H${w * 0.24}V${-q * 0.68}H${w * 0.36}V${-q * 0.95}H${w * 0.64}V${-q * 0.68}H${w * 0.76}V${-q * 0.45}H${w * 0.88}V${-q * 0.22}H${w}V0`,
  neck: (w, q) => `C${w * 0.06} ${-q * 0.42} ${w * 0.27} ${-q * 0.16} ${w * 0.27} ${-q * 0.82}Q${w * 0.5} ${-q * 1.16} ${w * 0.73} ${-q * 0.82}C${w * 0.73} ${-q * 0.16} ${w * 0.94} ${-q * 0.42} ${w} 0`,
  bell: (w, q) => `Q${w * 0.2} ${-q * 0.05} ${w * 0.24} ${-q * 0.62}Q${w * 0.5} ${-q * 1.25} ${w * 0.76} ${-q * 0.62}Q${w * 0.8} ${-q * 0.05} ${w} 0`,
  flat: (w, q) => `V${-q * 0.24}H${w}V0`,
}
const DOOR = { brick: 'olive', orange: 'delft', yellow: 'orange', olive: 'yellow', pink: 'plum', delft: 'yellow', grey: 'olive', plum: 'yellow', brown: 'yellow' }
function house(x, o) {
  const { w = 100, floors = 2, gable = 'step', c = 'orange', lit = true, cols = 2, shop, awning, box, cat, fh = 58 } = o
  const wall = C[c], glass = (n) => (lit === true || (Array.isArray(lit) && lit.includes(n)) ? C.yellow : C.ink)
  const gh = shop ? 78 : 66, H = gh + floors * fh + 8, q = w * 0.5
  const body = `M0 0V${-H}`
  const top = GABLE[gable](w, q).replace(/([A-Z])([^A-Z]*)/g, (_, k, a) => {
    // The gable is drawn from (0,0); lift it onto the wall.
    const n = a.trim().split(/[\s,]+/).filter(Boolean).map(Number)
    if (k === 'V') return `V${f(n[0] - H)}`
    if (k === 'H') return `H${f(n[0])}`
    return k + n.map((v, i) => f(i % 2 ? v - H : v)).join(' ')
  })
  const outline = `${body}${top}V0Z`
  let s = `<path d="${outline}" fill="${wall}"/><path d="${body}${top}" fill="none" stroke="${C.paper}" stroke-width="6" stroke-linejoin="round"/>`
  const ww = (w * 0.76) / cols - 8, wh = fh * 0.66
  let n = 0
  const win = (X, Y, W, Hh, gl) => `<rect x="${f(X)}" y="${f(Y)}" width="${f(W)}" height="${f(Hh)}" fill="${gl}" stroke="${C.paper}" stroke-width="4.5"/>${ln(`M${f(X + W / 2)} ${f(Y)}V${f(Y + Hh)}M${f(X)} ${f(Y + Hh * 0.36)}H${f(X + W)}`, C.paper, 3)}`
  for (let r = 0; r < floors; r++) {
    const y = -H + 12 + r * fh
    for (let i = 0; i < cols; i++) {
      const X = w * 0.12 + 4 + i * (ww + 8)
      s += win(X, y, ww, wh, glass(n++))
      if (box && r === floors - 1) s += `<path d="M${f(X - 4)} ${f(y + wh)}h${f(ww + 8)}v8h${f(-ww - 8)}z" fill="${C.ink}"/>${[0.1, 0.5, 0.9].map((a, j) => `<circle cx="${f(X + ww * a)}" cy="${f(y + wh - 3)}" r="6" fill="${(j + i) % 2 ? C.yellow : C.orange}"/>`).join('')}`
      if (cat && r === 0 && i === cols - 1) s += `<path d="M${f(X + ww * 0.14)} ${f(y + wh - 1)}v${f(-wh * 0.44)}l2 -9l7 5h7l7 -5l2 9v${f(wh * 0.44)}z" fill="${C.ink}"/>`
    }
  }
  if (gable !== 'flat') s += `<circle cx="${w / 2}" cy="${f(-H - q * 0.3)}" r="8" fill="${glass(99)}" stroke="${C.paper}" stroke-width="4"/>`
  const door = C[DOOR[c] ?? 'delft']
  if (shop) {
    // A shop front: sign, awning, one big window and a door with a pane.
    s += `<path d="M0 ${-gh + 2}H${w}V${-gh + 20}H0Z" fill="${C.ink}"/>${T(w / 2, -gh + 16.5, Math.min(15, (w * 1.45) / shop.length), shop, C.paper, 'letter-spacing=".6"')}`
    s += `<rect x="9" y="-42" width="${f(w * 0.52)}" height="33" fill="${glass(100)}" stroke="${C.paper}" stroke-width="4.5"/>${o.goods ?? ''}`
    s += `<path d="M${f(w * 0.68)} 0V-46H${f(w - 9)}V0Z" fill="${door}" stroke="${C.paper}" stroke-width="4.5"/><rect x="${f(w * 0.68 + 6)}" y="-39" width="${f(w * 0.32 - 21)}" height="17" fill="${glass(100)}"/>`
    const k = Math.round(w / 15), p = (w + 8) / k
    if (awning) s += Array.from({ length: k }, (_, i) => `<path d="M${f(-4 + i * p)} ${-gh + 20}h${f(p)}v13q${f(-p / 2)} 9 ${f(-p)} 0z" fill="${i % 2 ? C.paper : C[awning]}"/>`).join('')
  } else {
    const dw = Math.min(30, w * 0.3)
    s += `<path d="M${f(w * 0.88 - dw)} 0V-52h${f(dw)}V0z" fill="${door}" stroke="${C.paper}" stroke-width="4.5"/><rect x="${f(w * 0.88 - dw + 5)}" y="-46" width="${f(dw - 10)}" height="9" fill="${glass(100)}"/><circle cx="${f(w * 0.88 - dw + 7)}" cy="-23" r="2.4" fill="${C.paper}"/>${win(w * 0.12 + 4, -50, w * 0.34, 34, glass(101))}`
    s += `<path d="M${f(w * 0.88 - dw - 4)} -4h${f(dw + 8)}v4h${f(-dw - 8)}z" fill="${C.paper}"/>`
  }
  return `<g transform="translate(${x} ${o.y ?? 0})">${s}</g>`
}
const row = (list, y) => { let x = list.at ?? 0; return list.houses.map((h) => { const s = house(x, { ...h, y }); x += h.w; return s }).join('') }

/* ---- small things, standing on (0,0) ---- */
const tree = (c = C.olive) => `<path d="M0 0V-50" stroke="${C.ink}" stroke-width="9" stroke-linecap="round"/>${ln('M0 -34L-14 -50M0 -40L13 -54', C.ink, 5)}<path d="M-40 -66a24 24 0 0 1 10 -30a30 30 0 0 1 54 -12a26 26 0 0 1 18 38a22 22 0 0 1 -26 22h-34a24 24 0 0 1 -22 -18z" fill="${c}"/>`
const lamp = (on) => `${ln('M0 0V-92M-9 0H9M-12 -78H12', C.ink, 5.5)}<path d="M-10 -92L-14 -118H14L10 -92Z" fill="${on ? C.yellow : C.paper}" stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-17 -119L0 -134L17 -119Z" fill="${C.ink}"/>`
const cloud = `<path d="M10 52a20 20 0 0 1 4 -38a34 34 0 0 1 62 -8a26 26 0 0 1 42 18a16 16 0 0 1 -2 28z" fill="${C.grey}"/>`
const cloud2 = `<path d="M4 34a12 12 0 0 1 6 -23a22 22 0 0 1 40 1a15 15 0 0 1 26 10a8 8 0 0 1 0 12z" fill="${C.grey}"/>`
const far = `<path d="M0 0V-34H30V-46H44V-58H62V-46H78V-26H98V-62L118 -82L138 -62V-30H166V-46Q182 -70 200 -46V-24H222V-60H234L242 -108L250 -60H262V-30H292V-54L310 -72L328 -54V-36H356V-62H392V-42H414V-56L434 -72L454 -56V-34H484V-66H518V-46H542V-28H566V-58L584 -76L602 -58V-34H630V-50H664V-28H690V-60Q706 -82 722 -60V-36H748V-48H776V-30H800V0Z" fill="C1"/>`
const tulip = (x, h, c, lean = 0) => `<g transform="translate(${x} 0) rotate(${lean})">${ln(`M0 0V${-h}`, C.olive, 5)}<path d="M0 -3q-15 -6 -15 -24q14 5 15 24q1 -19 15 -24q1 18 -15 24" fill="${C.olive}"/><path transform="translate(0 ${-h})" d="M0 4C-14 4 -16 -10 -13 -25C-8 -21 -5 -18 -4 -15Q-3 -23 0 -28Q3 -23 4 -15C5 -18 8 -21 13 -25C16 -10 14 4 0 4Z" fill="${c}"/></g>`

/* ---- the windmill ---- */
const millBody = `
<path d="M-66 0L-52 -118H52L66 0Z" fill="${C.orange}"/>${ln('M-58 -30h24M-44 -52h22M20 -24h26M8 -62h26M-34 -86h18M26 -96h16', C.paper, 3)}
<path d="M-18 0V-46a18 18 0 0 1 36 0V0Z" fill="${C.ink}"/>${ln('M0 -4V-58M-14 -28H14', C.paper, 3)}
<path d="M-46 -126L-32 -262H32L46 -126Z" fill="${C.delft}"/>
<rect x="-10" y="-184" width="20" height="26" fill="${C.yellow}" stroke="${C.paper}" stroke-width="4.5"/><path d="M0 -184V-158M-10 -171H10" stroke="${C.paper}" stroke-width="3"/>
<path d="M-90 -118H90V-128H-90Z" fill="${C.ink}"/>${ln('M-84 -128V-152M-56 -128V-152M-28 -128V-152M0 -128V-152M28 -128V-152M56 -128V-152M84 -128V-152M-88 -152H88', C.ink, 4)}${ln('M-80 -118L-54 -92M80 -118L54 -92', C.ink, 5)}
<path d="M-38 -262Q-34 -304 4 -306Q36 -304 38 -262Z" fill="${C.ink}"/>`
const sail = (r) => `<g transform="rotate(${r})">${ln('M0 -4V-158', C.ink, 7)}<path d="M4 -150H30V-26H4Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="4.5" stroke-linejoin="round"/>${ln('M4 -130H30M4 -109H30M4 -88H30M4 -67H30M4 -46H30M17 -150V-26', C.ink, 2.8)}</g>`
const sails = `${[0, 90, 180, 270].map(sail).join('')}<circle r="11" fill="${C.yellow}" stroke="${C.ink}" stroke-width="5"/>`

/* ---- a cyclist, six frames of one turn of the pedals ---- */
function cyclist(a) {
  const wheel = (x) => `<circle cx="${x}" cy="-27" r="24" fill="none" stroke="${C.ink}" stroke-width="5"/>${[0, 60, 120].map((d) => { const t = ((d + a * 0.5) * Math.PI) / 180; return ln(`M${f(x - 21 * Math.cos(t))} ${f(-27 - 21 * Math.sin(t))}L${f(x + 21 * Math.cos(t))} ${f(-27 + 21 * Math.sin(t))}`, C.ink, 1.8) }).join('')}<circle cx="${x}" cy="-27" r="4" fill="${C.ink}"/>`
  const crank = [70, -29], hip = [54, -88]
  const leg = (deg, c) => {
    const t = (deg * Math.PI) / 180, foot = [crank[0] + 10 * Math.cos(t), crank[1] + 10 * Math.sin(t) - 3]
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.hypot(dx, dy), l1 = 35, l2 = 35
    const e = Math.acos(Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), b = Math.atan2(dy, dx) - e
    const knee = [hip[0] + l1 * Math.cos(b), hip[1] + l1 * Math.sin(b)]
    return `${ln(`M${hip.join(' ')}L${f(knee[0])} ${f(knee[1])}L${f(foot[0])} ${f(foot[1])}`, c, 13)}${ln(`M${f(foot[0] - 3)} ${f(foot[1] + 4)}h12`, C.ink, 8)}`
  }
  const flap = Math.sin((a * Math.PI) / 180) * 5
  return `${leg(a + 180, C.ink)}${wheel(28)}${wheel(120)}
${ln('M28 -27L48 -66H70M48 -66L70 -29L100 -78M70 -29H28M46 -76L50 -60', C.olive, 6)}${ln('M120 -27L98 -84L88 -88M98 -84L104 -90', C.ink, 5)}${ln('M38 -78H58', C.ink, 8)}
<path d="M104 -92H138L133 -66H109Z" fill="${C.crust}"/>${ln('M106 -83H136M108 -74H134', C.paper, 2.4)}<circle cx="112" cy="-96" r="7.500" fill="${C.orange}"/><circle cx="123" cy="-100" r="7.500" fill="${C.yellow}"/><circle cx="133" cy="-95" r="7" fill="${C.orange}"/>
${leg(a, C.delft)}<path d="M42 -84Q40 -124 58 -134Q74 -136 78 -122Q76 -98 72 -80Q56 -76 42 -84Z" fill="${C.orange}"/>
${ln('M68 -124Q78 -104 93 -90', C.orange, 12)}<circle cx="95" cy="-89" r="6" fill="${C.pink}"/>
<path d="M58 -134Q66 -128 78 -130V-138H60Z" fill="${C.yellow}"/><path d="M60 -134Q40 ${f(-140 + flap)} 26 ${f(-128 + flap)}L28 ${f(-118 + flap)}Q44 -128 60 -126Z" fill="${C.yellow}"/>
<circle cx="72" cy="-150" r="15" fill="${C.pink}"/><path d="M56 -146Q50 -170 72 -169Q88 -168 87 -156Q76 -160 70 -155Q66 -144 58 -142Z" fill="${C.ink}"/><circle cx="56" cy="-152" r="8" fill="${C.ink}"/>${ln('M80 -151v3', C.ink, 3.4)}`
}
const gull = (up) => (up ? `${ln('M4 14Q18 -2 32 20Q46 -4 62 10', C.ink, 7)}${ln('M4 14Q18 -2 32 20Q46 -4 62 10', C.paper, 3.4)}` : `${ln('M4 26Q18 14 32 20Q46 12 62 24', C.ink, 7)}${ln('M4 26Q18 14 32 20Q46 12 62 24', C.paper, 3.4)}`)

/* ---- the boat: the hull is a loose piece in front of Owly ---- */
const hull = `<path d="M6 18H214Q206 78 168 84H52Q16 78 6 18Z" fill="${C.orange}"/><path d="M24 58H198" stroke="${C.ink}" stroke-width="5"/>${ln('M0 18H220', C.paper, 12)}${ln('M0 18H220', C.ink, 4)}<path d="M150 30h34v16h-34z" fill="${C.paper}"/>${T(167, 43, 13, 'HOI', C.ink)}`
const flag = `${ln('M8 96V6', C.ink, 5)}<path d="M10 8Q28 0 44 8T78 8V20Q62 28 44 20T10 20Z" fill="${C.orange}"/><path d="M10 20Q28 12 44 20T78 20V32Q62 40 44 32T10 32Z" fill="${C.paper}"/><path d="M10 32Q28 24 44 32T78 32V44Q62 52 44 44T10 44Z" fill="${C.delft}"/>`

const quay = `<path d="M0 0H400V26H0Z" fill="${C.ink}"/>${ln('M0 3H400', C.paper, 5)}${ln('M30 6V26M96 6V26M170 6V26M236 6V26M310 6V26M376 6V26M0 16H30M96 16H170M236 16H310M376 16H400', C.paper, 2)}`
const water = `<path d="M0 0H400V150H0Z" fill="${C.delft}"/>${[[10, 16, 60], [150, 22, 90], [300, 14, 70], [60, 44, 70], [220, 50, 60], [340, 46, 50], [0, 78, 50], [120, 84, 100], [290, 78, 80], [50, 112, 90], [210, 118, 60], [330, 112, 60]].map(([x, y, w]) => ln(`M${x} ${y}q${w / 8} -7 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0`, C.paper, 3.4)).join('')}`

const LEFT = { houses: [
  { w: 92, floors: 1, gable: 'step', c: 'delft' }, { w: 84, floors: 2, gable: 'point', c: 'yellow', box: 1 }, { w: 108, floors: 1, gable: 'neck', c: 'orange', shop: 'BAKKERIJ', awning: 'yellow' },
  { w: 78, floors: 1, gable: 'bell', c: 'olive' }, { w: 90, floors: 2, gable: 'step', c: 'plum' }, { w: 86, floors: 1, gable: 'point', c: 'pink', cat: 1 }, { w: 112, floors: 1, gable: 'flat', c: 'delft', shop: 'BOEKEN', awning: 'orange' }, { w: 84, floors: 2, gable: 'neck', c: 'orange', box: 1 },
] }
const RIGHT = { houses: [
  { w: 104, floors: 3, gable: 'neck', c: 'delft', box: 1 }, { w: 96, floors: 2, gable: 'step', c: 'yellow' }, { w: 120, floors: 3, gable: 'bell', c: 'orange', shop: 'CAFÉ', awning: 'delft', cols: 3 }, { w: 92, floors: 4, gable: 'point', c: 'olive', cat: 1 },
] }
const EDGE = { houses: [{ w: 100, floors: 3, gable: 'step', c: 'plum' }, { w: 112, floors: 2, gable: 'neck', c: 'delft', shop: 'FIETSEN', awning: 'yellow' }, { w: 96, floors: 4, gable: 'bell', c: 'orange', box: 1 }, { w: 90, floors: 3, gable: 'point', c: 'yellow' }] }
const width = (l) => l.houses.reduce((a, h) => a + h.w, 0)

const A = (module.exports = {})
A['row-left'] = { vb: [-10, -262, width(LEFT) + 20, 266], k: 1.7, svg: row(LEFT, 0) }
A['row-right'] = { vb: [-10, -400, width(RIGHT) + 20, 404], k: 1.7, svg: row(RIGHT, 0) }
A['row-edge'] = { vb: [-10, -400, width(EDGE) + 20, 404], k: 1.7, svg: row(EDGE, 0) }
A['mill'] = { vb: [-96, -314, 192, 318], svg: millBody }
A['mill-sails'] = { vb: [-166, -166, 332, 332], k: 1.7, svg: sails }
A['sun'] = { vb: [-104, -104, 208, 208], S: 4, k: 1.7, svg: `<circle r="98" fill="${C.yellow}"/>` }
A['moon'] = { vb: [-64, -64, 128, 128], S: 4, svg: `<path d="M20 -56A58 58 0 1 0 56 26A48 48 0 0 1 20 -56Z" fill="${C.yellow}"/>` }
A['cloud'] = { vb: [-4, -22, 136, 80], svg: cloud }
A['cloud-2'] = { vb: [-6, -8, 92, 46], svg: cloud2 }
A['far'] = { vb: [0, -112, 800, 112], k: 1.4, svg: far.replace('C1', C.pale) }
A['tree'] = { vb: [-48, -122, 98, 126], svg: tree() }
A['lamp'] = { vb: [-22, -138, 44, 142], frames: [lamp(false), lamp(true)] }
A['tulips'] = { vb: [-20, -92, 200, 96], frames: [-3, 3].map((l) => tulip(6, 46, C.orange, l) + tulip(34, 58, C.yellow, l * 1.2) + tulip(62, 44, C.pink, l) + tulip(90, 60, C.orange, l * 1.2) + tulip(120, 48, C.yellow, l) + tulip(150, 56, C.orange, l * 1.2)) }
A['cyclist'] = { vb: [-4, -180, 152, 184], k: 1.6, boil: 1, frames: [0, 90, 180, 270].map(cyclist) }
A['gull'] = { vb: [-2, -4, 70, 40], boil: 1, frames: [gull(1), gull(0)] }
A['hull'] = { vb: [-8, 6, 236, 84], svg: hull }
A['flag'] = { vb: [0, -2, 86, 102], svg: flag }
A['quay'] = { vb: [0, 0, 400, 26], svg: quay }
A['water'] = { vb: [0, 0, 400, 150], solid: 1, k: 1.7, svg: water }

/* ---- Your day is a street: four houses, dark and lit ---- */
const DAY = [
  { w: 176, floors: 2, gable: 'neck', c: 'orange', shop: 'BAKKERIJ', awning: 'yellow', fh: 66, box: 1 },
  { w: 176, floors: 2, gable: 'step', c: 'delft', shop: 'STATION', fh: 66 },
  { w: 176, floors: 1, gable: 'bell', c: 'yellow', shop: 'HUISARTS', awning: 'orange', fh: 72 },
  { w: 176, floors: 2, gable: 'point', c: 'olive', shop: 'CAFÉ', awning: 'delft', fh: 70, cat: 1 },
]
const bigHouse = (o, lit) => {
  // Drawn at 110 units and set 1.6 times as big, so the panes and the sign keep the street's proportions.
  const k = o.w / 110
  return g(0, 0, k, house(0, { ...o, w: 110, fh: o.fh / 1.25, lit }))
}
DAY.forEach((o, i) => { A[`day-${i + 1}`] = { vb: [-8, -424, 192, 428], k: 1.6, S: 3.4, frames: [bigHouse(o, false), bigHouse(o, true)] } })

/* ---- the road from A1 to C2 ---- */
const sheep = `${ln('M9 0V-10M25 0V-10', C.ink, 4)}<path d="M4 -10a8 8 0 0 1 0 -13a8 8 0 0 1 9 -8a10 10 0 0 1 15 1a8 8 0 0 1 6 11a7 7 0 0 1 -6 9z" fill="${C.paper}"/><path d="M30 -27a7 6 0 0 1 12 3q0 8 -8 8q-5 -3 -4 -11z" fill="${C.ink}"/>`
const cow = `${ln('M10 0V-16M20 0V-16M52 0V-16M62 0V-16', C.ink, 5)}<path d="M4 -42H60Q70 -42 70 -32V-18Q70 -14 64 -14H10Q2 -14 2 -24Z" fill="${C.paper}"/><path d="M16 -42q4 16 16 12t6 -12zM50 -14q0 -12 10 -12t10 6v6z" fill="${C.ink}"/><path d="M64 -44L70 -52L86 -46V-34L74 -30Z" fill="${C.paper}"/><path d="M68 -48l-6 -5M76 -50l2 -7" stroke="${C.ink}" stroke-width="3.500"/><path d="M80 -46L87 -46V-33L79 -36Z" fill="${C.pink}"/>`
const sailboat = (c) => `${ln('M0 -10V-92', C.ink, 4)}<path d="M5 -88Q42 -56 38 -18H5Z" fill="${C.paper}"/><path d="M-5 -80Q-28 -48 -28 -18H-5Z" fill="${c}"/><path d="M-36 -12H44L34 4H-26Z" fill="${C.ink}"/>`
const light = `<path d="M-20 0L-13 -112H13L20 0Z" fill="${C.paper}"/><path d="M-18.500 -26L-16.500 -56H16.500L18.500 -26ZM-14.500 -84L-13 -112H13L14.500 -84Z" fill="${C.orange}"/><path d="M-18 -112H18V-118H-18Z" fill="${C.ink}"/><path d="M-10 -118V-138H10V-118Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="4"/><path d="M-14 -138L0 -152L14 -138Z" fill="${C.ink}"/><path d="M-6 0V-16h12V0z" fill="${C.ink}"/>`
const beds = (x, y, w, n, cs) => cs.map((c, i) => `<path d="M${x + i * 6} ${y + i * 11}h${w}v7h${-w}z" fill="${c}"/>`).join('')
// Six places to stand, one per level; the page puts Owly there (percentages of the picture).
const WAY = [[120, 318], [360, 286], [600, 264], [840, 226], [1080, 190], [1320, 138]]
const wayD = 'M-20 336C60 336 80 330 120 326S280 300 360 294S520 284 600 272S760 246 840 234S1000 210 1080 198S1230 168 1320 146S1410 118 1460 112'
A['road'] = { vb: [0, 0, 1440, 400], k: 1.5, S: 4, q: 60, svg: `
${g(1010, 70, 1.1, cloud)}${g(300, 60, 1, cloud)}${g(560, 60, 1.2, cloud2)}
<path d="M0 296Q180 236 420 252T880 200T1240 158Q1340 128 1440 96V400H0Z" fill="${C.olive}"/>
${g(212, 262, 0.42, millBody)}<g transform="translate(212 144) scale(.42) rotate(20)">${sails}</g>
${g(24, 292, 0.62, row({ houses: [{ w: 92, floors: 1, gable: 'step', c: 'delft' }, { w: 100, floors: 2, gable: 'neck', c: 'orange', box: 1 }] }, 0))}
${g(486, 254, 0.8, tree(C.moss))}${g(548, 252, 0.6, tree(C.moss))}${g(708, 232, 0.72, row({ houses: [{ w: 100, floors: 2, gable: 'bell', c: 'yellow' }, { w: 92, floors: 1, gable: 'point', c: 'orange' }] }, 0))}
${g(962, 192, 0.7, tree(C.moss))}${g(1216, 166, 0.92, light)}${g(1396, 14, 0.95, flag)}
<path d="M0 360Q300 330 620 314T1100 250T1440 180V400H0Z" fill="${C.yellow}"/>
<path d="M0 378Q320 350 660 334T1120 272T1440 206V400H0Z" fill="${C.orange}"/>
${ln(wayD, C.paper, 30)}${ln(wayD, C.delft, 4, 'stroke-dasharray="14 13"')}
${g(430, 356, 0.8, cow)}${g(690, 326, 0.8, sheep)}${g(738, 334, 0.7, sheep)}${g(244, 372, 0.8, sheep)}${g(968, 308, 0.8, cow)}` }
A['road'].solid = 0

/* ---- the café, the letter, the exam, the words ---- */
const cup = (c) => `<path d="M34 -30q18 -4 16 9t-18 11" fill="none" stroke="${c}" stroke-width="6"/><path d="M-18 -36H36V-20Q36 0 9 0T-18 -20Z" fill="${c}"/><path d="M-18 -31H36" stroke="${C.paper}" stroke-width="4"/><path d="M-26 0H44V6H-26Z" fill="${C.ink}"/>`
const steam = ln('M0 0q-7 -9 0 -18t0 -18M18 0q-7 -9 0 -18t0 -18', C.paper, 4)
A['table'] = { vb: [-150, -150, 300, 154], k: 1.7, svg: `${ln('M0 -78V-6M-46 -2H46', C.ink, 9)}<path d="M-140 -92H140V-78H-140Z" fill="${C.yellow}"/>${g(-70, -98, 1, cup(C.orange))}${g(-66, -140, 0.6, steam)}${g(56, -98, 1, cup(C.delft))}${g(60, -140, 0.6, steam)}` }
const pen = `<path d="M0 0L10 -34L92 -146L124 -122L42 -12Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M0 0L10 -34L42 -12Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M78 -127L92 -146L124 -122L110 -103Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M0 0L5 -16L15 -8Z" fill="${C.ink}"/>`
A['pen'] = { vb: [-8, -154, 140, 162], svg: pen }
A['envelope'] = { vb: [-6, -6, 212, 142], frames: [`<path d="M0 0H200V130H0Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M4 4L100 76L196 4', C.ink, 6)}<path d="M150 82h34v34h-34z" fill="${C.orange}"/><path d="M160 99a7 7 0 0 1 14 0v8h-14z" fill="${C.yellow}"/>${ln('M18 98h56M18 112h40', C.delft, 5)}`] }
const clockFace = `<circle r="84" fill="${C.ink}"/><circle r="70" fill="${C.paper}"/>${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0 -64V-${i % 3 ? 56 : 48}" stroke="${C.ink}" stroke-width="${i % 3 ? 4 : 8}"/>`).join('')}`
A['clock'] = { vb: [-90, -90, 180, 180], svg: clockFace }
A['clock-hand'] = { vb: [-10, -60, 20, 72], svg: `${ln('M0 6V-50', C.orange, 9)}<circle r="8" fill="${C.ink}"/>` }
const paper = (body, w = 220, h = 270) => `<path d="M0 0H${w - 34}L${w} 34V${h}H0Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M${w - 34} 0V34H${w}Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>${body}`
const opt = (x, y, on, w) => `<circle cx="${x}" cy="${y}" r="9" fill="${on ? C.orange : C.paper}" stroke="${C.ink}" stroke-width="5"/>${ln(`M${x + 22} ${y}H${x + 22 + w}`, C.ink, 6)}`
A['exam'] = { vb: [-8, -8, 236, 286], svg: paper(`<path d="M22 24H132V52H22Z" fill="${C.delft}"/>${ln('M22 76H190M22 92H150', C.ink, 6)}${opt(32, 128, 0, 84)}${opt(32, 156, 1, 110)}${opt(32, 184, 0, 66)}${ln('M22 216H190M22 232H120', C.ink, 6)}`) }
/* the word stamps */
const bikeBig = `<g transform="scale(1.02)">${ln('M0 0', C.ink, 1)}<circle cx="32" cy="-30" r="26" fill="none" stroke="${C.ink}" stroke-width="7"/><circle cx="118" cy="-30" r="26" fill="none" stroke="${C.ink}" stroke-width="7"/>${ln('M32 -30L52 -72H94L72 -30ZM52 -72L72 -30M94 -72L118 -30M94 -72L90 -90H106', C.orange, 8)}${ln('M40 -82H62', C.ink, 10)}</g>`
const cheese = `<path d="M0 -50Q0 -92 70 -92T140 -50V-24Q140 0 70 0T0 -24Z" fill="${C.yellow}"/><path d="M0 -50Q0 -22 70 -22T140 -50" fill="none" stroke="${C.ink}" stroke-width="5"/><path d="M70 -52L128 -76Q140 -66 140 -50Q138 -38 112 -29Z" fill="${C.orange}"/><circle cx="34" cy="-62" r="7" fill="${C.paper}"/><circle cx="66" cy="-72" r="5" fill="${C.paper}"/>`
const stampArt = {
  fiets: g(18, 128, 0.94, bikeBig),
  huis: `<g transform="translate(40 128)">${house(0, { w: 96, floors: 0, gable: 'point', c: 'orange', box: 0 })}</g>`,
  molen: `<g transform="translate(88 130) scale(.34)">${millBody}<g transform="translate(0 -280) rotate(24)">${sails}</g></g>`,
  kaas: g(18, 122, 1, cheese),
}
for (const [k, v] of Object.entries(stampArt)) A[`word-${k}`] = { vb: [0, 0, 176, 140], svg: v }

/* ---- Dutch for your job: a thing from each trade, with its word from the course ---- */
const box = (x, y, w, h) => `<path d="M${x} ${y}h${w}v${h}h${-w}z" fill="${C.crust}" stroke="${C.ink}" stroke-width="4.500" stroke-linejoin="round"/><path d="M${x + w * 0.4} ${y}h${w * 0.2}v${h * 0.42}h${-w * 0.2}z" fill="${C.paper}"/>`
const floor = (c = C.ink) => ln('M14 106H166', c, 5)
const wheel = (x, y, r, w = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.paper}" stroke="${C.ink}" stroke-width="${w}"/>`
const JOBS = {
  // de rolstoel
  zorg: [C.yellow, `${floor()}${ln('M52 26H66L74 66H112L122 92H136', C.ink, 7)}<path d="M66 24L75 66H112V56H86L78 24Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>${ln('M84 46H112V58', C.ink, 6)}${wheel(80, 76, 27, 7)}${ln('M80 50V102M54 76H106M62 58L98 94M98 58L62 94', C.ink, 2.5)}<circle cx="80" cy="76" r="6" fill="${C.ink}"/>${wheel(122, 96, 8, 5)}`],
  // de helm
  bouw: [C.delft, `<path d="M36 82a54 54 0 0 1 108 0z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="M76 80V28q14 -10 28 0V80Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>${ln('M58 76V50M122 76V50', C.ink, 5)}<path d="M20 82H160q4 14 -10 14H30q-14 0 -10 -14z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>`],
  // de bug
  it: [C.orange, `<path d="M38 18H142V84H38Z" fill="${C.ink}"/><path d="M46 26H134V76H46Z" fill="${C.paper}"/>${ln('M54 36H78M54 48H70M54 60H82', C.delft, 5)}<path d="M20 86H160L152 104H28Z" fill="${C.ink}"/>${ln('M74 95H106', C.paper, 4)}${ln('M94 40L86 34M94 51H84M94 62L86 69M122 40L130 34M122 51H132M122 62L130 69M103 32L98 26M113 32L118 26', C.ink, 4)}<ellipse cx="108" cy="52" rx="15" ry="19" fill="${C.olive}" stroke="${C.ink}" stroke-width="4"/><path d="M96 41Q108 30 120 41Z" fill="${C.ink}"/>${ln('M108 42V70', C.ink, 3.5)}`],
  // de heftruck
  logistiek: [C.paper, `${floor()}${ln('M112 14V100', C.ink, 8)}${ln('M112 98H164', C.ink, 6)}${box(120, 56, 38, 38)}${box(124, 28, 28, 28)}<path d="M34 92V58H66L74 72H104V92Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>${ln('M44 58V22H92L100 72', C.ink, 6)}${ln('M58 56V44H70', C.delft, 7)}${ln('M84 70L78 54', C.ink, 5)}${wheel(48, 95, 11, 7)}${wheel(92, 95, 11, 7)}`],
  // het gerecht
  horeca: [C.delft, `<ellipse cx="90" cy="78" rx="52" ry="24" fill="${C.paper}" stroke="${C.ink}" stroke-width="5"/><ellipse cx="90" cy="76" rx="36" ry="14" fill="${C.butter}"/><path d="M62 76q4 -26 30 -24t28 24q-28 12 -58 0z" fill="${C.orange}" stroke="${C.ink}" stroke-width="4"/>${ln('M76 62l10 10M92 58l10 10', C.ink, 4)}<circle cx="70" cy="80" r="6" fill="${C.olive}"/><circle cx="82" cy="84" r="6" fill="${C.olive}"/><circle cx="112" cy="81" r="6" fill="${C.yellow}"/>${ln('M20 50V104M12 32V46Q12 52 20 52T28 46V32M20 32V50', C.paper, 5)}<path d="M156 32q12 10 8 38h-8z" fill="${C.paper}"/>${ln('M157 34V104', C.paper, 5)}${ln('M78 40q-6 -8 0 -15t0 -13M98 40q-6 -8 0 -15t0 -13', C.paper, 4.5)}`],
  // het lokaal
  onderwijs: [C.yellow, `<path d="M26 16H154V84H26Z" fill="${C.moss}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>${T(68, 62, 38, 'aap', C.paper)}${ln('M106 40H140M106 54H134M106 68H138', C.paper, 4)}<path d="M18 86H162V95H18Z" fill="${C.ink}"/><path d="M122 86q-14 -4 -12 -17t18 -8q16 -6 18 8t-12 17q-6 2 -12 0z" fill="${C.orange}" stroke="${C.ink}" stroke-width="4"/>${ln('M128 61q1 -8 7 -11', C.ink, 4)}${ln('M40 82H62', C.paper, 6)}`],
  // de factuur
  financien: [C.paper, `<g transform="rotate(-5 80 60)"><path d="M44 12H116V104H44Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="M54 22H84V32H54Z" fill="${C.delft}"/>${ln('M54 46H88M54 58H82M54 70H88M100 46H106M98 58H106M100 70H106', C.ink, 4)}${ln('M54 82H106', C.orange, 5)}${T(82, 99, 16, '€ 480', C.ink)}</g><circle cx="138" cy="88" r="17" fill="${C.yellow}" stroke="${C.ink}" stroke-width="5"/>${T(138, 95.5, 21, '€', C.ink)}<circle cx="150" cy="56" r="13" fill="${C.yellow}" stroke="${C.ink}" stroke-width="5"/>${T(150, 62, 16, '€', C.ink)}`],
  // de kassa
  klant: [C.orange, `<path d="M92 18H142V44H92Z" fill="${C.ink}"/><path d="M98 24H136V38H98Z" fill="${C.yellow}"/>${ln('M117 44V56', C.ink, 7)}<path d="M50 34L56 12H82V56H50Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="4.500" stroke-linejoin="round"/>${ln('M60 26H74M60 36H74', C.delft, 4)}<path d="M34 54H146L156 84H24Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M56 64H60M74 64H78M92 64H96M52 75H56M72 75H76M92 75H96', C.paper, 7)}${ln('M118 64H132M120 75H136', C.yellow, 7)}<path d="M20 84H160V106H20Z" fill="${C.ink}"/>${ln('M78 95H102', C.paper, 5)}`],
}
for (const [k, [c, v]] of Object.entries(JOBS)) A[`job-${k}`] = { vb: [0, 0, 180, 120], k: 2.2, solid: 1, q: 62, svg: `<path d="M-20 -20H200V140H-20Z" fill="${c}"/>${v}` }

/* ---- the mailbox ---- */
A['mailbox'] = { vb: [-12, -330, 264, 336], svg: `<path d="M96 0V-92H144V0Z" fill="${C.ink}"/><path d="M70 0H170V-10H70Z" fill="${C.ink}"/><path d="M0 -92V-268Q0 -318 52 -318H188Q240 -318 240 -268V-92Z" fill="${C.orange}"/><path d="M0 -112H240V-92H0Z" fill="${C.ink}"/><path d="M24 -262H216V-238H24Z" fill="${C.ink}"/>${ln('M24 -234H216', C.paper, 5)}<path d="M56 -206H184V-140H56Z" fill="${C.paper}"/>${T(120, -178, 21, 'POST VAN', C.ink)}${T(120, -154, 21, 'OWLY', C.ink)}` }
A['mailbox-back'] = undefined
delete A['mailbox-back']
/* the stall's awning over the prices: one tile, 120 wide */
A['awning'] = { vb: [0, 0, 480, 74], svg: `<path d="M0 0H480V12H0Z" fill="${C.ink}"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 60} 12h60v34q-30 26 -60 0z" fill="${i % 2 ? C.paper : C.orange}"/>`).join('')}` }
/* the key opens Volledig, the crown is Pro */
A['key'] = { vb: [0, 0, 76, 76], svg: `<circle cx="24" cy="24" r="16" fill="none" stroke="${C.ink}" stroke-width="13"/>${ln('M34 34L66 66M54 54L64 44M44 44L52 36', C.ink, 13)}<circle cx="24" cy="24" r="16" fill="none" stroke="${C.yellow}" stroke-width="6"/>${ln('M34 34L66 66M54 54L64 44M44 44L52 36', C.yellow, 6)}` }
A['crown'] = { vb: [0, 0, 76, 76], svg: `<path d="M8 62V20L25 36L38 10L51 36L68 20V62Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>${ln('M8 52H68', C.ink, 4)}<circle cx="38" cy="42" r="4.500" fill="${C.yellow}"/>` }
/* the two other ways to buy, under the prices: on the web (pay on a computer, open on the phone) and as a gift */
const keyBig = `<circle cx="24" cy="24" r="16" fill="none" stroke="${C.ink}" stroke-width="13"/>${ln('M34 34L66 66M54 54L64 44M44 44L52 36', C.ink, 13)}<circle cx="24" cy="24" r="16" fill="none" stroke="${C.yellow}" stroke-width="6"/>${ln('M34 34L66 66M54 54L64 44M44 44L52 36', C.yellow, 6)}`
A['buy-web'] = { vb: [0, 0, 300, 216], k: 2.8, svg: `<path d="M34 12Q34 4 42 4H232Q240 4 240 12V142H34Z" fill="${C.ink}"/><path d="M46 16H228V132H46Z" fill="${C.paper}"/><path d="M46 16H228V36H46Z" fill="${C.orange}"/>${ln('M58 26H60M72 26H74M86 26H88', C.paper, 7)}${g(92, 44, 1.12, keyBig)}<path d="M8 146H262L250 168H20Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M112 156H158', C.ink, 5)}<path d="M206 66Q206 54 218 54H280Q292 54 292 66V198Q292 210 280 210H218Q206 210 206 198Z" fill="${C.ink}"/><path d="M215 70H283V190H215Z" fill="${C.yellow}"/>${ln('M242 62H256', C.paper, 4)}<path d="M228 124H270V158H228Z" fill="${C.ink}"/><path d="M236 124V112a13 13 0 0 1 25 -5" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><circle cx="249" cy="138" r="5" fill="${C.yellow}"/>${ln('M249 139V148', C.yellow, 5)}` }
A['buy-gift'] = { vb: [0, 0, 260, 240], svg: `<path d="M34 118H214V232H34Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M106 118H142V229H106Z" fill="${C.orange}"/><path d="M124 82C96 8 30 14 38 52C44 82 92 88 124 82Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M124 82C152 8 218 14 210 52C204 82 156 88 124 82Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>${ln('M108 72Q88 44 66 48M140 72Q160 44 182 48', C.ink, 6)}<path d="M20 82H228V122H20Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M106 85H142V119H106Z" fill="${C.orange}"/><path d="M106 66H142V94H106Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M142 92Q176 104 186 134', C.ink, 4)}<g transform="translate(186 134) rotate(14)"><path d="M-30 14L0 -10L30 14V84H-30Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><circle cy="8" r="5" fill="${C.ink}"/>${g(-23, 27, 0.66, keyBig)}</g>` }
/* how it works, one step a tile: solid, like the trades */
const phoneAt = (x, y, screen, inner = '') => `<g transform="translate(${x} ${y})"><path d="M0 9Q0 0 9 0H49Q58 0 58 9V91Q58 100 49 100H9Q0 100 0 91Z" fill="${C.ink}"/><path d="M6 12H52V86H6Z" fill="${screen}"/>${ln('M24 6H34', C.paper, 2.500)}${inner}</g>`
const bag = (x, y, s) => g(x, y, s, `<path d="M36 22V12Q36 4 44 4H72Q80 4 80 12V22" fill="none" stroke="${C.ink}" stroke-width="8"/><path d="M4 28Q4 20 12 20H104Q112 20 112 28V82Q112 90 104 90H12Q4 90 4 82Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="6"/><path d="M4 50Q58 66 112 50" fill="none" stroke="${C.ink}" stroke-width="5"/><path d="M50 48H66V66H50Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>`)
const crownBig = (x, y, s, c = C.yellow) => g(x, y, s, `<path d="M8 62V20L25 36L38 10L51 36L68 20V62Z" fill="${c}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M10 52H66', C.ink, 4)}`)
const STEPS = {
  app: [C.yellow, `${phoneAt(61, 10, C.paper, `${ln('M29 22V52M17 41L29 53L41 41', C.orange, 8)}${ln('M14 70H44', C.delft, 7)}`)}`],
  work: [C.orange, bag(33, 12, 0.98)],
  crown: [C.delft, `<circle cx="90" cy="60" r="45" fill="${C.orange}"/>${crownBig(46, 19, 1.16)}`],
  pay: [C.orange, `<g transform="rotate(-8 90 60)"><path d="M32 30Q32 22 40 22H140Q148 22 148 30V90Q148 98 140 98H40Q32 98 32 90Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="6"/><path d="M32 36H148V52H32Z" fill="${C.ink}"/><path d="M44 62H66V79H44Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="4"/>${ln('M80 72H94M102 72H116M124 72H136M80 85H112', C.paper, 5)}</g>`],
  mail: [C.delft, `${g(78, 2, 0.72, keyBig)}<path d="M36 50L90 18L144 50" fill="${C.butter}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="M56 60V34H124V60Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>${g(72, 27, 0.5, keyBig)}<path d="M36 50V106H144V50L90 86Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M36 106L74 76M144 106L106 76', C.ink, 5)}`],
  open: [C.yellow, `${phoneAt(61, 10, C.paper, `${ln('M14 26H44M14 36H36', C.delft, 4)}<path d="M12 50H46V68H12Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>${ln('M22 59H36', C.paper, 4)}`)}${ln('M126 56L142 48M128 70H146M126 84L142 92M54 56L38 48M52 70H34M54 84L38 92', C.ink, 5)}`],
  key: [C.paper, `<circle cx="90" cy="60" r="43" fill="${C.orange}"/>${ln('M90 6V12M90 108V114M36 60H30M150 60H144M52 22L47 17M128 22L133 17M52 98L47 103M128 98L133 103', C.delft, 6)}${g(55, 25, 0.94, keyBig)}`],
  code: [C.delft, `<g transform="rotate(-6 90 60)"><path d="M24 30H156V50a10 10 0 0 0 0 20V90H24V70a10 10 0 0 0 0 -20Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/>${ln('M118 36V84', C.orange, 4, 'stroke-dasharray="3 9"')}${T(71, 57, 18, 'CADEAU', C.ink)}${ln('M42 70H100', C.orange, 6)}${g(124, 47, 0.36, keyBig)}</g>`],
  give: [C.yellow, `<path d="M56 56H124V108H56Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="M82 56H98V106H82Z" fill="${C.orange}"/><path d="M90 42C78 10 46 14 52 30C56 42 78 46 90 42ZM90 42C102 10 134 14 128 30C124 42 102 46 90 42Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="M48 42H132V60H48Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="5" stroke-linejoin="round"/><path d="M82 44H98V58H82Z" fill="${C.orange}"/>`],
  enter: [C.paper, `<circle cx="90" cy="60" r="46" fill="${C.yellow}"/>${phoneAt(61, 10, C.delft, `<path d="M11 34H47V50H11Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="3"/>${ln('M17 42H19M24 42H26M31 42H33M38 42H40', C.ink, 5)}<path d="M16 60l8 8l16 -16" fill="none" stroke="${C.yellow}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`)}`],
}
for (const [k, [c, v]] of Object.entries(STEPS)) A[`step-${k}`] = { vb: [0, 0, 180, 120], k: 2.6, solid: 1, q: 62, svg: `<path d="M-20 -20H200V140H-20Z" fill="${c}"/>${v}` }

/* the picture on top of a page */
const note = (x, y, r, c, inner, w = 74, h = 66) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0H${w}V${h}H0Z" fill="${c}" stroke="${C.ink}" stroke-width="4.500" stroke-linejoin="round"/>${inner}<circle cx="${w / 2}" cy="4" r="6" fill="${C.ink}"/></g>`
const up = (x, y, c = C.ink) => `<path d="M${x} ${y}l13 -16l13 16h-8v13h-10v-13z" fill="${c}"/>`
const ring = Array.from({ length: 4 }, (_, i) => `<path transform="rotate(${i * 90 + 45})" d="M-24 -101A104 104 0 0 1 24 -101L13 -55A57 57 0 0 0 -13 -55Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>`).join('')
const TOPS = {
  // Pro: a bag for work with the crown of Pro on it.
  pro: [[0, 0, 280, 296], `${bag(12, 86, 2.2)}${crownBig(82, 0, 1.52)}`],
  // Help: the lifebuoy that hangs beside every canal.
  help: [[0, 0, 320, 300], `<path d="M148 0H172V300H148Z" fill="${C.ink}"/><path d="M118 284H202V300H118Z" fill="${C.ink}"/><path d="M160 20m-52 0h104l18 20l-18 20h-104z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${T(166, 50, 28, 'HULP', C.ink)}<g transform="translate(160 176)"><path fill-rule="evenodd" d="M0 -104A104 104 0 1 0 0.100 -104ZM0 -56A56 56 0 1 1 -0.100 -56Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="7"/>${ring}<path d="M-74 -74C-128 -40 -128 40 -74 74M74 -74C128 -40 128 40 74 74" fill="none" stroke="${C.ink}" stroke-width="13" stroke-linecap="round"/><path d="M-74 -74C-128 -40 -128 40 -74 74M74 -74C128 -40 128 40 74 74" fill="none" stroke="${C.yellow}" stroke-width="6" stroke-linecap="round"/></g>`],
  // Feedback: a pin board with votes.
  board: [[0, 0, 340, 270], `<path d="M50 250L66 214H82L70 262ZM290 250L274 214H258L270 262Z" fill="${C.ink}"/><path d="M8 14H332V222H8Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="9" stroke-linejoin="round"/>${note(32, 38, -4, C.yellow, `${ln('M12 24H60M12 36H48', C.ink, 5)}${up(24, 56, C.delft)}`, 82, 74)}${note(136, 32, 3, C.paper, `${ln('M12 24H64M12 36H64M12 48H40', C.ink, 5)}`, 80, 66)}${note(238, 42, -3, C.delft, `${ln('M12 24H58M12 36H46', C.paper, 5)}${up(22, 58, C.yellow)}`, 74, 76)}${note(48, 134, 4, C.paper, `${ln('M12 22H58M12 34H44', C.ink, 5)}`, 76, 62)}${note(142, 122, -4, C.yellow, `<path d="M41 62C14 44 16 20 30 20Q38 20 41 30Q44 20 52 20C66 20 68 44 41 62Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="4.500" stroke-linejoin="round"/>`, 82, 76)}${note(240, 138, 5, C.paper, `${T(35, 50, 40, '?', C.delft)}`, 68, 64)}`],
  // Privacy: a padlock.
  lock: [[0, 0, 240, 290], `<path d="M56 136V88A64 64 0 0 1 184 88V136" fill="none" stroke="${C.ink}" stroke-width="42"/><path d="M56 136V88A64 64 0 0 1 184 88V136" fill="none" stroke="${C.paper}" stroke-width="26"/><path d="M12 144Q12 126 30 126H210Q228 126 228 144V264Q228 282 210 282H30Q12 282 12 264Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="9"/>${ln('M34 148V260', C.paper, 7)}<circle cx="120" cy="188" r="21" fill="${C.ink}"/><path d="M110 196H130L138 244H102Z" fill="${C.ink}"/>`],
  // Terms: a signed sheet.
  terms: [[0, 0, 300, 290], `<g transform="rotate(4 140 150)"><path d="M52 18H232V278H52Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/></g><g transform="rotate(-3 130 150)"><path d="M40 16H220V276H40Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M62 38H150V56H62Z" fill="${C.delft}"/>${ln('M62 80H198M62 98H198M62 116H168M62 144H198M62 162H198M62 180H140', C.ink, 6)}${ln('M62 246H150', C.ink, 4)}${ln('M66 238q10 -30 18 -8t16 -8t14 8t22 -6', C.delft, 6)}</g><g transform="translate(206 246) rotate(38)"><path d="M-11 -120H11V-20L0 6L-11 -20Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="M-11 -120H11V-98H-11Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/><path d="M-5 -6L0 6L5 -6Z" fill="${C.ink}"/></g>`],
  // Delete the account: the bin on the street.
  bin: [[0, 0, 250, 300], `<g transform="rotate(-9 92 60)"><path d="M58 18H128V110H58Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M72 38H114M72 52H106', C.ink, 5)}</g><g transform="rotate(12 150 60)"><path d="M118 30H180V110H118Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>${ln('M132 50H166M132 64H158', C.ink, 5)}</g><path d="M36 96H214L198 276H52Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"/><path d="M22 84H228V108H22Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"/>${ln('M84 136L90 246M125 136V246M166 136L160 246', C.paper, 6)}<circle cx="70" cy="272" r="20" fill="${C.ink}"/><circle cx="70" cy="272" r="7" fill="${C.paper}"/><path d="M168 280H204V292H168Z" fill="${C.ink}"/>`],
}
for (const [k, [vb, svg]] of Object.entries(TOPS)) A[`top-${k}`] = { vb, k: 2.4, svg }

/* the marker under a word */
A['marker'] = { vb: [0, 0, 240, 30], svg: `<path d="M6 12Q60 4 120 9T234 7L236 21Q170 18 120 23T8 25Z" fill="${C.yellow}"/>` }
/* solid ink, for whole panels */
for (const [k, c] of [['blue', C.delft], ['yellow', C.yellow], ['orange', C.orange]]) A[`ink-${k}`] = { vb: [0, 0, 300, 300], k: 1.5, solid: 1, dry: 7.4, q: 60, svg: `<path d="M-20 -20H340V340H-20Z" fill="${c}"/>` }

/* ---- the blog's covers, 1200 x 630, solid posters ---- */
const bg = (c) => `<path d="M-20 -20H1230V660H-20Z" fill="${c}"/>`
const bubble = (x, y, w, h, c, tail, inner, stroke = '') => `<g transform="translate(${x} ${y})"><path d="M24 0H${w - 24}Q${w} 0 ${w} 24V${h - 24}Q${w} ${h} ${w - 24} ${h}${tail === 'r' ? `H${w - 50}L${w - 40} ${h + 54}L${w - 110} ${h}H24` : `H110L40 ${h + 54}L50 ${h}H24`}Q0 ${h} 0 ${h - 24}V24Q0 0 24 0Z" fill="${c}" ${stroke}/>${inner}</g>`
const canal = (y) => `<path d="M-20 ${y}H1230V660H-20Z" fill="${C.delft}"/>${Array.from({ length: 16 }, (_, i) => ln(`M${(i * 173) % 1200} ${y + 28 + (i % 3) * 34}q12 -9 24 0t24 0t24 0`, C.paper, 4)).join('')}<path d="M-20 ${y - 12}H1230V${y + 2}H-20Z" fill="${C.ink}"/>`
const wagon = (x, w, c, word, tc = C.paper) => `<g transform="translate(${x} 0)"><path d="M0 -150H${w}V-34H0Z" fill="${c}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>${T(w / 2, -76, 52, word, tc)}<path d="M-14 -34H${w + 14}V-20H-14Z" fill="${C.ink}"/>${[34, w - 34].map((X) => `<circle cx="${X}" cy="-14" r="20" fill="${C.paper}" stroke="${C.ink}" stroke-width="9"/>`).join('')}</g>`
const signpost = (arms) => `<path d="M-9 0V-420H9V0Z" fill="${C.ink}"/><path d="M-40 0H40V-14H-40Z" fill="${C.ink}"/>${arms.map(([y, d, c, t, w, tc]) => (d > 0 ? `<path d="M-24 ${y}H${w - 40}L${w} ${y + 38}L${w - 40} ${y + 76}H-24Z" fill="${c}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>${T((w - 50) / 2, y + 50, 34, t, tc)}` : `<path d="M24 ${y}H${40 - w}L${-w} ${y + 38}L${40 - w} ${y + 76}H24Z" fill="${c}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>${T(-(w - 50) / 2, y + 50, 34, t, tc)}`)).join('')}`
const townhall = `<path d="M-250 0V-210H250V0Z" fill="${C.paper}"/><path d="M-250 0V-210H250V0" fill="none" stroke="${C.ink}" stroke-width="7"/><path d="M-280 -210L0 -330L280 -210Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M-34 -316V-430H34V-316Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="7"/><path d="M-46 -430L0 -492L46 -430Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><circle cy="-376" r="22" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6"/>${ln('M0 -390V-376L10 -370', C.ink, 5)}${[-210, -130, 90, 170].map((x) => `<rect x="${x}" y="-176" width="42" height="64" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6"/><rect x="${x}" y="-86" width="42" height="64" fill="${C.yellow}" stroke="${C.ink}" stroke-width="6"/>`).join('')}<path d="M-50 0V-130a50 50 0 0 1 100 0V0Z" fill="${C.delft}" stroke="${C.ink}" stroke-width="7"/><path d="M0 0V-178" stroke="${C.ink}" stroke-width="5"/>${T(0, -232, 38, 'STADHUIS', C.paper)}`
const phones = `<path d="M-130 30V-20a130 130 0 0 1 260 0V30" fill="none" stroke="${C.ink}" stroke-width="26"/><rect x="-166" y="10" width="66" height="116" rx="30" fill="${C.orange}" stroke="${C.ink}" stroke-width="8"/><rect x="100" y="10" width="66" height="116" rx="30" fill="${C.orange}" stroke="${C.ink}" stroke-width="8"/>`
const glasses = `${ln('M84 0Q100 -16 116 0M0 -6L-44 -30M200 -6L236 -36', C.ink, 13)}<circle cx="42" r="42" fill="${C.paper}" stroke="${C.ink}" stroke-width="13"/><circle cx="158" r="42" fill="${C.paper}" stroke="${C.ink}" stroke-width="13"/>${ln('M24 -10L40 -24M140 -10L156 -24', C.delft, 8)}`
const COVERS = {
  'inburgering-exam-a2': `${bg(C.yellow)}${g(300, 96, 1.5, paper(`<path d="M22 24H132V52H22Z" fill="${C.delft}"/>${T(77, 46, 22, 'A2')}${ln('M22 76H190M22 92H150', C.ink, 6)}${opt(32, 128, 0, 84)}${opt(32, 156, 1, 110)}${opt(32, 184, 0, 66)}${ln('M22 216H190M22 232H120', C.ink, 6)}`), -6)}${g(860, 250, 1.75, clockFace)}<g transform="translate(860 250) scale(1.75)">${ln('M0 0V-48', C.orange, 9)}${ln('M0 0L30 18', C.ink, 9)}<circle r="8" fill="${C.ink}"/></g>${g(560, 560, 1.5, pen)}`,
  'knm-exam': `${bg(C.paper)}${g(980, 150, 1.05, `<circle r="90" fill="${C.yellow}"/>`)}${g(130, 80, 1.3, cloud)}${g(600, 540, 1.02, townhall)}${g(200, 540, 1.5, tree(C.olive))}${g(1010, 540, 1.7, tree(C.olive))}${g(300, 540, 2.2, flag.replace(/M8 96V6/, 'M8 0V6').replace(/^/, ''))}<path d="M-20 540H1230V660H-20Z" fill="${C.orange}"/><path d="M-20 536H1230V550H-20Z" fill="${C.ink}"/>${g(110, 636, 1.05, tulip(0, 50, C.yellow) + tulip(40, 60, C.paper) + tulip(80, 48, C.yellow))}${g(900, 636, 1.05, tulip(0, 50, C.paper) + tulip(40, 60, C.yellow) + tulip(80, 48, C.paper) + tulip(120, 58, C.yellow))}`,
  'de-or-het': `${bg(C.paper)}<path d="M-20 -20H600V660H-20Z" fill="${C.delft}"/><path d="M600 -20H1230V660H600Z" fill="${C.orange}"/>${T(300, 210, 200, 'de')}${T(900, 210, 200, 'het', C.ink)}<path d="M120 300H480V560H120Z" fill="${C.paper}"/>${g(146, 532, 2, bikeBig)}<path d="M720 300H1080V560H720Z" fill="${C.paper}"/>${g(830, 540, 1.45, house(0, { w: 96, floors: 1, gable: 'point', c: 'yellow' }))}`,
  'how-long-to-learn-dutch': `${bg(C.paper)}${g(850, 230, 1, `<circle r="170" fill="${C.yellow}"/>${Array.from({ length: 12 }, (_, i) => `<path transform="rotate(${i * 30})" d="M0 -154V-${i % 3 ? 138 : 122}" stroke="${C.ink}" stroke-width="${i % 3 ? 7 : 12}" stroke-linecap="round"/>`).join('')}${ln('M0 0V-104', C.ink, 14)}${ln('M0 0L66 40', C.ink, 14)}<circle r="13" fill="${C.orange}"/>`)}${g(120, 70, 1.4, cloud)}${g(470, 120, 1.2, cloud2)}<g transform="translate(-30 500) scale(1.12)">${row(LEFT, 0)}</g>${canal(512)}${g(760, 470, 1.35, hull)}`,
  'dutch-word-order': `${bg(C.yellow)}${g(160, 70, 1.4, cloud.replaceAll(C.grey, C.paper))}${g(820, 100, 1.6, cloud.replaceAll(C.grey, C.paper))}<path d="M-20 480H1230V660H-20Z" fill="${C.olive}"/>${ln('M-20 470H1230', C.ink, 14)}${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 60} 478h26v18h-26z" fill="${C.ink}"/>`).join('')}<g transform="translate(-24 466)">${wagon(20, 262, C.delft, 'Morgen')}${ln('M290 -28H316', C.ink, 9)}${wagon(322, 150, C.orange, 'ga', C.ink)}${ln('M480 -28H506', C.ink, 9)}${wagon(512, 140, C.delft, 'ik')}${ln('M660 -28H686', C.ink, 9)}${wagon(692, 318, C.delft, 'naar Delft')}${ln('M1018 -28H1044', C.ink, 9)}<g transform="translate(1050 0)"><path d="M0 -34V-190H120L170 -120V-34Z" fill="${C.orange}" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/><path d="M50 -170H108L140 -124H50Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="7"/><path d="M-14 -34H190V-20H-14Z" fill="${C.ink}"/><circle cx="40" cy="-14" r="20" fill="${C.paper}" stroke="${C.ink}" stroke-width="9"/><circle cx="130" cy="-14" r="20" fill="${C.paper}" stroke="${C.ink}" stroke-width="9"/></g></g>${g(170, 604, 1.15, cow)}${g(840, 590, 1.2, sheep)}${g(930, 612, 1.2, sheep)}`,
  'dutch-b1-exam': `${bg(C.paper)}${g(180, 130, 1, `<circle r="84" fill="${C.yellow}"/>`)}${g(900, 60, 1.5, cloud)}<path d="M-20 470Q300 400 640 440T1230 420V660H-20Z" fill="${C.olive}"/>${ln('M600 680C600 560 560 520 420 480S200 440 130 430', C.paper, 56)}${ln('M600 680C600 560 640 520 780 476S1000 430 1080 424', C.paper, 56)}${ln('M600 680C600 560 560 520 420 480S200 440 130 430', C.delft, 6, 'stroke-dasharray="22 20"')}${ln('M600 680C600 560 640 520 780 476S1000 430 1080 424', C.delft, 6, 'stroke-dasharray="22 20"')}${g(130, 430, 0.95, millBody)}<g transform="translate(130 164) scale(.95) rotate(18)">${sails}</g>${g(1040, 424, 1.1, house(0, { w: 110, floors: 2, gable: 'step', c: 'orange', cols: 2 }))}${g(600, 540, 1.02, signpost([[-400, -1, C.delft, 'INBURGERING', 300, C.paper], [-300, 1, C.orange, 'STAATSEXAMEN', 320, C.ink]]))}`,
  'dutch-people-switch-to-english': `${bg(C.orange)}${bubble(110, 80, 420, 190, C.paper, 'l', T(210, 128, 84, 'Hoi!', C.ink))}${bubble(640, 160, 440, 190, C.delft, 'r', `${T(220, 126, 76, 'Hi there!')}${ln('M60 98H380', C.yellow, 12)}`)}<path d="M-20 540H1230V660H-20Z" fill="${C.ink}"/>${g(420, 536, 2.1, cup(C.delft))}${g(760, 536, 2.1, cup(C.yellow))}${g(436, 450, 1.2, steam)}${g(776, 450, 1.2, steam)}`,
  'inburgering-speaking-exam': `${bg(C.delft)}<path d="M270 110H930V470H270Z" fill="${C.paper}" stroke="${C.ink}" stroke-width="12" stroke-linejoin="round"/><path d="M200 486H1000L1040 540H160Z" fill="${C.yellow}" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round"/>${g(600, 250, 1.12, phones)}${bubble(520, 210, 160, 100, C.yellow, 'l', T(80, 72, 60, '...', C.ink))}<path d="M-20 556H1230V660H-20Z" fill="${C.orange}"/><path d="M-20 548H1230V560H-20Z" fill="${C.ink}"/>`,
  'a2-reading-test': `${bg(C.orange)}${g(330, 60, 2.1, paper(`<path d="M22 24H152V54H22Z" fill="${C.delft}"/>${T(87, 47, 21, 'GEMEENTE')}${ln('M22 80H182M22 100H196M22 120H170M22 152H190M22 172H196M22 192H130M22 226H110', C.ink, 7)}<path d="M18 143H200V161H18Z" fill="${C.yellow}" opacity=".99"/>${ln('M22 152H190', C.ink, 7)}`), 5)}${g(790, 420, 1.5, glasses)}`,
  'a2-listening-test': `${bg(C.yellow)}${g(600, 345, 1.95, phones)}${bubble(480, 250, 240, 130, C.paper, 'l', T(120, 92, 74, 'A2', C.ink))}${ln('M150 300V400M195 260V440M240 310V390M960 310V390M1005 260V440M1050 300V400', C.delft, 20)}<path d="M-20 600H1230V660H-20Z" fill="${C.ink}"/>`,
}
A['top-read'] = { vb: [-14, -14, 326, 320], k: 2.4, svg: `${paper(`<path d="M22 24H152V54H22Z" fill="${C.delft}"/>${T(87, 47, 21, 'GEMEENTE')}${ln('M22 80H182M22 100H196M22 120H170M22 152H190M22 172H196M22 192H130', C.ink, 7)}`)}${g(130, 236, 0.72, glasses)}` }
A['top-listen'] = { vb: [-180, -165, 360, 305], k: 2.4, svg: `${phones}${bubble(-62, -50, 124, 76, C.yellow, 'l', T(62, 53, 46, 'A2', C.ink), `stroke="${C.ink}" stroke-width="6"`).replace('L40 130L50 76', 'L36 104L44 76')}` }
for (const [k, svg] of Object.entries(COVERS)) A[`cover-${k}`] = { vb: [0, 0, 1200, 630], k: 1, S: 5, solid: 1, q: 70, both: 1, svg }

Object.defineProperty(module.exports, 'draw', { enumerable: false, value: { house, row, tree, lamp, cloud, cloud2, far, tulip, millBody, sails, cyclist, gull, hull, flag, quay, water, ln, g, T, f, C, sheep, cow, sailboat, light, cup, steam, pen, clockFace, paper, opt, bikeBig, cheese, width } })
