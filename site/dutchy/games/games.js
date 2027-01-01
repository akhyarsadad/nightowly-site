/* The games: De or het? and Kick the verb. The questions stand in the page (site/content/dutchy/practice/games.json), Owly comes
   from owly.js. Only the scoreboard talks to a server, the app's AI Worker (worker/src/scores.ts in akhyarsadad/dutchy), and a name
   and a score are sent only when someone presses "Put me on the board". A new game: GAMES here, GAMES in scores.ts, practice_pages.py. */
{
const API = 'https://dutchy-ai.akhyarsadad.workers.dev/v1/scores'
const LEVELS = ['A1', 'A2', 'B1'], ROUND = 10, LIVES = 3
const app = document.getElementById('game'), start = app.querySelector('.gm-start'), game = app.dataset.game
const DATA = JSON.parse(document.getElementById('game-data').textContent), TITLE = app.dataset.title, GO = document.querySelector('.gm-get')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem('dutchy-game-' + k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem('dutchy-game-' + k, JSON.stringify(v)) } catch {} } }
const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const $ = (s, r = play) => r.querySelector(s), all = (s, r = play) => [...r.querySelectorAll(s)]
const play = document.createElement('div')
play.className = 'gm-play'; play.hidden = true; app.append(play)

const CROSS = '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 3L19 19M19 3L3 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
const HEART = '<svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><path d="M11 19L2 10A5.5 5.5 0 0 1 11 4A5.5 5.5 0 0 1 20 10Z" fill="#e25c33"/></svg>'
const BOOT = '<svg viewBox="0 0 96 88" width="92"><path d="M30 2H62V50Q84 52 88 66V76H30Z" fill="#17594a"/><path d="M28 74H90V84H28Z" fill="#241e1b"/><path d="M30 12H62" stroke="#f8b829" stroke-width="6"/><path d="M50 34L62 30M50 44L63 41" stroke="#fff8ea" stroke-width="4" stroke-linecap="round"/></svg>'
// A word that is alive: eyes, feet, and angry eyebrows once it has the class "no".
const tok = (w) => `<span class="tok" lang="nl">${w}<svg class="eyes" viewBox="0 0 38 21" aria-hidden="true"><g fill="#fff8ea" stroke="#241e1b" stroke-width="2.5"><circle cx="11" cy="11" r="8.5"/><circle cx="27" cy="11" r="8.5"/></g><g class="pupil" fill="#241e1b"><circle cx="12" cy="12" r="3.4"/><circle cx="28" cy="12" r="3.4"/></g><path class="lid" d="M1 2L17 8M37 2L21 8" stroke="#241e1b" stroke-width="4" stroke-linecap="round"/></svg><svg class="feet" viewBox="0 0 44 13" aria-hidden="true"><path d="M14 0v9M30 0v9" stroke="#241e1b" stroke-width="4"/><path d="M6 10h10M28 10h10" stroke="#241e1b" stroke-width="5" stroke-linecap="round"/></svg></span>`
// A tab in the background pauses its animations: the timer goes on, so that a round never stops halfway.
const anim = (el, frames, ms, easing = 'ease-out') => calm ? Promise.resolve() : Promise.race([el.animate(frames, { duration: ms, easing, fill: 'forwards' }).finished.catch(() => {}), wait(ms + 150)])
function speech(t, s) {
  t.querySelector('.say')?.remove()
  const b = document.createElement('span'); b.className = 'say'; b.lang = 'en'; b.textContent = s; t.append(b)
  const r = b.getBoundingClientRect(), f = b.closest('.gm-field').getBoundingClientRect()
  if (r.left < f.left + 8) b.style.marginLeft = f.left + 8 - r.left + 'px'
  else if (r.right > f.right - 8) b.style.marginLeft = f.right - 8 - r.right + 'px'
  anim(b, [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], 160)
}

