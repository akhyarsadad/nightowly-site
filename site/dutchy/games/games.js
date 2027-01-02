/* The games: De or het? and Kick the verb. The questions stand in the page (site/content/dutchy/practice/games.json), Owly comes
   from owly.js. Only the scoreboard talks to a server, the app's AI Worker (worker/src/scores.ts in akhyarsadad/dutchy), and a name
   and a score are sent only when someone has typed a name and pressed "Play with this name". A new game: GAMES here, GAMES in scores.ts, practice_pages.py. */
{
const API = 'https://dutchy-ai.akhyarsadad.workers.dev/v1/scores'
const LEVELS = ['A1', 'A2', 'B1'], SECONDS = 60, LIVES = 3
const app = document.getElementById('game'), start = app.querySelector('.gm-start'), game = app.dataset.game
const DATA = JSON.parse(document.getElementById('game-data').textContent), TITLE = app.dataset.title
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
start.querySelector('.gm-go').onclick = () => askName(round)

function show(html) {
  play.innerHTML = html
  start.hidden = true; play.hidden = false
  app.scrollIntoView({ block: 'start', behavior: 'instant' })
  const h = $('h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }) }
  $('.gm-x').onclick = home
}
function home() {
  run++; start.hidden = false; play.hidden = true; play.innerHTML = ''
  app.scrollIntoView({ block: 'start', behavior: 'instant' }); start.querySelector('.gm-go').focus({ preventScroll: true })
}

// A round lasts one minute (the owner, 2 Jan 2027: "game give time 1 minute") and the next word comes straight away, also after a
// mistake ("there delay if answered wrong. fix this"): what went wrong stays in the line under the field and on the last screen.
async function round() {
  mem.set('level', level)
  const me = ++run, L = LEVELS[level], s = { points: 0, ok: 0, lives: LIVES, miss: [] }, worth = 10 * (level + 1)
  const all_ = game === 'kick'
    ? DATA[L].map(([pre, link, sub, verb, rest, kick, en]) => ({ pre, link, sub, verb, rest, kick, en }))
    : null
  // As many de words as het words, or "always de" would win.
  const deck = () => mix(all_ || ['de', 'het'].flatMap((a) => mix(DATA[L][a]).slice(0, Math.min(DATA[L].de.length, DATA[L].het.length)).map(([w, en, rule]) => ({ a, w, en, rule }))))
  let cards = [], last
  const next = () => { if (!cards.length) { cards = deck(); if (cards[0] === last) cards.push(cards.shift()) } return last = cards.shift() }
  show(`<div class="gm-bar"><button type="button" class="gm-x" aria-label="Stop the game">${CROSS}</button><div class="sec" role="timer" aria-label="Seconds left">${SECONDS}</div><div class="track" aria-hidden="true"><i></i></div><div class="hearts" role="img" aria-label="${LIVES} lives left">${HEART.repeat(LIVES)}</div><div class="pts" aria-label="Points">0</div></div>` + (game === 'kick'
    ? '<div class="gm-field kicks"><div class="sent" lang="nl"></div><p class="eng"></p></div><div class="gm-why" role="status"></div><div class="gm-two"><button type="button" class="kick">Kick it!</button><button type="button" class="leave">Leave it</button></div>'
    : '<div class="gm-field doors"><div class="walk"></div><div class="pair"><button type="button" class="door" data-a="de" aria-label="de"><span class="leaf" lang="nl">de</span></button><button type="button" class="door" data-a="het" aria-label="het"><span class="leaf" lang="nl">het</span></button></div></div><div class="gm-why" role="status"></div>'))
  const mark = (good, title, text = '') => {
    if (good) { s.ok++; s.points += worth } else { s.lives--; all('.hearts svg')[s.lives].classList.add('off'); $('.hearts').setAttribute('aria-label', s.lives + ' lives left') }
    $('.pts').textContent = s.points
    const w = $('.gm-why'); w.className = 'gm-why ' + (good ? 'ok' : 'bad'); w.innerHTML = `<b>${title}</b>${text}`
  }
  const end = performance.now() + SECONDS * 1000
  let ring
  const over = new Promise((r) => { ring = r })
  const clock = setInterval(() => {
    if (run !== me) return clearInterval(clock)
    const left = Math.max(0, end - performance.now())
    $('.sec').textContent = Math.ceil(left / 1000)
    $('.sec').classList.toggle('low', left <= 10000)
    $('.track i').style.width = left / SECONDS / 10 + '%'
    if (!left) { clearInterval(clock); ring(null) }
  }, 200)
  while (s.lives && performance.now() < end) {
    const it = next(), good = await (game === 'kick' ? kick : door)(it, mark, over)
    if (run !== me) return
    if (good === null) break
    if (!good) s.miss.push(game === 'kick' ? `<b lang="nl">${full(it)}</b><small>${it.en}</small>` : `<b lang="nl">${it.a} ${it.w}</b><small>${it.en}${it.rule ? `. ${rule(it)}` : ''}</small>`)
  }
  clearInterval(clock)
  if (s.lives) {
    all('.gm-two button, .door').forEach((b) => { b.disabled = true })
    const w = $('.gm-why'); w.className = 'gm-why ok'; w.innerHTML = '<b>Time’s up!</b>'
  }
  await wait(900)
  if (run === me) finish(s)
}
// What is tapped, or null when the minute is over.
const tap = (map, over) => Promise.race([over, new Promise((r) => { for (const [b, v] of map) b.onclick = () => { for (const [x] of map) x.onclick = null; r(v) } })])

const RULE = { je: 'Small words on -je take “het”.', heid: 'Words on -heid take “de”.', tie: 'Words on -tie and -teit take “de”.', ing: 'Nearly all longer words on -ing take “de”.' }
const rule = (it) => RULE[it.rule] || `The last part decides: <span lang="nl">${it.a} ${it.rule}</span>.`
async function door(it, mark, over) {
  const walk = $('.walk'), ds = all('.door')
  ds.forEach((d) => d.classList.remove('open', 'slam'))
  $('.gm-field').querySelectorAll('.say').forEach((x) => x.remove())
  walk.innerHTML = `<div>${tok(it.w)}</div><p class="mean">${it.en}</p>`
  const t = $('.tok')
  anim(t, [{ transform: 'translateY(-90px)' }, { transform: 'none', offset: .7 }, { transform: 'translateY(-12px)', offset: .85 }, { transform: 'none' }], 260)
  const hit = await tap(ds.map((d) => [d, d]), over), right = ds.find((d) => d.dataset.a === it.a)
  if (!hit) return null
  const a = t.getBoundingClientRect(), b = hit.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(t).transform)
  const x = m.e + b.left + b.width / 2 - a.left - a.width / 2, y = m.f + b.bottom - a.bottom - 14, z = Math.min(1, (b.width - 26) / a.width)
  hit.classList.add('open')
  if (hit === right) {
    mark(true, `Yes, <span lang="nl">${it.a} ${it.w}</span>`)
    await Promise.all([anim(t, [{ transform: 'none', opacity: 1 }, { transform: `translate(${x}px,${y}px) scale(${z})`, opacity: 1, offset: .7 }, { transform: `translate(${x}px,${y}px) scale(${z * .7})`, opacity: 0 }], 320), wait(250)])
    return true
  }
  // The word bounces off the wrong door.
  navigator.vibrate?.(60); t.classList.add('no')
  mark(false, `No, it is <span lang="nl">${it.a} ${it.w}</span>`, it.rule ? rule(it) : it.a === 'de' ? 'Not sure? Say “de”: most nouns take it.' : 'Learn this one together with its “het”.')
  setTimeout(() => { hit.classList.remove('open'); hit.classList.add('slam') }, 170)
  await Promise.all([anim(t, [{ transform: 'none' }, { transform: `translate(${x * .8}px,${y * .72}px)`, offset: .4 }, { transform: `translate(${x * .2}px,-30px) rotate(${x < 0 ? 24 : -24}deg)`, offset: .75 }, { transform: 'none' }], 420), wait(350)])
  return false
}

const line = (...words) => words.filter(Boolean).join(' ') + '.'
const full = (it) => it.kick ? line(it.pre, it.link, it.sub, it.rest, it.verb) : line(it.pre, it.link, it.sub, it.verb, it.rest)
async function kick(it, mark, over) {
  const box = $('.sent'), f = $('.gm-field'), words = (x) => x ? x.split(' ').map((y) => `<span>${y}</span>`).join('') : ''
  f.querySelector('.boot')?.remove()
  box.innerHTML = `${words(it.pre)}<span class="link">${it.link}</span>${words(it.sub)}${tok(it.verb)}${words(it.rest)}<span class="end" aria-hidden="true"></span>`
  $('.eng').textContent = it.en
  const t = $('.tok'), k = $('.kick'), l = $('.leave'), cap = `<span lang="nl">“${it.link[0].toUpperCase()}${it.link.slice(1)}”</span>`
  k.disabled = l.disabled = false
  anim(t, [{ transform: 'scale(.6)' }, { transform: 'scale(1.08)', offset: .7 }, { transform: 'none' }], 200)
  const did = await tap([[k, 1], [l, 0]], over), good = did === it.kick
  if (did === null) return null
  k.disabled = l.disabled = true
  if (did && !calm) {
    const a = t.getBoundingClientRect(), b = f.getBoundingClientRect(), B = document.createElement('div')
    B.className = 'boot'; B.innerHTML = BOOT; B.style.left = a.left - b.left - 86 + 'px'; B.style.top = a.top - b.top - 40 + 'px'; f.append(B)
    await anim(B, [{ opacity: 1, transform: 'translate(-40px,10px) rotate(46deg)' }, { opacity: 1, transform: 'translate(-50px,0) rotate(62deg)', offset: .5 }, { opacity: 1, transform: 'translate(6px,0) rotate(-12deg)' }], 170, 'ease-in')
    navigator.vibrate?.(good ? 30 : 80)
    const hit = { opacity: 1, transform: 'translate(6px,0) rotate(-12deg)' }
    anim(B, good ? [hit, { opacity: 0, transform: 'translate(-30px,-10px) rotate(20deg)' }] : [hit, { opacity: 1, transform: 'translate(-60px,-90px) rotate(-200deg)', offset: .6 }, { opacity: 0, transform: 'translate(-120px,120px) rotate(-420deg)' }], good ? 200 : 450)
  }
  const fly = async (ms, hop) => {
    const a = t.getBoundingClientRect(); $('.end')?.remove(); box.append(t)
    const b = t.getBoundingClientRect(), x = a.left - b.left, y = a.top - b.top, turn = hop > 50 ? 'rotate(360deg)' : ''
    await anim(t, [{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${Math.min(0, y) - hop}px) ${turn}`, offset: .55 }, { transform: `translate(0,0) ${turn}`, offset: .85 }, { transform: 'translateY(-9px)', offset: .93 }, { transform: 'none' }], ms)
  }
  if (good && did) { mark(true, 'Goal!', `${cap} kicks the verb to the end.`); await Promise.all([fly(380, 80), wait(350)]); return true }
  if (!did && !good) {
    t.classList.add('no'); mark(false, 'It wanted to go', `${cap} kicks the verb to the end.`); speech(t, 'Hey, kick me!')
    await Promise.all([anim(t, [0, -14, 0, -14, 0].map((y) => ({ transform: `translateY(${y}px)` })), 420), wait(400)])
    return false
  }
  $('.end').style.visibility = 'hidden'
  if (good) { mark(true, 'Right, leave it', `${cap} never kicks the verb to the end.`); speech(t, 'Thank you!'); await Promise.all([anim(t, [{ transform: 'none' }, { transform: 'translateY(-16px)' }, { transform: 'none' }], 300), wait(350)]); return true }
  t.classList.add('no'); mark(false, 'It won’t move', `${cap} never kicks the verb to the end.`); speech(t, 'No! I stay.')
  await Promise.all([anim(t, ['none', 'translateX(7px) skewX(-12deg)', 'rotate(-6deg)', 'rotate(6deg)', 'none'].map((transform) => ({ transform })), did && !calm ? 280 : 400), wait(280)])
  return false
}

const BAR = `<div class="gm-bar"><button type="button" class="gm-x" aria-label="Back to the start of the game">${CROSS}</button></div>`
const SAY = { name_length: 'A name has 2 to 16 letters.', name_signs: 'Letters, numbers and spaces work here. Please leave out addresses and phone numbers.', name_blocked: 'Could you pick another name?', name_taken: 'Somebody already plays with this name. Could you pick another one?', daily_limit: 'That was a lot of scores for one day. The scoreboard is open again tomorrow.' }
const post = async (more) => {
  let player = mem.get('player', '')
  if (!player) { player = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join(''); mem.set('player', player) }
  try { return await (await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ game, player, ...more }) })).json() } catch { return null }
}

// The name comes first (the owner, 2 Jan 2027: "the name ask after klik start"); "Play again" goes on with the same one.
let who = null, trap = ''
function askName(go, error) {
  const me = ++run, after = go !== round
  show(`${BAR}<h2>What’s your name?</h2><form class="gm-form" novalidate><label for="gm-name">Your name on the scoreboard</label><input id="gm-name" type="text" maxlength="16" autocomplete="off" spellcheck="false" placeholder="Stroopwafel7" value="${esc(who || mem.get('name', ''))}" aria-describedby="gm-hint gm-note">
  <div class="news-trap" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
  <p class="gm-hint" id="gm-hint" role="status"></p><p class="gm-hint" id="gm-note">${after ? 'Your score goes' : 'After the round your score goes'} on the scoreboard with this name, where everyone can see it. A nickname works well. <a href="${app.dataset.privacy}">Privacy</a></p><button class="go" type="submit">${after ? 'Put me on the board' : 'Play with this name'}</button></form>
  <p class="gm-mid"><button type="button" class="lk gm-skip">${after ? 'Not now' : 'Play without a name'}</button></p>`)
  const f = $('form'), input = $('#gm-name'), hint = $('#gm-hint'), b = $('.go', f)
  const no = (m) => { hint.textContent = m; hint.className = 'gm-hint err'; b.disabled = false; input.focus() }
  if (error) no(error); else (input.value ? b : input).focus({ preventScroll: true })
  $('.gm-skip').onclick = () => { who = null; go() }
  f.onsubmit = async (e) => {
    e.preventDefault()
    const name = input.value.trim().replace(/\s+/g, ' ')
    if ([...name].length < 2) return no(SAY.name_length)
    b.disabled = true
    trap = $('[name=website]').value
    // No answer within two seconds: play, the name is checked again with the score.
    const d = await Promise.race([post({ check: true, name }), wait(2000)])
    if (run !== me) return
    if (d && !d.ok && SAY[d.error]) return no(SAY[d.error])
    who = name; mem.set('name', name); go()
  }
}

function finish(s) {
  const me = ++run, o = OWLY[!s.lives ? 'oops' : s.ok && !s.miss.length ? 'cheer' : 'happy'], send = who && s.points
  show(`${BAR}<div class="gm-end ${s.lives ? '' : 'out'}"><svg viewBox="${o.vb}" aria-hidden="true">${o.h}</svg><div><p class="big">${s.points}</p><h2>${s.ok} right${s.lives ? ' in 1 minute' : ', 3 wrong'}</h2></div></div>
  <p class="gm-rank" role="status">${send ? 'Your score is on its way to the scoreboard.' : ''}</p>
  <p class="gm-mid"><button type="button" class="go gm-again">Play again</button>${s.points ? `<button type="button" class="lk gm-more">${send ? 'Share my score' : 'Put my score on the board'}</button>` : ''}</p>
  ${s.miss.length ? `<div class="gm-miss"><h3>Good to remember</h3>${s.miss.map((m) => `<p>${m}</p>`).join('')}</div>` : ''}`)
  $('.gm-again').onclick = () => round()
  const more = $('.gm-more'), rank = $('.gm-rank')
  if (!send) { if (more) more.onclick = () => askName(() => finish(s)); return }
  more.onclick = () => {
    const text = `I have ${s.points} points in ${TITLE} Can you beat me?`, url = location.origin + location.pathname
    if (navigator.share) navigator.share({ text, url }).catch(() => {})
    else navigator.clipboard?.writeText(text + ' ' + url).then(() => { more.textContent = 'Copied'; setTimeout(() => { more.textContent = 'Share my score' }, 2000) }, () => {})
  }
  const put = async () => {
    const d = await post({ points: s.points, name: who, website: trap })
    if (d?.ok && d.week) { scores = d; draw(0) }
    if (run !== me) return
    if (d?.ok && d.week) rank.textContent = `${who}, you’re number ${d.week.rank || 1} this week.`
    else if (/^name_/.test(d?.error)) askName(() => finish(s), SAY[d.error])
    else if (d?.error === 'daily_limit') rank.textContent = SAY.daily_limit
    else { rank.innerHTML = 'The scoreboard isn’t answering right now. <button type="button" class="lk">Try again</button>'; $('button', rank).onclick = () => { rank.textContent = 'Your score is on its way to the scoreboard.'; put() } }
  }
  put()
}

// The scoreboard stands in the page beside the game, all the time (the owner, 2 Jan 2027: "put scoreboard beside the game itself").
const side = document.getElementById('board'), rows = $('.gm-rows', side), tabs = all('.gm-seg button', side)
let scores = null
function draw(i) {
  const b = i ? scores.all : scores.week, row = (r, n) => `<li${r.me ? ' class="me"' : ''}><i>${n}</i><span>${esc(r.name)}</span><b>${Number(r.points)}</b></li>`
  tabs.forEach((t, j) => t.setAttribute('aria-pressed', i === j))
  rows.innerHTML = b.top.length ? `<ol>${b.top.map((r, n) => row(r, n + 1)).join('')}${b.rank > b.top.length ? row({ me: 1, name: mem.get('name', 'You'), points: b.points }, b.rank) : ''}</ol>` : `<p class="gm-empty">Nobody is here yet${i ? '' : ' this week'}, so the first place is free. Play a round and take it.</p>`
}
tabs.forEach((t, i) => { t.onclick = () => scores && draw(i) })
async function load() {
  rows.innerHTML = '<p class="gm-empty">One moment.</p>'
  const player = mem.get('player', '')
  let d
  try { d = await (await fetch(`${API}?game=${game}${player ? '&player=' + player : ''}`)).json() } catch {}
  if (scores) return // somebody's own score came in first
  if (d?.ok && d.week) { scores = d; return draw(0) }
  rows.innerHTML = '<p class="gm-empty">The scoreboard isn’t loading right now. You can play, and try again in a minute.</p><button type="button" class="lk">Try again</button>'
  $('button', rows).onclick = load
}
load()
}
