/* Visitor statistics with Google Analytics, on every Dutchy page except the one with a gift code. Nothing is loaded from
   Google, and no cookie is set, before the visitor says yes in the bar (#stats, made by stats() in site/dutchy_pages.py).
   The answer is kept in this browser; "Cookies" in the footer opens the bar again. No advertising features, and an
   address goes out without what stands behind the ?, except the utm_ words of our own links. */
(function () {
  'use strict'
  var KEY = 'dutchy-stats', d = document, bar = d.getElementById('stats'), id = bar.getAttribute('data-id')
  var on = false, answer = null, back = null
  try { answer = localStorage.getItem(KEY) } catch (e) {}

  function gtag() { window.dataLayer.push(arguments) }

  // ?s= (a payment), ?mila (a creator) and # stay here.
  function clean(address) {
    try {
      var u = new URL(address), keep = new URLSearchParams()
      if (u.origin !== location.origin) return u.origin + u.pathname
      u.searchParams.forEach(function (v, k) { if (/^utm_[a-z_]+$/.test(k)) keep.append(k, v) })
      return u.origin + u.pathname + (String(keep) ? '?' + keep : '')
    } catch (e) { return '' }
  }

  function start() {
    window['ga-disable-' + id] = false
    if (on) return
    on = true
    window.dataLayer = window.dataLayer || []
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' })
    gtag('js', new Date())
    var how = {
      page_location: clean(location.href), page_referrer: d.referrer ? clean(d.referrer) : '',
      allow_google_signals: false, allow_ad_personalization_signals: false,
      cookie_expires: 395 * 24 * 3600, cookie_flags: 'SameSite=Lax;Secure'
    }
    gtag('set', how) // a newer Google container starts by itself and may not wait for 'config'
    gtag('config', id, how)
    var s = d.createElement('script')
    s.async = true
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
    d.head.appendChild(s)
  }

  function stop() {
    window['ga-disable-' + id] = true
    d.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim()
      if (!/^_ga/.test(name)) return
      // Google sets it on the widest domain it may.
      ;['', ';domain=' + location.hostname, ';domain=.' + location.hostname.split('.').slice(-2).join('.')].forEach(function (where) {
        d.cookie = name + '=;path=/;max-age=0' + where
      })
    })
  }

  function send(name, more) { if (on && answer === 'yes') gtag('event', name, more || {}) }

  function show() {
    bar.hidden = false
    d.documentElement.style.setProperty('scroll-padding-bottom', bar.offsetHeight + 24 + 'px') // the keyboard never lands behind it
  }

  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button')
    if (!b) return
    answer = b.value
    try { localStorage.setItem(KEY, answer) } catch (x) {}
    bar.hidden = true
    d.documentElement.style.removeProperty('scroll-padding-bottom')
    if (answer === 'yes') start()
    else stop()
    if (back) { back.focus(); back = null }
  })
  ;[].forEach.call(d.querySelectorAll('[data-stats]'), function (b) {
    b.hidden = false
    b.addEventListener('click', function () { back = b; show(); bar.querySelector('button').focus() })
  })

  // What people do here that leads to the app. Never what they type.
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]')
    if (!a) return
    var store = /play\.google\.com/.test(a.href) ? 'google_play' : /apps\.apple\.com/.test(a.href) ? 'app_store' : ''
    var place = (/utm_medium%3D([\w-]+)/.exec(a.href) || [])[1] || ''
    if (a.hasAttribute('data-get')) send('start_free', { placement: place })
    else if (store) send('store_click', { store: store, placement: place })
  }, true)
  d.addEventListener('submit', function (e) {
    var f = e.target
    if (!f.checkValidity()) return
    if (f.id === 'gift-form') send('begin_checkout', { product: 'gift' })
    else if (f.classList.contains('sub-buy')) send('begin_checkout', { product: 'subscription' })
    else if (f.classList.contains('news')) send('newsletter_form')
  }, true)

  if (answer === 'yes') start()
  else if (answer !== 'no') {
    // The first screen stays free: the bar comes with the first scroll, or after a few seconds.
    var once = function () { removeEventListener('scroll', once); clearTimeout(timer); if (!answer) show() }
    var timer = setTimeout(once, 4000)
    addEventListener('scroll', once, { passive: true })
  }
})()
