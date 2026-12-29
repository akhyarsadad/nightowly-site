#!/usr/bin/env node
/**
 * Prints the landing page's and the blog's art to site/dutchy/img/print/*.webp.
 *
 *   node tools/print/bake.cjs [name ...]     needs Playwright's Chromium and python3 with Pillow
 *
 * Every piece in art.cjs is { vb: [x, y, w, h], k: pixels per unit, S: dot size, svg, solid }. `solid` pieces have paper
 * behind them; the others are cut out and transparent.
 */
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const { mkdirSync, writeFileSync, rmSync } = require('node:fs')
const { join } = require('node:path')
const { plates } = require('./press.cjs')
const ART = require('./art.cjs')
const OUT = join(__dirname, '../../site/dutchy/img/print')
const TMP = join(require('node:os').tmpdir(), 'dutchy-print')
const FONT = `<style>@font-face{font-family:Gabarito;font-weight:400 900;src:url(data:font/woff2;base64,${require('node:fs').readFileSync(join(__dirname, '../../site/dutchy/fonts/gabarito.woff2'), 'base64')})}</style>`
;(async () => {
  const only = process.argv.slice(2)
  const names = Object.keys(ART).filter((n) => !only.length || only.some((o) => n === o || n.startsWith(o + '-')))
  rmSync(TMP, { recursive: true, force: true })
  mkdirSync(TMP, { recursive: true })
  mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const jobs = []
  for (const n of names) {
    const a = ART[n], [, , w, h] = a.vb, k = a.k ?? 2
    const page = await browser.newPage({ viewport: { width: Math.ceil(w), height: Math.ceil(h) }, deviceScaleFactor: k })
    // Frames of one drawing sit side by side in one picture.
    const frames = a.frames ?? [a.svg]
    for (const [i, svg] of frames.entries()) {
      const p = plates(svg, a.vb, { S: a.S ?? 3, seed: (a.seed ?? 4) + i * (a.boil ? 7 : 0), dry: a.dry })
      for (const part of a.solid ? ['ink'] : ['ink', 'mask']) {
        await page.setContent(`${FONT}<body style="margin:0;background:transparent">${p[part]}</body>`)
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: join(TMP, `${n}-${i}-${part}.png`), omitBackground: true })
      }
    }
    await page.close()
    jobs.push({ n, frames: frames.length, solid: !!a.solid, q: a.q ?? 66, both: !!a.both })
  }
  await browser.close()
  writeFileSync(join(TMP, 'jobs.json'), JSON.stringify(jobs))
  execFileSync('python3', ['-c', `
import json, os
from PIL import Image
T, O = ${JSON.stringify(TMP)}, ${JSON.stringify(OUT)}
for j in json.load(open(T + '/jobs.json')):
    ims = []
    for i in range(j['frames']):
        im = Image.open(f"{T}/{j['n']}-{i}-ink.png").convert('RGBA')
        if not j['solid']:
            im.putalpha(Image.open(f"{T}/{j['n']}-{i}-mask.png").convert('RGBA').getchannel('A'))
        ims.append(im)
    w, h = ims[0].size
    sheet = Image.new('RGBA', (w * len(ims), h), (248, 236, 212, 0))
    for i, im in enumerate(ims): sheet.paste(im, (i * w, 0))
    # A cover is a share picture too, and some apps still want a JPG for that.
    if j['both']: sheet.convert('RGB').save(f"{O}/{j['n']}.jpg", quality=j['q'], optimize=True, progressive=True)
    (sheet.convert('RGB') if j['solid'] else sheet).save(f"{O}/{j['n']}.webp", quality=j['q'], alpha_quality=80, method=6)
    p = f"{O}/{j['n']}.webp"
    print(j['n'], sheet.size, round(os.path.getsize(p) / 1024), 'KB')
`], { stdio: 'inherit' })
})()
