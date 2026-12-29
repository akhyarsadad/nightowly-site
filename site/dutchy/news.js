/* Owly's post: the newsletter sign-up, on the landing page and under every article. It only talks to Dutchy's server
   (akhyarsadad/dutchy, worker/src/news.ts), which mails a link to confirm before an address is on the list. Without
   JavaScript the form posts by itself and the server answers with a page. No cookies, nothing stored here. */
(function () {
  'use strict'
  var d = document // of its own: the script in the head leaves a global `d` that is the <html> element
  news(d.querySelector('form.news'))
  iphone()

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

  // iPhone and iPad. With the box on the page, Dutchy is not on the App Store yet: the badge and every Start button
  // say so and offer Owly's post. Without it, a Start button goes to the App Store instead of Google Play.
  function iphone() {
    var box = d.getElementById('soon')
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    var gets = [].slice.call(d.querySelectorAll('[data-get]'))
    if (box && box.showModal) {
      var open = function (e) { e.preventDefault(); box.returnValue = ''; box.showModal() }
      ;[].forEach.call(d.querySelectorAll('[data-soon]'), function (b) { b.addEventListener('click', open) })
      if (ios) gets.forEach(function (a) { a.addEventListener('click', open) })
      box.addEventListener('click', function (e) { if (e.target === box) box.close('no') })
      box.addEventListener('close', function () {
        if (box.returnValue !== 'post') return
        var mail = d.getElementById('news-mail')
        // A page with badges but without the form: the form is on the landing page.
        if (!mail) { location.href = (d.documentElement.lang === 'nl' ? '/dutchy/nl/' : '/dutchy/') + '#post'; return }
        d.getElementById('post').scrollIntoView({ block: 'center' })
        mail.focus({ preventScroll: true })
      })
    } else if (ios && !box) gets.forEach(function (a) { a.href = 'https://apps.apple.com/app/id6843675459' })
  }
})()
