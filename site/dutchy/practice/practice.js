/* The free practice pages. Nothing is stored and nothing is sent: the answers stay in this page. */
(function () {
  'use strict'
  var d = document, LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
  var box = d.getElementById('test'), said = d.getElementById('says')
  var SAYS = said ? JSON.parse(said.textContent) : {}
  if (!box) return
  if (box.classList.contains('dh')) checker(box)
  else quiz(box)

  function el(tag, text, cls) {
    var x = d.createElement(tag)
    if (text) x.textContent = text
    if (cls) x.className = cls
    return x
  }

  // A text in the page's language (practice_pages.py, SAYS), with its {names} filled in.
  function say(text, v) {
    return (SAYS[text] || text).replace(/\{(\w+)\}/g, function (_, k) { return v[k] })
  }

  function share(button, text) {
    button.onclick = function () {
      var url = location.origin + location.pathname, word = button.textContent
      if (navigator.share) { navigator.share({ text: text, url: url }).catch(function () {}); return }
      if (!navigator.clipboard) return
      navigator.clipboard.writeText(text + ' ' + url).then(function () {
        button.textContent = say('Copied')
        setTimeout(function () { button.textContent = word }, 2000)
      }, function () {})
    }
  }

  function quiz(box) {
    var kind = box.getAttribute('data-quiz'), all = [].slice.call(box.querySelectorAll('.q')), used = []
    var bar = box.querySelector('.bar'), res = box.querySelector('.res'), next = box.querySelector('.next-row')
    var fail = kind === 'level' ? JSON.parse(box.getAttribute('data-fail')) : null
    var run = [], at = 0, given = []
    box.classList.add('js')
    all.forEach(function (q) {
      ;[].forEach.call(q.querySelectorAll('.opt'), function (b, i) { b.addEventListener('click', function () { answer(q, i) }) })
    })
    if (next) next.querySelector('button').addEventListener('click', step)
    box.querySelector('.again').addEventListener('click', function () { begin(true) })
    begin(false)

    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x }
      return a
    }

    // KNM: two of the five questions of each theme, the ones not seen yet first. The others: all, in order.
    function pick() {
      if (kind !== 'knm') return all
      var out = []
      for (var t = 0; t < 8; t++) {
        var of = shuffle(all.filter(function (q) { return q.getAttribute('data-t') === String(t) }))
        of.sort(function (a, b) { return used.filter(function (u) { return u === a }).length - used.filter(function (u) { return u === b }).length })
        out = out.concat(of.slice(0, 2))
      }
      used = used.concat(out)
      return out
    }

    function begin(focus) {
      all.forEach(function (q) {
        q.classList.remove('on')
        q.querySelector('.why').hidden = true
        ;[].forEach.call(q.querySelectorAll('.opt'), function (b) {
          b.disabled = false
          b.classList.remove('right', 'wrong')
          var m = b.querySelector('.mark')
          if (m) m.remove()
        })
      })
      ;[].forEach.call(box.querySelectorAll('.said'), function (x) { x.hidden = true; x.open = false })
      run = pick(); at = 0; given = []
      res.hidden = true; bar.hidden = false
      show(focus)
    }

    function show(focus) {
      var set = run[at].closest('.set'), before = box.querySelector('.set.on')
      run.forEach(function (q, i) { q.classList.toggle('on', i === at) })
      if (before !== set) {
        if (before) before.classList.remove('on')
        if (set) set.classList.add('on')
      }
      if (next) next.hidden = true
      // The level test can end early, so it names the level it is testing, not a total that may never come.
      box.querySelector('.count').textContent = kind === 'level' ? say('Question {n}, level {l}', { n: at + 1, l: run[at].getAttribute('data-level') }) : say('{n} of {m}', { n: at + 1, m: run.length })
      box.querySelector('.track i').style.width = (at / run.length) * 100 + '%'
      if (focus) {
        run[at].querySelector('h2').focus({ preventScroll: true })
        // The next question about the same text: that text stays where it is.
        var top = (set && set === before ? run[at] : box).getBoundingClientRect().top
        if (top < 0) window.scrollTo(0, window.pageYOffset + top)
      }
    }

    function answer(q, i) {
      if (given.length > at) return
      var right = +q.getAttribute('data-a')
      given.push(i === right)
      var sound = q.querySelector('audio')
      if (sound) sound.pause()
      if (kind === 'level') { if (over()) end(); else { at++; show(true) } return }
      ;[].forEach.call(q.querySelectorAll('.opt'), function (b, n) {
        b.disabled = true
        if (n === right) { b.classList.add('right'); b.appendChild(el('span', say(n === i ? 'Right' : 'The right answer'), 'mark')) }
        else if (n === i) { b.classList.add('wrong'); b.appendChild(el('span', say('Your answer'), 'mark')) }
      })
      q.querySelector('.why').hidden = false
      // What was said, once every question about it is answered.
      var set = q.closest('.set'), text = set && set.querySelector('.said')
      if (text && !(run[at + 1] && set.contains(run[at + 1]))) text.hidden = false
      next.hidden = false
      var go = next.querySelector('button')
      go.textContent = say(at === run.length - 1 ? 'See my score' : 'Next question')
      go.focus({ preventScroll: true })
    }

    function step() { if (at === run.length - 1) end(); else { at++; show(true) } }

    function misses(level) { return given.filter(function (ok, i) { return !ok && run[i].getAttribute('data-level') === level }).length }

    // A level that failed ends the test: nothing above it changes the result (the app's engine/placement.ts).
    function over() { return given.length === run.length || LEVELS.some(function (l) { return misses(l) >= fail[l] }) }

    function end() {
      run.forEach(function (q) { q.classList.remove('on') })
      ;[].forEach.call(box.querySelectorAll('.set.on'), function (s) { s.classList.remove('on') })
      if (next) next.hidden = true
      bar.hidden = true
      var big = box.querySelector('.res-big'), line = box.querySelector('.res-say'), list = box.querySelector('.res-list')
      list.textContent = ''
      var wrong = run.filter(function (q, i) { return i < given.length && !given[i] })
      if (kind === 'level') {
        var n = 0
        while (n < LEVELS.length && misses(LEVELS[n]) < fail[LEVELS[n]]) n++
        var level = n ? LEVELS[n - 1] : 'A0'
        big.textContent = n ? level : say('Start')
        line.textContent = !n ? say('You are at the beginning, before A1. Choose “Beginner” when you open Dutchy.')
          : n === 6 ? say('You passed every level in this test. Choose “C1” when you open Dutchy.')
          : say('Next step: {next}. Choose “{l}” when you open Dutchy, and you start at {next}.', { l: level, next: LEVELS[n] })
        share(box.querySelector('.share'), n ? say('I got {l} on this free Dutch level test. What is your level?', { l: level }) : say('A free Dutch level test. What is your level?'))
      } else {
        var ok = given.filter(Boolean).length, themes = []
        wrong.forEach(function (q) { var t = q.getAttribute('data-en'); if (t && themes.indexOf(t) < 0) themes.push(t) })
        big.textContent = ok + '/' + run.length
        line.textContent = !wrong.length ? say('Everything right. Well done!') : themes.length ? say('Study first: {themes}.', { themes: themes.slice(0, 3).join('; ') })
          : say(ok / run.length >= 0.8 ? 'This is strong A2 work. Keep the other parts of the exam going too.'
            : ok / run.length >= 0.55 ? 'Nearly there. Look at what went wrong, and practise a little every day.'
            : 'A2 is still hard for you. That is fine: start with the easier lessons and come back.')
        share(box.querySelector('.share'), say('I got {n} of {m} on this free Dutch practice test. Can you beat me?', { n: ok, m: run.length }))
      }
      if (wrong.length) {
        list.appendChild(el('h3', say('What went wrong')))
        var ul = el('ul')
        wrong.forEach(function (q) {
          var li = el('li'), a = el('b', q.querySelectorAll('.opt')[+q.getAttribute('data-a')].firstChild.textContent), s = el('small', q.querySelector('h2').textContent.replace('…', ' … '))
          a.lang = s.lang = 'nl'
          li.appendChild(s); li.appendChild(a); ul.appendChild(li)
        })
        list.appendChild(ul)
      }
      res.hidden = false
      res.focus({ preventScroll: true })
      window.scrollTo(0, window.pageYOffset + box.getBoundingClientRect().top)
    }
  }

  function checker(box) {
    var form = box.querySelector('form'), input = form.elements.w, out = box.querySelector('.dh-out'), words = null, waiting = null
    // Both are right, or the article changes the meaning. Our word list holds only one of them.
    var BOTH = { aanrecht: 1, deksel: 1, matras: 1, rooster: 1, soort: 1, schilderij: 1,
      bos: ['forest', 'bunch'], jacht: ['yacht', 'hunt'], stof: ['dust', 'fabric, substance'], punt: ['point, score', 'full stop, tip'], portier: ['car door', 'doorman'],
      blik: ['tin, can', 'look, glance'], doek: ['canvas, screen', 'cloth'], pad: ['path', 'toad'], patroon: ['pattern', 'cartridge'], bal: ['ball, a dance', 'ball, to play with'] }
    // Endings that decide, for a word that is not in the list.
    var ENDS = [[/[^n]je$/, 'het', 'Small words with -je take het.'], [/(heid|teit|tie|sie)$/, 'de', 'Words with this ending take de.'], [/.{3}ing$/, 'de', 'Nearly all words with -ing take de.'], [/isme$/, 'het', 'Words with -isme take het.'], [/ment$/, 'het', 'Most words with -ment take het.']]

    function load() {
      if (!waiting) waiting = fetch('nouns.txt').then(function (r) { if (!r.ok) throw r; return r.text() }).then(function (t) {
        words = { nl: new Map(), pl: new Map(), en: new Map() }
        t.trim().split('\n').forEach(function (line) {
          var p = line.split('|'), w = { nl: p[0], art: p[1] === 'h' ? 'het' : 'de', en: p[2], pl: p[3] }
          words.nl.set(w.nl.toLowerCase(), w)
          if (w.pl && !words.pl.has(w.pl.toLowerCase())) words.pl.set(w.pl.toLowerCase(), w)
          w.en.replace(/\(.*?\)/g, '').split(/[;,]/).forEach(function (m) { m = m.trim().toLowerCase(); if (m) words.en.set(m, (words.en.get(m) || []).concat(w)) })
        })
      }).catch(function () { waiting = null; throw 0 })
      return waiting
    }

    function say(art, big, lines) {
      out.className = 'dh-out' + (art ? ' ' + art : '')
      out.textContent = ''
      var b = el('p', big, 'dh-big')
      if (art) b.lang = 'nl'
      out.appendChild(b)
      lines.forEach(function (t) { if (t) out.appendChild(el('p', t)) })
      box.querySelector('.dh-app').hidden = !art
    }

    function check(raw) {
      var w = raw.trim().toLowerCase().replace(/\s+/g, ' ').replace(/^(de|het|een|the|a|an) (?=.)/, '')
      if (!w) { input.focus(); return }
      var hit = words.nl.get(w), both = Object.prototype.hasOwnProperty.call(BOTH, w) ? BOTH[w] : null, pl, en, i, m
      if (both) {
        say('het', both === 1 ? 'de or het ' + w : 'de ' + w + ', het ' + w, both === 1 ? [hit ? hit.en : '', 'Both are right.'] : ['het ' + w + ': ' + both[0], 'de ' + w + ': ' + both[1]])
        return
      }
      if (hit) { say(hit.art, hit.art + ' ' + hit.nl, [hit.en, hit.pl ? 'More than one: de ' + hit.pl : '']); return }
      if ((pl = words.pl.get(w))) { say('de', 'de ' + pl.pl, ['More than one is always de. One: ' + pl.art + ' ' + pl.nl + ' (' + pl.en + ')']); return }
      if ((en = words.en.get(w))) {
        var best = en.slice(0, 4)
        say(best[0].art, best[0].art + ' ' + best[0].nl, [best[0].en, best.length > 1 ? 'Also: ' + best.slice(1).map(function (x) { return x.art + ' ' + x.nl }).join(', ') : ''])
        return
      }
      if (/^[a-zà-ÿ'-]+$/.test(w)) {
        // A small word first: het ziekenhuisje. Then the last part of a long word, then its ending.
        // A last part of 3 or 4 letters counts only when the part before it is a word too: fiets + tas.
        if (!ENDS[0][0].test(w)) for (i = 2; i <= w.length - 3; i++) {
          m = words.nl.get(w.slice(i))
          if (m && w.length - i < 5 && !words.nl.has(w.slice(0, i)) && !words.pl.has(w.slice(0, i)) && !(w[i - 1] === 's' && words.nl.has(w.slice(0, i - 1)))) m = null
          if (m && !/schap$/.test(w)) { say(m.art, 'Probably ' + m.art + ' ' + w, ['This word is not in our list. In a long word the last part decides: ' + m.art + ' ' + m.nl + '.']); return }
        }
        for (i = 0; i < ENDS.length; i++) if (w.length > 4 && ENDS[i][0].test(w)) { say(ENDS[i][1], 'Probably ' + ENDS[i][1] + ' ' + w, ['This word is not in our list. ' + ENDS[i][2]]); return }
      }
      say('', 'We don’t know this one', ['Check the spelling, and type one noun. If you have to guess, say de: about three in four nouns take it.'])
    }

    function go(w) {
      load().then(function () { check(w) }, function () { say('', 'That didn’t work', ['Check your connection and try again.']) })
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); go(input.value) })
    input.addEventListener('focus', function () { load().catch(function () {}) }, { once: true })
    ;[].forEach.call(box.querySelectorAll('.dh-try button'), function (b) { b.addEventListener('click', function () { input.value = b.textContent; go(b.textContent) }) })
  }
})()
