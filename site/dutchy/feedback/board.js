/*
 * Dutchy's public feedback board (the owner, 29 Nov 2026). Learners post an idea, a mistake or a
 * question; others vote and comment. The store is Dutchy's server (akhyarsadad/dutchy,
 * worker/src/board.ts): nothing shows before the owner has read it.
 *
 * No account, no name: everyone is anonymous, shown with a random cute name the server makes from the
 * voter token ('Vrolijke Stroopwafel'), the same on all of this browser's posts and comments. This
 * browser keeps that token (localStorage); the server keeps it only as a salted hash. All text is set with textContent.
 * The page's words come from <script type="application/json" id="board-text"> (English and Dutch).
 */
(function () {
  'use strict'
  var API = 'https://dutchy-ai.akhyarsadad.workers.dev/v1/board'
  var T = JSON.parse(document.getElementById('board-text').textContent)
  var root = document.getElementById('board')
  var listEl = root.querySelector('.board-list')
  var statusEl = root.querySelector('.board-status')
  var form = root.querySelector('.board-form')
  var openBtn = root.querySelector('.board-open')
  var posts = []
  var sort = 'top'

  function voter() {
    try {
      var v = localStorage.getItem('dutchy-voter')
      if (!v) {
        var a = new Uint8Array(16)
        crypto.getRandomValues(a)
        v = 'v-' + Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2) }).join('')
        localStorage.setItem('dutchy-voter', v)
      }
      return v
    } catch (e) {
      return ''
    }
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag)
    if (cls) e.className = cls
    if (text != null) e.textContent = text
    return e
  }

  function say(text) {
    statusEl.textContent = text
  }

  function errorText(code) {
    return T.errors[code] || T.errors.failed
  }

  function send(path, body) {
    body.voter = voter()
    return fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'failed' } }) })
      .catch(function () { return { ok: false, error: 'offline' } })
  }

  function date(at) {
    return new Date(at).toLocaleDateString(T.locale, { day: 'numeric', month: 'short', year: 'numeric' })
  }

  function render() {
    var shown = posts.slice().sort(function (a, b) {
      return sort === 'top' ? b.votes - a.votes || b.at - a.at : b.at - a.at
    })
    listEl.textContent = ''
    if (!shown.length) {
      listEl.append(el('li', 'board-empty', T.empty))
      return
    }
    shown.forEach(function (p) { listEl.append(item(p)) })
  }

  function item(p) {
    var li = el('li', 'board-post')
    var vote = el('button', 'board-vote')
    vote.type = 'button'
    vote.setAttribute('aria-pressed', p.voted ? 'true' : 'false')
    vote.setAttribute('aria-label', T.vote + ': ' + p.title + ', ' + p.votes + ' ' + (p.votes === 1 ? T.voteOne : T.voteMany))
    vote.append(el('span', 'board-vote-arrow', '▲'), el('span', 'board-vote-n', String(p.votes)))
    vote.onclick = function () {
      vote.disabled = true
      send('/vote', { id: p.id }).then(function (r) {
        vote.disabled = false
        if (!r.ok) return say(errorText(r.error))
        p.votes = r.votes
        p.voted = r.voted
        var again = item(p)
        li.replaceWith(again)
        again.querySelector('.board-vote').focus()
      })
    }

    var main = el('div', 'board-main')
    var tags = el('p', 'board-tags')
    tags.append(el('span', 'board-tag kind-' + p.kind, T.kinds[p.kind]))
    if (p.status !== 'open') tags.append(el('span', 'board-tag status-' + p.status, T.statuses[p.status]))
    main.append(tags, el('h2', 'board-title', p.title))
    if (p.body) main.append(el('p', 'board-body', p.body))
    main.append(el('p', 'board-meta', (p.name || T.anonymous) + ' · ' + date(p.at)))

    var more = el('details', 'board-comments')
    more.append(el('summary', '', p.comments.length ? p.comments.length + ' ' + (p.comments.length === 1 ? T.commentOne : T.commentMany) : T.reply))
    var cl = el('ul', 'board-comment-list')
    p.comments.forEach(function (c) {
      var ci = el('li', 'board-comment')
      ci.append(el('p', 'board-body', c.body), el('p', 'board-meta', (c.name || T.anonymous) + ' · ' + date(c.at)))
      cl.append(ci)
    })
    more.append(cl, commentForm(p))
    main.append(more)
    li.append(vote, main)
    return li
  }

  function field(label, input) {
    var l = el('label', 'board-field')
    l.append(el('span', '', label), input)
    return l
  }

  function trap() {
    // People never see this field; a bot fills it in.
    var t = el('input', 'board-trap')
    t.name = 'website'
    t.tabIndex = -1
    t.autocomplete = 'off'
    t.setAttribute('aria-hidden', 'true')
    return t
  }

  // "You post as Vrolijke Stroopwafel": the name the server gave this browser.
  var myName = ''
  function me() {
    var m = el('p', 'board-me')
    m.append(T.meLabel + ' ', el('b', '', myName || '…'))
    return m
  }

  function commentForm(p) {
    var f = el('form', 'board-comment-form')
    var body = el('textarea')
    body.name = 'body'
    body.required = true
    body.maxLength = 1000
    body.rows = 3
    var go = el('button', 'button secondary', T.sendComment)
    var note = el('p', 'board-note')
    note.setAttribute('role', 'status')
    f.append(field(T.commentLabel, body), me(), trap(), go, note)
    f.onsubmit = function (e) {
      e.preventDefault()
      go.disabled = true
      send('/comment', { id: p.id, body: body.value, website: f.elements.namedItem('website').value }).then(function (r) {
        go.disabled = false
        if (!r.ok) return (note.textContent = errorText(r.error))
        body.value = ''
        note.textContent = T.thanksComment
      })
    }
    return f
  }

  function load() {
    say(T.loading)
    fetch(API + '?voter=' + encodeURIComponent(voter()))
      .then(function (r) { return r.json() })
      .then(function (d) {
        if (!d.ok) throw new Error('board')
        posts = d.posts
        myName = d.me || ''
        root.querySelectorAll('.board-me b').forEach(function (b) { b.textContent = myName })
        say('')
        render()
      })
      .catch(function () { say(T.errors.offline) })
  }

  // One main button: it opens the form, which then takes its place.
  openBtn.onclick = function () {
    openBtn.hidden = true
    form.hidden = false
    form.querySelector('[name=title]').focus()
  }
  form.querySelector('.board-cancel').onclick = function () {
    form.hidden = true
    openBtn.hidden = false
    openBtn.focus()
  }
  form.onsubmit = function (e) {
    e.preventDefault()
    var go = form.querySelector('[type=submit]')
    var note = form.querySelector('.board-note')
    go.disabled = true
    var v = function (n) { return form.elements.namedItem(n).value }
    send('', { kind: v('kind'), title: v('title'), body: v('body'), website: v('website') }).then(function (r) {
      go.disabled = false
      if (!r.ok) return (note.textContent = errorText(r.error))
      form.reset()
      note.textContent = T.thanksPost
    })
  }

  root.querySelectorAll('.board-sort button').forEach(function (b) {
    b.onclick = function () {
      sort = b.dataset.sort
      root.querySelectorAll('.board-sort button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false') })
      render()
    }
  })

  load()
})()
