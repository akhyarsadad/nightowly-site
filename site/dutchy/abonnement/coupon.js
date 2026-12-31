/* 'Got a creator's name or coupon?' on the subscribe pages. It asks Dutchy's server (akhyarsadad/dutchy, worker/src/codes.ts)
   whether that creator's offer is open, and then opens the creator's page (../c/), which shows the price. No amount is named
   here (the owner's rule, 29 Dec 2026). Without JavaScript the form opens ../c/ by itself, which says the same. */
(function () {
  'use strict'
  var API = 'https://dutchy-ai.akhyarsadad.workers.dev/v1/creator?code='
  // abonnement/#pro opens with Pro picked.
  var pro = document.getElementById('plan-pro')
  if (pro && location.hash === '#pro') pro.checked = true

  // The field stands on the page only while creators have an offer (CREATORS in site/dutchy_pages.py).
  var box = document.getElementById('coupon')
  if (!box) return
  var form = box.querySelector('form')
  var input = document.getElementById('coupon-in'), say = document.getElementById('coupon-say')
  var go = form.querySelector('button'), word = go.textContent

  function openFromLink() {
    if (location.hash !== '#coupon') return
    box.open = true
    box.scrollIntoView({ block: 'center' })
    input.focus({ preventScroll: true })
  }
  addEventListener('hashchange', openFromLink)
  // After the browser's own jump to #coupon, which takes the focus away.
  if (document.readyState === 'complete') openFromLink()
  else addEventListener('load', function () { setTimeout(openFromLink, 0) })

  function tell(why) {
    say.textContent = form.getAttribute('data-' + why)
    input.setAttribute('aria-invalid', 'true')
    input.focus()
  }
  function quiet() {
    say.textContent = ''
    input.removeAttribute('aria-invalid')
  }
  function rest() {
    go.disabled = false
    go.textContent = word
  }
  input.addEventListener('input', quiet)
  // Back from the creator's page: the browser may show this page as it was left.
  addEventListener('pageshow', rest)

  form.addEventListener('submit', function (e) {
    e.preventDefault()
    if (go.disabled) return
    quiet()
    // '@Mila ' and 'mila' are the same creator.
    var code = input.value.replace(/[\s@]/g, '').toUpperCase()
    if (!code) return tell('empty')
    // The personal coupon from our e-mail (OWLY-XXXXXX) is used in the app, not here.
    if (/^OWLY-?[A-Z0-9]{6}$/.test(code)) return tell('mail')
    if (!/^[A-Z0-9][A-Z0-9-]{1,19}$/.test(code)) return tell('unknown')
    go.disabled = true
    go.textContent = form.getAttribute('data-busy')
    var stop = typeof AbortController === 'function' ? new AbortController() : null
    var timer = setTimeout(function () { if (stop) stop.abort() }, 10000)
    fetch(API + encodeURIComponent(code), stop ? { signal: stop.signal } : {})
      .then(function (r) { return r.json() })
      .then(function (a) {
        if (!a || a.ok !== true) throw new Error('no answer')
        if (a.valid && (a.pay || a.app)) { location.href = form.getAttribute('action') + '?' + code.toLowerCase(); return }
        rest()
        tell('unknown')
      })
      .catch(function () { rest(); tell('failed') })
      .then(function () { clearTimeout(timer) })
  })
})()
