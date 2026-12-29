/*
 * A creator's page: /dutchy/c/?mila. It asks Dutchy's server (akhyarsadad/dutchy, worker/src/codes.ts) whether that creator
 * counts, and shows the offer, the coupon for the app, or neither. No cookies, no storage; all text by textContent.
 */
(function () {
  'use strict'
  var API = 'https://dutchy-ai.akhyarsadad.workers.dev/v1/creator?code='
  function $(id) { return document.getElementById(id) }

  // The first word of the address that is a name by itself (?mila); TikTok and others add their own ?x=y behind it.
  var code = ''
  location.search.slice(1).split('&').some(function (part) {
    var m = /^(?:c=)?([a-z0-9][a-z0-9-]{1,19})=?$/i.exec(part)
    if (m) code = m[1].toUpperCase()
    return !!m
  })

  function show(id) {
    ;['cr-wait', 'cr-offer', 'cr-app-only', 'cr-none'].forEach(function (x) { $(x).hidden = x !== id })
  }
  function none(why) {
    $('cr-why').textContent = $('cr-why').getAttribute('data-' + why)
    $('cr-retry').hidden = why !== 'failed'
    show('cr-none')
  }

  function offer(a) {
    document.querySelectorAll('[data-code]').forEach(function (el) { el.textContent = code })
    if (!a.pay) return a.app ? show('cr-app-only') : none('ended')
    var pay = new URL(a.pay)
    if (pay.origin !== 'https://pay.rev.cat') return none('failed')
    // The form opens the link as it is: its query goes along as hidden fields.
    var form = $('cr-form')
    form.action = pay.origin + pay.pathname
    form.querySelectorAll('input[type="hidden"]').forEach(function (el) { el.remove() })
    pay.searchParams.forEach(function (value, name) {
      var el = document.createElement('input')
      el.type = 'hidden'
      el.name = name
      el.value = value
      form.appendChild(el)
    })
    $('cr-until').textContent = new Date(a.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    $('cr-app').hidden = !a.app
    show('cr-offer')
  }

  function ask() {
    if (!code) return none('ended')
    show('cr-wait')
    var stop = typeof AbortController === 'function' ? new AbortController() : null
    var timer = setTimeout(function () { if (stop) stop.abort() }, 10000)
    fetch(API + encodeURIComponent(code), stop ? { signal: stop.signal } : {})
      .then(function (r) { return r.json() })
      .then(function (a) {
        if (!a || a.ok !== true) return none('failed')
        return a.valid ? offer(a) : none('ended')
      })
      .catch(function () { none('failed') })
      .then(function () { clearTimeout(timer) })
  }
  $('cr-retry').querySelector('button').addEventListener('click', ask)

  var soon = $('soon')
  document.querySelectorAll('[data-soon]').forEach(function (b) { b.addEventListener('click', function () { if (soon.showModal) soon.showModal() }) })
  soon.addEventListener('click', function (e) { if (e.target === soon) soon.close() })
  ask()
})()
