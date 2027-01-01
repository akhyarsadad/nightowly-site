/* Opens every page of a build in a browser, from 320 to 1280 px: node tools/check-pages.cjs _site
   Fails on a script error, a file that does not load, a page that runs off the edge, text that is cut, spills out of its box
   or lies over other text (questions and the menu open, and with text at 125 %), a store badge or a Start button that
   does nothing (also as an iPhone and an Android phone), a price button with the wrong next step, a newsletter block whose picture covers its text, and statistics before a yes. Needs Playwright. */
const { chromium } = require('playwright')
const fs = require('fs'), http = require('http'), path = require('path')
const ROOT = path.resolve(process.argv[2] || '_site')
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', xml: 'text/xml', json: 'application/json' }
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'

const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'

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

// Every line of text on the page: is it whole, inside its box and clear of the other text?
function texts(big) {
  const out = new Set(), vw = document.documentElement.clientWidth, lines = []
  const name = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '')
  const shown = (e) => {
    for (let x = e; x; x = x.parentElement) {
      const c = getComputedStyle(x)
      if (c.display === 'none' || c.visibility === 'hidden' || c.opacity === '0' || (x.tagName === 'DETAILS' && !x.open && !e.closest('summary'))) return false
    }
    return true
  }
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  for (let n; (n = walk.nextNode());) {
    const t = n.textContent.trim().slice(0, 40), e = n.parentElement
    // Not for the eye: the skip link, the name beside the logo on a phone, the field for bots. APrompter's prompter scrolls.
    if (!t || /SCRIPT|STYLE|NOSCRIPT|TEMPLATE/.test(e.tagName) || e.closest('.skip, .sr-only, .brand-name, .news-trap, .prompter, svg') || !shown(e)) continue
    // With big text a table may scroll sideways; at the normal size it has to fit.
    if (big && e.closest('.table-scroll')) continue
    const g = document.createRange()
    g.selectNodeContents(n)
    for (const r of g.getClientRects()) {
      if (r.width < 2 || r.height < 2) continue
      if (r.right > vw + 1 || r.left < -1) out.add(`"${t}" runs off the screen`)
      for (let x = e; x && x !== document.body; x = x.parentElement) {
        const c = getComputedStyle(x), b = x.getBoundingClientRect()
        if (c.display === 'inline' || c.display === 'contents') continue
        const clips = c.overflowX !== 'visible', box = clips || c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none' || parseFloat(c.borderLeftWidth) > 0
        if (box && (r.right > b.right + 1 || r.left < b.left - 1 || r.bottom > b.bottom + 4 || r.top < b.top - 4)) out.add(`"${t}" ${clips ? 'is cut by' : 'spills out of'} ${name(x)}`)
        if (box && /fixed|absolute/.test(c.position)) break
      }
      lines.push({ e, t, r })
    }
  }
  lines.forEach((a, i) => lines.slice(i + 1, i + 60).forEach((b) => {
    if (a.e === b.e || a.e.contains(b.e) || b.e.contains(a.e)) return
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
    if (x > 2 && y > Math.min(a.r.height, b.r.height) * 0.35) out.add(`"${a.t}" lies over "${b.t}"`)
  }))
  return [...out]
}

// What the feedback board gets from its server: a post with words that don't break.
const LONG = 'Rijksstudentenschuldverklaringsformulierenaanvraag https://www.example.org/a/very/long/address/that/never/breaks?x=1234567890'
const SERVER = JSON.stringify({ ok: true, posts: [{ id: 'a', kind: 'idee', status: 'planned', title: LONG, body: LONG, name: 'Vrolijke Stroopwafel', at: 1.8e12, votes: 1234, comments: [{ body: LONG, name: '', at: 1.8e12 }] }] })

const WIDTH = { desktop: 1280, phone: 360, iphone: 360, 'big text': 360, small: 320, tablet: 768, laptop: 1024 }

