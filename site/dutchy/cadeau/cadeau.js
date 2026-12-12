/*
 * Dutchy cadeau (the owner's gift page, Dec 2026). A static page: it only talks to Dutchy's server
 * (akhyarsadad/dutchy, worker/src/gift.ts). Two pages use this file, in English and Dutch:
 *
 *   - /dutchy/(nl/)cadeau/        the buy form: POST /v1/gift/checkout, then go to the Stripe page it returns
 *   - /dutchy/(nl/)cadeau/klaar/  after paying: GET /v1/gift/session?s=..., every 2 s for up to 30 s, then the code
 *
 * No cookies, no localStorage. All text is set with textContent. The page's words come from
 * <script type="application/json" id="gift-text">.
 */
(function () {
  'use strict'

  // The server (one place to change).
  var API = 'https://dutchy-ai.akhyarsadad.workers.dev'
  var POLL_EVERY = 2000
  var POLL_FOR = 30000

  var T = JSON.parse(document.getElementById('gift-text').textContent)
  var LANG = document.documentElement.lang === 'nl' ? 'nl' : 'en'

  function $(id) { return document.getElementById(id) }

  // ---------------------------------------------------------------- buy page
  var form = $('gift-form')
  if (form) buyPage()

  function buyPage() {
    var emailEl = $('gift-email')
    var consentEl = $('gift-consent')
    var errorEl = $('gift-error')
    var totalEl = $('gift-total-amount')
    var button = $('gift-pay')
    var trap = form.elements.website

    function months() {
      var c = form.querySelector('input[name="months"]:checked')
      return c ? Number(c.value) : 0
    }

    function showTotal() {
      var c = form.querySelector('input[name="months"]:checked')
      totalEl.textContent = c ? c.getAttribute('data-price') : ''
    }
    form.addEventListener('change', showTotal)
    showTotal()

    function fail(code, field) {
      errorEl.textContent = T.errors[code] || T.errors.failed
      errorEl.hidden = false
      emailEl.removeAttribute('aria-invalid')
      consentEl.removeAttribute('aria-invalid')
      if (field) {
        field.setAttribute('aria-invalid', 'true')
        field.focus()
      }
    }

    function busy(on) {
      button.disabled = on
      button.textContent = on ? T.paying : T.pay
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault()
      errorEl.hidden = true
      var email = emailEl.value.trim()
      if (!months()) return fail('bad_months')
      if (!email || !emailEl.validity.valid) return fail('bad_email', emailEl)
      if (!consentEl.checked) return fail('no_consent', consentEl)
      emailEl.removeAttribute('aria-invalid')
      consentEl.removeAttribute('aria-invalid')

      busy(true)
      var controller = typeof AbortController === 'function' ? new AbortController() : null
      var timer = setTimeout(function () { if (controller) controller.abort() }, 20000)
      fetch(API + '/v1/gift/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ months: months(), email: email, lang: LANG, consent: true, website: trap ? trap.value : '' }),
        signal: controller ? controller.signal : undefined
      })
        .then(function (r) {
          return r.json().then(
            function (j) { return { status: r.status, json: j || {} } },
            function () { return { status: r.status, json: {} } }
          )
        })
        .then(function (r) {
          clearTimeout(timer)
          if (r.status === 200 && typeof r.json.url === 'string' && r.json.url.indexOf('https://') === 0) {
            location.href = r.json.url
            return
          }
          busy(false)
          var code = r.json.error
          if (r.status === 404) code = 'not_configured'
          else if (r.status === 429) code = 'busy'
          fail(T.errors[code] ? code : 'failed', code === 'bad_email' ? emailEl : code === 'no_consent' ? consentEl : null)
        })
        .catch(function () {
          clearTimeout(timer)
          busy(false)
          fail('offline')
        })
    })

    // Back from the payment page with the browser's back button: the button must work again.
    window.addEventListener('pageshow', function (e) { if (e.persisted) busy(false) })
  }

  // ------------------------------------------------------------ success page
  var done = $('gift-done')
  if (done) successPage()

  function successPage() {
    var states = ['loading', 'paid', 'pending', 'offline', 'missing', 'unknown']
    var sid = new URLSearchParams(location.search).get('s') || ''
    var started = 0
    var lastWasOffline = false
    var timer = 0

    function show(name) {
      states.forEach(function (s) { $('gift-' + s).hidden = s !== name })
      if (name !== 'loading') {
        var h = $('gift-' + name).querySelector('h2')
        if (h) { h.tabIndex = -1; h.focus({ preventScroll: false }) }
      }
    }

    function monthsLabel(n) { return n + ' ' + (n === 1 ? T.monthOne : T.monthMany) }

    function date(ms) {
      return new Date(ms).toLocaleDateString(T.locale, { day: 'numeric', month: 'long', year: 'numeric' })
    }

    function paid(j) {
      var months = monthsLabel(j.months)
      var until = date(j.expires)
      document.querySelectorAll('.gift-fill-code').forEach(function (n) { n.textContent = j.code })
      document.querySelectorAll('.gift-fill-months').forEach(function (n) { n.textContent = months })
      document.querySelectorAll('.gift-fill-until').forEach(function (n) { n.textContent = until })
      show('paid')
    }

    function poll() {
      clearTimeout(timer)
      fetch(API + '/v1/gift/session?s=' + encodeURIComponent(sid))
        .then(function (r) {
          return r.json().then(function (j) { return { status: r.status, json: j || {} } }, function () { return { status: r.status, json: {} } })
        })
        .then(function (r) {
          lastWasOffline = false
          if (r.status === 200 && r.json.status === 'paid' && r.json.code) return paid(r.json)
          if (r.status === 404 && r.json.error === 'unknown') return show('unknown')
          next()
        })
        .catch(function () {
          lastWasOffline = true
          next()
        })
    }

    function next() {
      if (Date.now() - started >= POLL_FOR) return show(lastWasOffline ? 'offline' : 'pending')
      timer = setTimeout(poll, POLL_EVERY)
    }

    function start() {
      started = Date.now()
      show('loading')
      poll()
    }

    // The language switch keeps the payment number, so the other language shows the same code.
    var sw = document.querySelector('.lang-switch')
    if (sw && sid) sw.href += location.search

    // A real Stripe session id looks like cs_test_a1B2... or cs_live_...
    if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sid)) return show('missing')

    document.querySelectorAll('.gift-retry').forEach(function (b) { b.addEventListener('click', start) })

    var copyBtn = $('gift-copy')
    var copied = $('gift-copied')
    copyBtn.addEventListener('click', function () {
      var text = $('gift-code').textContent
      function ok() {
        copied.textContent = T.copied
        setTimeout(function () { copied.textContent = '' }, 2500)
      }
      function fallback() {
        var r = document.createRange()
        r.selectNodeContents($('gift-code'))
        var s = window.getSelection()
        s.removeAllRanges()
        s.addRange(r)
        try { if (document.execCommand('copy')) return ok() } catch (e) { /* fall through */ }
        copied.textContent = T.copyFailed
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback)
      else fallback()
    })

    $('gift-print').addEventListener('click', function () { window.print() })

    start()
  }
})()
