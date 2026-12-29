/* Opens every page of a build in a browser, at 360 and 1280 px: node tools/check-pages.cjs _site
   Fails on a script error, a file that does not load, a page that runs off the edge, a store badge or a Start button that
   does nothing (also as an iPhone), and a newsletter block whose picture covers its text. Needs Playwright. */
const { chromium } = require('playwright')
const fs = require('fs'), http = require('http'), path = require('path')
const ROOT = path.resolve(process.argv[2] || '_site')
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', xml: 'text/xml', json: 'application/json' }
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

const pages = []
;(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name === 'index.html') pages.push('/' + path.relative(ROOT, dir).split(path.sep).join('/') + (dir === ROOT ? '' : '/'))
  }
})(ROOT)

const server = http.createServer((q, r) => {
  let f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0]))
  if (f.startsWith(ROOT) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html')
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' })
  fs.createReadStream(f).pipe(r)
})

async function look(browser, base, url, kind) {
  const bad = []
  const c = await browser.newContext({ viewport: kind === 'desktop' ? { width: 1280, height: 800 } : { width: 360, height: 760 }, userAgent: kind === 'iphone' ? IPHONE : undefined, reducedMotion: kind === 'phone' ? 'no-preference' : 'reduce' })
  const p = await c.newPage()
  // Another server (the feedback board, the mailing list) is not part of the build.
  await p.route((u) => u.origin !== base, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"ok":true,"items":[]}' }))
  p.on('pageerror', (e) => bad.push('script error: ' + e.message))
  p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url().replace(base, '')}`) })
  await p.goto(base + url, { waitUntil: 'load' })
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (over > 0) bad.push(`runs ${over}px off the edge`)
  // The letter flies: look at every moment of its flight, on the phone where it is under the form.
  const covered = await p.evaluate(() => {
    const env = document.querySelector('.post-box .env'), out = new Set()
    if (!env) return []
    const fly = env.getAnimations()[0], len = fly ? fly.effect.getTiming().duration : 0
    if (fly) fly.pause()
    for (let t = 0; t <= len; t += 100) {
      if (fly) fly.currentTime = Math.min(t, len - 1)
      for (const e of document.querySelectorAll('.post-box img')) {
        const b = e.getBoundingClientRect()
        for (const x of document.querySelectorAll('.post .say, .news > label, .news-row, .news-small')) {
          const a = x.getBoundingClientRect()
          if (a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.add(x.className || x.tagName)
        }
      }
    }
    return [...out]
  })
  if (covered.length) bad.push('the letter covers ' + covered.join(', '))
  // Both store badges stand on the first screen of the landing page (the owner, 29 Dec 2026: "like before").
  if (/^\/dutchy\/(nl\/)?$/.test(url)) {
    const seen = await p.evaluate(() => [...document.querySelectorAll('.hero-act .stores img')].filter((e) => { const r = e.getBoundingClientRect(); return r.height >= 40 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth }).length)
    if (seen !== 2) bad.push(`${seen} of the 2 store badges on the first screen`)
  }
  const open = () => p.evaluate(() => !!document.querySelector('#soon[open]'))
  const press = async (sel) => {
    for (let i = 0, n = await p.locator(sel).count(); i < n; i++) {
      const b = p.locator(sel).nth(i)
      if (!(await b.isVisible())) continue
      await b.evaluate((e) => e.click())
      if (!(await open())) bad.push(`${sel} number ${i + 1} does nothing`)
      else await p.evaluate(() => document.getElementById('soon').close('no'))
    }
  }
  if (await p.locator('#soon').count()) {
    await press('[data-soon]')
    if (kind === 'iphone') await press('[data-get]')
    // The window's button to the newsletter: the field on this page, or the form on the landing page.
    if (await p.locator('[data-soon]').count()) {
      await p.evaluate(() => document.getElementById('soon').showModal())
      await p.locator('#soon button[value="post"]').click()
      const there = await p.waitForFunction(() => (document.activeElement && document.activeElement.id === 'news-mail') || (location.hash === '#post' && document.getElementById('news-mail')), null, { timeout: 5000 }).catch(() => null)
      if (!there) bad.push('the window does not lead to the newsletter')
    }
  } else if (kind === 'iphone' && await p.locator('[data-get]').count()) {
    const h = await p.locator('[data-get]').first().getAttribute('href')
    if (!/apps\.apple\.com/.test(h)) bad.push('Start does not go to the App Store on an iPhone')
  }
  await c.close()
  return bad.map((b) => `${url} (${kind}): ${b}`)
}

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`, browser = await chromium.launch(), found = []
  const jobs = pages.flatMap((u) => ['desktop', 'phone', 'iphone'].map((k) => [u, k]))
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) found.push(...await look(browser, base, j[0], j[1]).catch((e) => [`${j[0]} (${j[1]}): ${e.message.split('\n')[0]}`])) }))
  await browser.close()
  server.close()
  console.log(found.sort().join('\n') || `${pages.length} pages in a browser, nothing wrong`)
  process.exit(found.length ? 1 : 0)
})