async function look(browser, base, url, kind) {
  const bad = []
  const c = await browser.newContext({ viewport: { width: WIDTH[kind], height: WIDTH[kind] < 700 ? 760 : 800 }, userAgent: kind === 'iphone' ? IPHONE : undefined, reducedMotion: kind === 'phone' ? 'no-preference' : 'reduce' })
  await c.addInitScript(() => { try { localStorage.setItem('dutchy-stats', 'no') } catch (e) {} }) // the cookie bar has its own check, below
  const p = await c.newPage()
  // Another server (the feedback board, the mailing list) is not part of the build.
  await p.route((u) => u.origin !== base, (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: SERVER }))
  p.on('pageerror', (e) => bad.push('script error: ' + e.message))
  p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url().replace(base, '')}`) })
  await p.goto(base + url, { waitUntil: 'load' })
  if (kind === 'big text') await p.addStyleTag({ content: 'html { font-size: 125% !important }' })
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (over > 0) bad.push(`runs ${over}px off the edge`)
  if (kind !== 'iphone') {
    await p.evaluate(() => document.querySelectorAll('main details').forEach((d) => (d.open = true)))
    bad.push(...await p.evaluate(texts, kind === 'big text'))
    if (await p.evaluate(() => { const m = document.querySelector('header details'); return !!m && getComputedStyle(m).display !== 'none' && (m.open = true) })) bad.push(...(await p.evaluate(texts, kind === 'big text')).filter((t) => !/lies over/.test(t)).map((t) => t + ' (menu open)'))
    await p.evaluate(() => document.querySelectorAll('details[open]').forEach((d) => (d.open = false)))
  }
  if (/big text|small|tablet|laptop/.test(kind)) { await c.close(); return bad.map((b) => `${url} (${kind}): ${b}`) }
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
  const press = async (sel, box) => {
    for (let i = 0, n = await p.locator(sel).count(); i < n; i++) {
      const b = p.locator(sel).nth(i)
      if (!(await b.isVisible())) continue
      await b.evaluate((e) => e.click())
      if (!(await p.evaluate((q) => !!document.querySelector(q + '[open]'), box).catch(() => false))) { bad.push(`${sel} number ${i + 1} does not open ${box}`); return }
      await p.evaluate((q) => document.querySelector(q).close('no'), box)
    }
  }
  const soon = await p.locator('#soon').count(), gets = await p.locator('[data-get]').count()
  if (soon) {
    await press('[data-soon]', '#soon')
    if (kind === 'iphone') await press('[data-get]', '#soon')
    // The window's button to the newsletter: the field on this page, or the form on the landing page.
    if (await p.locator('[data-soon]').count()) {
      await p.evaluate(() => document.getElementById('soon').showModal())
      await p.locator('#soon button[value="post"]').click()
      const there = await p.waitForFunction(() => (document.activeElement && document.activeElement.id === 'news-mail') || (location.hash === '#post' && document.getElementById('news-mail')), null, { timeout: 5000 }).catch(() => null)
      if (!there) bad.push('the window does not lead to the newsletter')
    }
  } else if (kind === 'iphone' && gets) {
    const h = await p.locator('[data-get]').first().getAttribute('href')
    if (!/apps\.apple\.com/.test(h)) bad.push('Start does not go to the App Store on an iPhone')
  }
  // On a computer a Start button shows the code to scan.
  if (kind !== 'iphone' && gets) await press('[data-get]', '#scan')
  // Each price has its own next step (the owner, 29 Dec 2026): free is the app, Volledig is paid here, Pro and a gift have a page.
  if (/^\/dutchy\/(nl\/)?$/.test(url)) {
    const to = await p.evaluate(() => [...document.querySelectorAll('#plans a.go')].map((a) => a.getAttribute('href').replace(/\?.*/, '')))
    // On an iPhone, once Dutchy is in the App Store (then there is no window left), Start goes there.
    const store = kind === 'iphone' && !(await p.locator('#soon').count()) ? 'https://apps.apple.com/app/id6843675459' : 'https://play.google.com/store/apps/details'
    const want = [store, 'abonnement/', 'pro/', 'abonnement/#lengths', 'cadeau/']
    if (to.join() !== want.join()) bad.push('the price buttons go to ' + to.join(', '))
  }
  await c.close()
  return bad.map((b) => `${url} (${kind}): ${b}`)
}

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`, browser = await chromium.launch(), found = []
  const jobs = pages.flatMap((u) => Object.keys(WIDTH).map((k) => [u, k]))
  await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { for (let j; (j = jobs.shift());) found.push(...await look(browser, base, j[0], j[1]).catch((e) => [`${j[0]} (${j[1]}): ${e.message.split('\n')[0]}`])) }))
  // Who scans the code (?app) goes on to the store of that phone; on Android a Start button is a plain link to Google Play.
  for (const u of ['/dutchy/', '/dutchy/nl/']) for (const [ua, name] of [[ANDROID, 'android'], [IPHONE, 'iphone']]) {
    if (!pages.includes(u)) continue
    const c = await browser.newContext({ userAgent: ua, viewport: { width: 390, height: 760 }, isMobile: true, hasTouch: true }), p = await c.newPage(), gone = []
    await p.route(/play\.google\.com|apps\.apple\.com/, (r) => { gone.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'text/html', body: 'store' }) })
    await p.goto(base + u + '?app')
    await p.waitForTimeout(400)
    const waits = await p.evaluate(() => !!document.querySelector('#soon[open]')).catch(() => false)
    if (name === 'android' ? !/play\.google\.com.*medium%3Dscan/.test(gone[0]) : !waits && !/apps\.apple\.com/.test(gone[0])) found.push(`${u}?app (${name}): does not lead to the store`)
    if (name === 'android') {
      await p.goto(base + u)
      await p.locator('[data-get]').first().click()
      await p.waitForTimeout(400)
      if (!/play\.google\.com.*medium%3Dhero/.test(gone[1])) found.push(`${u} (android): Start free does not open Google Play`)
    }
    await c.close()
  }
  // Google Analytics: nothing from Google before a yes, a no takes the cookies away.
  const withStats = pages.filter((u) => /id="stats"/.test(fs.readFileSync(path.join(ROOT, u, 'index.html'), 'utf8')))
  if (withStats.length) {
    for (const u of pages.filter((u) => u.startsWith('/dutchy/'))) if (withStats.includes(u) === /cadeau\/klaar/.test(u)) found.push(`${u}: ${withStats.includes(u) ? 'has the statistics beside a gift code' : 'has no cookie bar'}`)
    for (const u of ['/dutchy/', '/dutchy/nl/', '/dutchy/abonnement/']) for (const width of [320, 360, 1280]) {
      const c = await browser.newContext({ viewport: { width, height: 760 } }), p = await c.newPage(), google = [], say = (t) => found.push(`${u} (statistics, ${width}): ${t}`)
      p.on('pageerror', (e) => say('script error: ' + e.message))
      await p.route((x) => x.origin !== base, (r) => { if (/google/.test(r.request().url())) google.push(r.request().url()); return r.fulfill({ status: 200, contentType: 'text/javascript', body: '' }) })
      await p.goto(base + u + '?utm_source=tiktok')
      if (await p.locator('#stats').isVisible()) say('the bar stands over the first screen at once')
      await p.mouse.wheel(0, 300)
      await p.locator('#stats').waitFor({ timeout: 3000 }).catch(() => say('the bar does not come'))
      const box = await p.evaluate(() => { const b = document.getElementById('stats'), r = b.getBoundingClientRect(), [n, y] = [...b.querySelectorAll('button')].map((x) => x.getBoundingClientRect()); return { in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && b.scrollWidth <= b.clientWidth, tall: r.height, same: Math.abs(n.width - y.width) < 1 && n.height === y.height && n.height >= 44 } })
      if (!box.in || box.tall > 260) say('the bar does not fit: ' + JSON.stringify(box))
      if (!box.same) say('No and Yes are not the same size')
      if (google.length || await p.evaluate(() => !!window.dataLayer)) say('Google is asked before a yes')
      await p.locator('#stats button[value="yes"]').click()
      await p.waitForFunction(() => window.dataLayer, null, { timeout: 3000 }).catch(() => {})
      const sent = await p.evaluate(() => JSON.stringify((window.dataLayer || []).map((a) => [...a])))
      if (!google.some((x) => /gtag\/js\?id=G-/.test(x))) say('a yes does not load Google Analytics')
      if (!/"default",\{"ad_storage":"denied","ad_user_data":"denied","ad_personalization":"denied"/.test(sent.slice(0, 120))) say('the advertising features are not off first: ' + sent)
      if (u !== '/dutchy/abonnement/') {
        await p.evaluate(() => { const a = document.querySelector('[data-get]'); a.addEventListener('click', (e) => e.preventDefault()); a.click() })
        if (!/"start_free",\{"placement":"hero"\}/.test(await p.evaluate(() => JSON.stringify(window.dataLayer.map((a) => [...a]))))) say('Start free is not counted')
      }
      await p.evaluate(() => { document.cookie = '_ga=1;path=/'; const s = document.querySelector('dialog[open]'); if (s) s.close('no') })
      await p.locator('[data-stats]').click()
      await p.locator('#stats button[value="no"]').click()
      if (/_ga/.test(await p.evaluate(() => document.cookie))) say('a no leaves the cookies')
      google.length = 0
      await p.goto(base + u)
      await p.mouse.wheel(0, 300)
      await p.waitForTimeout(300)
      if (google.length || await p.locator('#stats').isVisible()) say('a no is not remembered')
      await c.close()
    }
  }
  await browser.close()
  server.close()
  console.log(found.sort().join('\n') || `${pages.length} pages in a browser, nothing wrong`)
  process.exit(found.length ? 1 : 0)
})