let run = 0, level = Math.min(2, mem.get('level', 0) | 0)
const levels = [...start.querySelectorAll('.gm-levels button')]
const paint = () => levels.forEach((b, i) => b.setAttribute('aria-pressed', i === level))
levels.forEach((b, i) => { b.onclick = () => { level = i; paint() } })
paint()
start.querySelector('.gm-go').onclick = () => round()
start.querySelector('.gm-see').onclick = () => board()

function show(html) {
  play.innerHTML = html
  start.hidden = true; play.hidden = false
  app.scrollIntoView({ block: 'start' })
  const h = $('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) }
  $('.gm-x').onclick = home
}
function home() {
  run++; start.hidden = false; play.hidden = true; play.innerHTML = ''
  app.scrollIntoView({ block: 'start' }); start.querySelector('.gm-go').focus({ preventScroll: true })
}

async function round() {
  mem.set('level', level)
  const me = ++run, L = LEVELS[level], s = { points: 0, ok: 0, lives: LIVES, miss: [] }, worth = 10 * (level + 1)
  const items = game === 'kick'
    ? mix([1, 0].flatMap((k) => mix(DATA[L].filter((x) => x[5] === k)).slice(0, ROUND / 2))).map(([pre, link, sub, verb, rest, kick, en]) => ({ pre, link, sub, verb, rest, kick, en }))
    : mix(['de', 'het'].flatMap((a) => mix(DATA[L][a]).slice(0, ROUND / 2).map(([w, en, rule]) => ({ a, w, en, rule }))))
  show(`<div class="gm-bar"><button type="button" class="gm-x" aria-label="Stop the game">${CROSS}</button><div class="track"><i></i></div><div class="hearts" role="img" aria-label="${LIVES} lives left">${HEART.repeat(LIVES)}</div><div class="pts" aria-label="Points">0</div></div>` + (game === 'kick'
    ? '<div class="gm-field kicks"><div class="sent" lang="nl"></div><p class="eng"></p></div><div class="gm-why" role="status"></div><div class="gm-two"><button type="button" class="kick">Kick it!</button><button type="button" class="leave">Leave it</button></div>'
    : '<div class="gm-field doors"><div class="walk"></div><div class="pair"><button type="button" class="door" data-a="de" aria-label="de"><span class="leaf" lang="nl">de</span></button><button type="button" class="door" data-a="het" aria-label="het"><span class="leaf" lang="nl">het</span></button></div></div><div class="gm-why" role="status"></div>'))
  const mark = (good, title, text = '') => {
    if (good) { s.ok++; s.points += worth } else { s.lives--; all('.hearts svg')[s.lives].classList.add('off'); $('.hearts').setAttribute('aria-label', s.lives + ' lives left') }
    $('.pts').textContent = s.points
    const w = $('.gm-why'); w.className = 'gm-why ' + (good ? 'ok' : 'bad'); w.innerHTML = `<b>${title}</b>${text}`
  }
  for (let i = 0; i < items.length && s.lives; i++) {
    const it = items[i], w = $('.gm-why')
    w.textContent = ''; w.className = 'gm-why'
    const good = await (game === 'kick' ? kick : door)(it, mark)
    if (run !== me) return
    if (!good) s.miss.push(game === 'kick' ? `<b lang="nl">${full(it)}</b><small>${it.en}</small>` : `<b lang="nl">${it.a} ${it.w}</b><small>${it.en}</small>`)
    $('.track i').style.width = (i + 1) / items.length * 100 + '%'
    await wait(good ? (game === 'kick' ? 1500 : 650) : 2700)
    if (run !== me) return
  }
  finish(s)
}
const tap = (map) => new Promise((r) => { for (const [b, v] of map) b.onclick = () => { for (const [x] of map) x.onclick = null; r(v) } })

const RULE = { je: 'Small words on -je take “het”.', heid: 'Words on -heid take “de”.', tie: 'Words on -tie and -teit take “de”.', ing: 'Nearly all longer words on -ing take “de”.' }
async function door(it, mark) {
  const walk = $('.walk'), ds = all('.door')
  ds.forEach((d) => d.classList.remove('open', 'slam'))
  walk.innerHTML = `<div>${tok(it.w)}</div><p class="mean">${it.en}</p>`
  const t = $('.tok')
  anim(t, [{ transform: 'translateY(-90px)' }, { transform: 'none', offset: .7 }, { transform: 'translateY(-12px)', offset: .85 }, { transform: 'none' }], 380)
  const hit = await tap(ds.map((d) => [d, d])), right = ds.find((d) => d.dataset.a === it.a)
  const to = (d) => { const a = t.getBoundingClientRect(), b = d.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(t).transform); return [m.e + b.left + b.width / 2 - a.left - a.width / 2, m.f + b.bottom - a.bottom - 14, Math.min(1, (b.width - 26) / a.width)] }
  const inside = async () => {
    const [x, y, z] = to(right)
    right.classList.add('open')
    await anim(t, [{ transform: `translate(${x}px,${y}px) scale(${z})` }], 420)
    await anim(t, [{ opacity: 0, transform: `translate(${x}px,${y}px) scale(${z * .7})` }], 200)
    right.classList.remove('open')
  }
  if (hit === right) { mark(true, `Yes, <span lang="nl">${it.a} ${it.w}</span>`); await inside(); return true }
  const [x, y] = to(hit)
  hit.classList.add('open')
  await anim(t, [{ transform: `translate(${x * .8}px,${y * .72}px)` }], 330)
  hit.classList.remove('open'); hit.classList.add('slam'); t.classList.add('no'); navigator.vibrate?.(60)
  mark(false, `No, it is <span lang="nl">${it.a} ${it.w}</span>`, it.rule ? RULE[it.rule] || `The last part decides: <span lang="nl">${it.a} ${it.rule}</span>.` : it.a === 'de' ? 'Not sure? Say “de”: most nouns take it.' : 'Learn this one together with its “het”.')
  await anim(t, [{ transform: `translate(${x * .8}px,${y * .72}px)` }, { transform: `translate(${x * .2}px,-30px) rotate(${x < 0 ? 24 : -24}deg)`, offset: .5 }, { transform: 'none' }], 460)
  speech(t, 'Wrong door!')
  await wait(950)
  t.querySelector('.say')?.remove(); t.classList.remove('no')
  await inside()
  return false
}

