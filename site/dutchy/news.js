/* Owly's post: the newsletter sign-up, on the landing page and under every article. It only talks to Dutchy's server
   (akhyarsadad/dutchy, worker/src/news.ts), which mails a link to confirm before an address is on the list. Without
   JavaScript the form posts by itself and the server answers with a page. No cookies, nothing stored here. */
(function () {
  'use strict'
  var STORE = 'https://apps.apple.com/app/id6843675459'
  var PLAY = 'https://play.google.com/store/apps/details?id=app.dutchy&referrer=utm_source%3Dsite%26utm_medium%3Dscan'
  var d = document // of its own: the script in the head leaves a global `d` that is the <html> element
  news(d.querySelector('form.news'))
  phones()

  function news(form) {
    if (!form) return
    var says = JSON.parse(form.getAttribute('data-says'))
    var mail = form.elements.email, say = form.querySelector('.news-say'), go = form.querySelector('button'), word = go.textContent

    function tell(code, bad) {
      say.textContent = says[code] || says.failed
      say.className = 'news-say' + (bad ? ' bad' : ' ok')
      if (bad) { mail.setAttribute('aria-invalid', 'true') } else mail.removeAttribute('aria-invalid')
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault()
      if (go.disabled) return
      var to = mail.value.trim()
      if (!to || !mail.validity.valid) { tell('bad_email', true); mail.focus(); return }
      go.disabled = true
      go.textContent = says.busy
      say.textContent = ''
      var stop = typeof AbortController === 'function' ? new AbortController() : null
      var timer = setTimeout(function () { if (stop) stop.abort() }, 20000)
      fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: to, lang: form.elements.lang.value, where: form.elements.where.value, website: form.elements.website.value }),
        signal: stop ? stop.signal : undefined
      }).then(function (r) {
        return r.json().catch(function () { return {} }).then(function (j) { return { ok: r.ok, code: j.error } })
      }).then(function (r) {
        if (r.ok) { tell('done'); form.classList.add('sent'); return }
        tell(r.code === 'bad_email' || r.code === 'limited' || r.code === 'off' ? r.code : 'failed', true)
      }).catch(function () { tell('failed', true) }).then(function () {
        clearTimeout(timer)
        go.disabled = false
        go.textContent = word
      })
    })
  }

  // The Start buttons ([data-get]) lead to Dutchy on this visitor's own device. Android: Google Play, the plain link.
  // iPhone and iPad: the App Store; while Dutchy is not in it (#soon is on the page), a window says so and offers Owly's
  // post. A computer: a code to scan with the phone (#scan), which opens this site with ?app.
  function phones() {
    var ua = navigator.userAgent, wait = d.getElementById('soon'), scan = d.getElementById('scan')
    var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    var android = /Android/.test(ua)
    var gets = [].slice.call(d.querySelectorAll('[data-get]'))
    var show = function (box) { box.returnValue = ''; box.showModal() }
    ;[wait, scan].forEach(function (box) {
      if (box) box.addEventListener('click', function (e) { if (e.target === box) box.close('no') })
    })
    if (wait && wait.showModal) {
      ;[].forEach.call(d.querySelectorAll('[data-soon]'), function (b) { b.addEventListener('click', function () { show(wait) }) })
      if (ios) gets.forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); show(wait) }) })
      wait.addEventListener('close', function () {
        if (wait.returnValue !== 'post') return
        var mail = d.getElementById('news-mail')
        // A page with badges but without the form: the form is on the landing page.
        if (!mail) { location.href = (d.documentElement.lang === 'nl' ? '/dutchy/nl/' : '/dutchy/') + '#post'; return }
        d.getElementById('post').scrollIntoView({ block: 'center' })
        mail.focus({ preventScroll: true })
      })
    } else if (ios && !wait) gets.forEach(function (a) { a.href = STORE })
    if (scan && scan.showModal && !ios && !android && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      gets.forEach(function (a) {
        a.addEventListener('click', function (e) {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return
          e.preventDefault()
          d.getElementById('scan-play').href = a.href // the store's figures keep the button that was pressed
          show(scan)
        })
      })
    }
    // Somebody scanned the code: on to the store of that phone.
    if (/[?&]app\b/.test(location.search)) {
      history.replaceState(null, '', location.pathname)
      if (android) location.replace(PLAY + (d.documentElement.lang === 'nl' ? '%26utm_campaign%3Dnl' : ''))
      else if (ios && !wait) location.replace(STORE)
      else if (ios && wait.showModal) show(wait)
    }
  }
})()
