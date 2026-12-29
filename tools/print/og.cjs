// The sharing picture of the landing page: the first screen of the page itself, as 1200x630.
//   python site/build.py _site && (cd _site && python3 -m http.server 8802) &  then  node tools/print/og.cjs [http://localhost:8802]
const { chromium } = require('playwright')
const path = require('path')
;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' })
  await p.goto((process.argv[2] || 'http://localhost:8802') + '/dutchy/')
  await p.addStyleTag({ content: `
    .site-header .nav, .site-header .lang-switch, .site-header .theme-btn, .pause, .hero-act, .hero-copy .say, .cl, .cyc { display: none !important }
    .site-header { padding-block: 26px 0 } .site-header .brand { font-size: 2rem } .site-header .brand img { width: 52px; height: 52px }
    .hero-st { --u: .83px !important; --shift: 95; height: 548px !important } .hero-copy { padding-top: 14px } .hero-copy h1 { font-size: 68px }
    .hero-st .sails { transform: rotate(38deg) }` })
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(400)
  await p.screenshot({ path: path.join(__dirname, '../../site/dutchy/img/og-v3.jpg'), type: 'jpeg', quality: 86 })
  await b.close()
})()
