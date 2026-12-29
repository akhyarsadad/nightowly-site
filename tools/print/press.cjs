/**
 * The press: turns a flat drawing into the grainy three-ink poster print of the Dutchy app (orange, yellow and Delft blue
 * on cream paper; halftone dots, dry ink, rough edges, plates a hair out of line). Same recipe as the app's
 * scripts/street-art.mjs. SVG filters are far too slow to run on a visitor's phone, so everything is printed here once.
 */
const INK = { o: '#e8603c', y: '#ffc62e', b: '#1f45c4' }
const PAPER = '#f8ecd4'
// A flat colour in a drawing, and the inks it is printed with (0..1; between 0 and 1 is dots).
const MIX = {
  '#241e1b': { o: 1, b: 1 }, // ink
  '#1f45c4': { b: 1 }, // delft
  '#e8603c': { o: 1 }, // orange
  '#ffc62e': { y: 1 }, // yellow
  '#17594a': { y: 1, b: 0.3 }, // olive
  '#2d5a4c': { y: 1, b: 0.5 }, // dark olive
  '#7a3b52': { o: 1, b: 0.4 }, // plum
  '#a96c3b': { o: 1, y: 0.6, b: 0.4 }, // brown
  '#eda593': { o: 0.3 }, // pink
  '#f6e6c8': { b: 0.3 }, // grey blue
  '#b9dedb': { b: 0.13 }, // pale blue
  '#eea987': { o: 0.22 }, // pale orange
  '#ffe9a3': { y: 0.45 }, // pale yellow
  '#c67a35': { o: 1, y: 0.6 }, // crust
  '#2b2947': { o: 0.45, b: 1 }, // night
  '#fff8ea': {}, // paper
}
const C = { ink: '#241e1b', delft: '#1f45c4', orange: '#e8603c', yellow: '#ffc62e', olive: '#17594a', moss: '#2d5a4c', plum: '#7a3b52', brown: '#a96c3b', pink: '#eda593', grey: '#f6e6c8', pale: '#b9dedb', blush: '#eea987', butter: '#ffe9a3', crust: '#c67a35', night: '#2b2947', paper: '#fff8ea' }

/** `S`: the size of a halftone cell in drawing units. `seed` changes the wobble, for a second frame of the same drawing. */
function plates(inner, [x, y, w, h], { S = 3, seed = 4, dry = 6.9 } = {}) {
  const u = S / 3
  const box = `x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}"`
  const pats = new Set()
  const plate = (k) =>
    inner.replace(/#[0-9a-f]{6}\b/gi, (c) => {
      const mix = MIX[c.toLowerCase()]
      if (!mix) throw new Error(`No ink for ${c}`)
      const v = mix[k] ?? 0
      if (!v) return '#ffffff'
      if (v === 1) return INK[k]
      pats.add(`${k}${v}`)
      return `url(#z${k}${String(v).replace('.', '')})`
    })
  const layers = ['y', 'o', 'b'].map((k, i) => `<g filter="url(#e)" style="mix-blend-mode:multiply" transform="translate(${[1.2, -1, 0][i] * u} ${[0.9, 0.7, 0][i] * u})"><rect ${box} fill="#fff"/>${plate(k)}</g>`).join('')
  const dots = [...pats].map((p) => `<pattern id="z${p.replace('.', '')}" width="${S}" height="${S}" patternUnits="userSpaceOnUse" patternTransform="rotate(${{ o: 15, y: 0, b: 45 }[p[0]]})"><rect x="-1" y="-1" width="${S + 2}" height="${S + 2}" fill="#fff"/><circle cx="${S / 2}" cy="${S / 2}" r="${(S * Math.sqrt(+p.slice(1) / Math.PI)).toFixed(2)}" fill="${INK[p[0]]}"/></pattern>`).join('')
  const rough = `<feTurbulence type="fractalNoise" baseFrequency="${0.075 / u}" numOctaves="2" seed="${seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="${2 * u}" result="d"/>`
  const grain = `<feTurbulence type="fractalNoise" baseFrequency="${0.8 / u}" numOctaves="2" seed="${seed + 5}"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -9 ${dry}" result="g"/><feComposite in="d" in2="g" operator="in"/>`
  const filter = (id, more) => `<filter id="${id}" filterUnits="userSpaceOnUse" ${box} color-interpolation-filters="sRGB">${rough}${more}</filter>`
  const svg = (b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" style="display:block;width:100vw;height:100vh;isolation:isolate"><defs>${filter('e', grain)}${filter('m', '')}${dots}</defs>${b}</svg>`
  return { ink: svg(`<rect ${box} fill="${PAPER}"/>${layers}`), mask: svg(`<g filter="url(#m)">${inner}</g>`) }
}
module.exports = { INK, PAPER, MIX, C, plates }