const line = (...words) => words.filter(Boolean).join(' ') + '.'
const full = (it) => it.kick ? line(it.pre, it.link, it.sub, it.rest, it.verb) : line(it.pre, it.link, it.sub, it.verb, it.rest)
async function kick(it, mark) {
  const box = $('.sent'), f = $('.gm-field'), words = (x) => x ? x.split(' ').map((y) => `<span>${y}</span>`).join('') : ''
  f.querySelector('.boot')?.remove()
  box.innerHTML = `${words(it.pre)}<span class="link">${it.link}</span>${words(it.sub)}${tok(it.verb)}${words(it.rest)}<span class="end" aria-hidden="true"></span>`
  $('.eng').textContent = it.en
  const t = $('.tok'), k = $('.kick'), l = $('.leave'), cap = `<span lang="nl">“${it.link[0].toUpperCase()}${it.link.slice(1)}”</span>`
  k.disabled = l.disabled = false
  anim(t, [{ transform: 'scale(.6)' }, { transform: 'scale(1.08)', offset: .7 }, { transform: 'none' }], 300)
  const did = await tap([[k, 1], [l, 0]]), good = did === it.kick
  k.disabled = l.disabled = true
  if (did && !calm) {
    const a = t.getBoundingClientRect(), b = f.getBoundingClientRect(), B = document.createElement('div')
    B.className = 'boot'; B.innerHTML = BOOT; B.style.left = a.left - b.left - 86 + 'px'; B.style.top = a.top - b.top - 40 + 'px'; f.append(B)
    await anim(B, [{ opacity: 1, transform: 'translate(-40px,10px) rotate(46deg)' }, { opacity: 1, transform: 'translate(-50px,0) rotate(62deg)', offset: .5 }, { opacity: 1, transform: 'translate(6px,0) rotate(-12deg)' }], 420, 'ease-in')
    navigator.vibrate?.(good ? 30 : 80)
    const hit = { opacity: 1, transform: 'translate(6px,0) rotate(-12deg)' }
    anim(B, good ? [hit, { opacity: 0, transform: 'translate(-30px,-10px) rotate(20deg)' }] : [hit, { opacity: 1, transform: 'translate(-60px,-90px) rotate(-200deg)', offset: .6 }, { opacity: 0, transform: 'translate(-120px,120px) rotate(-420deg)' }], good ? 260 : 800)
  }
  const fly = async (ms, hop) => {
    const a = t.getBoundingClientRect(); $('.end')?.remove(); box.append(t)
    const b = t.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top, turn = hop > 50 ? 'rotate(360deg)' : ''
    await anim(t, [{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${Math.min(0, y) - hop}px) ${turn}`, offset: .55 }, { transform: `translate(0,0) ${turn}`, offset: .85 }, { transform: 'translateY(-9px)', offset: .93 }, { transform: 'none' }], ms)
  }
  if (good && did) { mark(true, 'Goal!', `${cap} kicks the verb to the end.`); await fly(700, 110); return true }
  if (!did && !good) {
    t.classList.add('no'); mark(false, 'It wanted to go', `${cap} kicks the verb to the end.`); speech(t, 'Hey, kick me!')
    await anim(t, [0, -14, 0, -14, 0].map((y) => ({ transform: `translateY(${y}px)` })), 700)
    await wait(300)
    t.querySelector('.say')?.remove(); t.classList.remove('no')
    await fly(800, 30)
    return false
  }
  $('.end').style.visibility = 'hidden'
  if (good) { mark(true, 'Right, leave it', `${cap} never kicks the verb to the end.`); speech(t, 'Thank you!'); await anim(t, [{ transform: 'none' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], 320); return true }
  t.classList.add('no'); mark(false, 'It won’t move', `${cap} never kicks the verb to the end.`); speech(t, 'No! I stay here.')
  await anim(t, ['none', 'translateX(7px) skewX(-12deg)', 'rotate(-6deg)', 'rotate(6deg)', 'rotate(-6deg)', 'rotate(6deg)', 'none'].map((transform) => ({ transform })), 800)
  return false
}

const BAR = `<div class="gm-bar"><button type="button" class="gm-x" aria-label="Back to the start of the game">${CROSS}</button></div>`
const SAY = { name_length: 'Use 2 to 16 letters.', name_signs: 'Only letters, numbers and spaces, and no address or phone number.', name_blocked: 'Please choose another name.', name_taken: 'Somebody already plays with this name. Choose another one.', daily_limit: 'That was a lot of scores for one day. Try again tomorrow.' }
function finish(s) {
  const perfect = s.ok === ROUND, mood = !s.lives ? 'oops' : perfect ? 'cheer' : 'happy'
  show(`${BAR}<div class="gm-end ${s.lives ? '' : 'out'}"><svg viewBox="${OWLY[mood].vb}" aria-hidden="true">${OWLY[mood].h}</svg><div><p class="big">${s.points}</p><h2>${!s.lives ? 'Out of lives' : perfect ? 'Not one wrong' : `${s.ok} of ${ROUND} right`}</h2></div></div>
  ${s.points ? `<form class="gm-form" novalidate><label for="gm-name">Name on the scoreboard</label><input id="gm-name" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Stroopwafel7" value="${esc(mem.get('name', ''))}" aria-describedby="gm-hint">
  <div class="news-trap" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  <p class="gm-hint" id="gm-hint" role="status">Everyone can see it, so a nickname is best. <a href="${app.dataset.privacy}">Privacy</a></p><button class="go" type="submit">Put me on the board</button></form><p class="gm-mid"><button type="button" class="lk gm-again">Play again</button></p>`
    : '<p class="gm-mid"><button type="button" class="go gm-again">Play again</button></p>'}
  ${s.miss.length ? `<div class="gm-miss"><h3>What went wrong</h3>${s.miss.map((m) => `<p>${m}</p>`).join('')}</div>` : ''}`)
  $('.gm-again').onclick = () => round()
  const f = $('form')
  if (f) f.onsubmit = async (e) => {
    e.preventDefault()
    const name = $('#gm-name').value.trim().replace(/\s+/g, ' '), hint = $('#gm-hint'), b = $('.go', f), me = run
    const no = (m) => { hint.textContent = m; hint.className = 'gm-hint err'; b.disabled = false; $('#gm-name').focus() }
    if ([...name].length < 2) return no(SAY.name_length)
    b.disabled = true
    let player = mem.get('player', '')
    if (!player) { player = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''); mem.set('player', player) }
    let d
    try { d = await (await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game, points: s.points, name, player, website: $('[name=website]').value }) })).json() } catch {}
    if (run !== me) return
    if (!d?.ok || !d.week) return no(SAY[d?.error] || 'The scoreboard does not answer. Try again in a minute.')
    mem.set('name', name)
    board(d, s.points)
  }
}

async function board(d, points) {
  const me = ++run
  show(`${BAR}<h2>Scoreboard</h2><p class="gm-sub">${TITLE} The best score of each player.</p>
  <div class="gm-seg"><button type="button">This week</button><button type="button">All time</button></div><div class="gm-rows" role="status"><p class="gm-hint">One moment.</p></div>
  <p class="gm-mid"><button type="button" class="go gm-again">Play${points ? ' again' : ''}</button>${points ? '<button type="button" class="lk gm-share">Share my score</button>' : ''}</p>`)
  const box = GO.cloneNode(true); box.hidden = false; play.append(box)
  $('.gm-again').onclick = () => points ? round() : home()
  // The cloned button needs the page's own way to the app (a window with a code on a computer): the first one has it.
  $('a', box).addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); GO.querySelector('a').click() })
  const share = $('.gm-share')
  if (share) share.onclick = () => {
    const text = `I have ${points} points in ${TITLE} Can you beat me?`, url = location.origin + location.pathname
    if (navigator.share) navigator.share({ text, url }).catch(() => {})
    else navigator.clipboard?.writeText(text + ' ' + url).then(() => { share.textContent = 'Copied'; setTimeout(() => { share.textContent = 'Share my score' }, 2000) }, () => {})
  }
  const tabs = all('.gm-seg button')
  const draw = (i) => {
    const b = i ? d.all : d.week, row = (r, n) => `<li${r.me ? ' class="me"' : ''}><i>${n}</i><span>${esc(r.name)}</span><b>${Number(r.points)}</b></li>`
    tabs.forEach((t, j) => t.setAttribute('aria-pressed', i === j))
    $('.gm-rows').innerHTML = b.top.length ? `<ol>${b.top.map((r, n) => row(r, n + 1)).join('')}${b.rank > b.top.length ? row({ me: 1, name: mem.get('name', 'You'), points: b.points }, b.rank) : ''}</ol>` : `<p class="gm-empty">${i ? 'Nobody' : 'Nobody this week'} yet. The first place is free.</p>`
  }
  tabs.forEach((t, i) => { t.onclick = () => d && draw(i) })
  tabs[0].setAttribute('aria-pressed', true); tabs[1].setAttribute('aria-pressed', false)
  if (!d) {
    const player = mem.get('player', '')
    try { d = await (await fetch(`${API}?game=${game}${player ? '&player=' + player : ''}`)).json() } catch {}
    if (run !== me) return
    if (!d?.ok || !d.week) { d = null; $('.gm-rows').innerHTML = '<p class="gm-empty">The scoreboard does not answer. Try again in a minute.</p>'; return }
  }
  draw(0)
}
}
