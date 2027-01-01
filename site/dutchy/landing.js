/* Dutchy's landing page: stop and start the moving pictures, rest them when they are off the screen, paint the
   tiles of the day, and tell an iPhone visitor that the app is not in their store yet. */
(function () {
  'use strict'
  var d = document, root = d.documentElement
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // A scene off the screen stands still (battery).
  var scenes = [].slice.call(d.querySelectorAll('[data-scene]'))
  if ('IntersectionObserver' in window) {
    var eye = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('away', !e.isIntersecting) })
    }, { rootMargin: '80px' })
    scenes.forEach(function (s) { eye.observe(s) })
  }

  // Pause and Play, for every picture on the page (WCAG 2.2.2). Remembered for this visit.
  var pause = d.querySelector('.pause'), still = false
  function setStill(on) {
    still = on
    root.classList.toggle('still', on)
    pause.textContent = pause.getAttribute(on ? 'data-play' : 'data-pause')
    pause.setAttribute('aria-label', pause.getAttribute(on ? 'data-play-label' : 'data-pause-label'))
    try { sessionStorage.setItem('dutchy-still', on ? '1' : '') } catch (e) {}
  }
  if (pause && !calm) {
    pause.hidden = false
    var was = ''
    try { was = sessionStorage.getItem('dutchy-still') } catch (e) {}
    setStill(was === '1')
    pause.addEventListener('click', function () { setStill(!still) })
  }

  // The day: a tile and a house per task. It plays by itself until somebody taps a task.
  var st = d.querySelector('.day-st'), tasks = [].slice.call(d.querySelectorAll('.tasks button')), line = d.querySelector('.day-end')
  if (st && tasks.length) {
    var houses = [].slice.call(st.querySelectorAll('.hs')), lit = [0, 0, 0, 0], mine = false
    var show = function () {
      var n = 0
      lit.forEach(function (on, i) {
        n += on
        houses[i].classList.toggle('lit', !!on)
        tasks[i].setAttribute('aria-pressed', on ? 'true' : 'false')
      })
      st.setAttribute('data-n', n)
      line.textContent = line.getAttribute('data-t' + n)
      return n
    }
    tasks.forEach(function (b, i) {
      b.addEventListener('click', function () {
        // The first tap ends the show; if this tile was already painted, the day starts again with it.
        if (!mine) { mine = true; line.setAttribute('aria-live', 'polite'); if (lit[i]) lit = [0, 0, 0, 0] }
        lit[i] = lit[i] ? 0 : 1
        show()
      })
    })
    if (calm) { lit = [1, 1, 1, 0]; show() } else {
      line.setAttribute('aria-live', 'off')
      show()
      var wait = 0
      setInterval(function () {
        if (mine || still || d.hidden || st.classList.contains('away')) return
        var next = lit.indexOf(0)
        if (next < 0) { if (++wait < 3) return; wait = 0; lit = [0, 0, 0, 0] } else lit[next] = 1
        show()
      }, 1500)
    }
  }

  // Owly's four characters take turns, until somebody picks one.
  var cast = d.querySelector('.cast')
  if (cast) {
    var all = function (q) { return [].slice.call(cast.querySelectorAll(q)) }
    var tints = all('.tint'), figs = all('.fig'), acts = all('.act'), picks = all('.cast-pick button'), big = cast.querySelector('.big'), who = 0, chosen = false
    var act = function (k) {
      if (k === who) return
      var a = cast.getBoundingClientRect(), b = big.getBoundingClientRect()
      cast.style.setProperty('--ox', b.left - a.left + b.width / 2 + 'px')
      cast.style.setProperty('--oy', b.top - a.top + b.height / 2 + 'px')
      tints.forEach(function (t, i) { t.classList.toggle('was', i === who); t.classList.toggle('on', i === k) })
      ;[figs, acts].forEach(function (l) { l.forEach(function (e, i) { e.classList.toggle('on', i === k) }) })
      picks.forEach(function (p, i) { p.setAttribute('aria-pressed', i === k ? 'true' : 'false') })
      cast.setAttribute('data-k', k)
      who = k
    }
    var stay = function () { chosen = true; cast.querySelector('.acts').setAttribute('aria-live', 'polite') }
    picks.forEach(function (p, i) {
      p.addEventListener('focus', stay)
      p.addEventListener('click', function () { stay(); act(i) })
    })
    if (!calm) setInterval(function () {
      if (!chosen && !still && !d.hidden && !cast.classList.contains('away')) act((who + 1) % 4)
    }, 5000)
  }
})()
