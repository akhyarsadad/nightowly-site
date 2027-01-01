{
/* The moving picture of each game: what the word does when you are wrong. 300 x 160 units. It plays once when it comes into
   view and again under the pointer, so nothing moves for more than five seconds. */
const C={ink:'#241e1b',o:'#e25c33',y:'#f8b829',b:'#2042a4',p:'#f8ecd4',g:'#17594a',w:'#fff8ea'}
const eyes=(x,y,mad)=>`<g transform="translate(${x} ${y})"><circle cx="-8" cy="0" r="8" fill="${C.w}" stroke="${C.ink}" stroke-width="2.5"/><circle cx="8" cy="0" r="8" fill="${C.w}" stroke="${C.ink}" stroke-width="2.5"/><circle cx="-7" cy="1" r="3.2" fill="${C.ink}"/><circle cx="9" cy="1" r="3.2" fill="${C.ink}"/>${mad?`<path d="M-17-9L-2-4M17-9L2-4" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`:''}</g>`
const T=(x,y,s,size=22,fill=C.ink)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Gabarito,sans-serif" font-weight="700" font-size="${size}" fill="${fill}">${s}</text>`
// a word that is alive: box centred on x, standing on y
const W=(x,y,s,w,fill=C.o,mad=0)=>`<g><path d="M${x-10} ${y-3}v4M${x+10} ${y-3}v4" stroke="${C.ink}" stroke-width="4"/><path d="M${x-17} ${y}h11M${x+6} ${y}h11" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><rect x="${x-w/2}" y="${y-39}" width="${w}" height="36" rx="8" fill="${fill}"/>${T(x,y-14,s,22,fill===C.b||fill===C.g?'#fff':C.ink)}${eyes(x,y-42,mad)}</g>`
const A=(name,inner,o='')=>`<g style="transform-box:fill-box;transform-origin:${o||'50% 100%'};animation:${name} 4s both">${inner}</g>`
const K={}
const key=(n,css)=>K[n]=`@keyframes ${n}{${css}}`
const boot=`<path d="M30 2H62V50Q84 52 88 66V76H30Z" fill="${C.g}"/><path d="M28 74H90V84H28Z" fill="${C.ink}"/><path d="M30 12H62" stroke="${C.y}" stroke-width="6"/><path d="M50 34L62 30M50 44L63 41" stroke="${C.w}" stroke-width="4" stroke-linecap="round"/>`
const floor=(y)=>`<rect y="${y}" width="300" height="${160-y}" fill="${C.ink}"/>`
key('dh','0%,12%{transform:translate(0,0)}30%{transform:translate(-62px,0)}36%{transform:translate(-62px,0)}46%{transform:translate(-4px,-26px) rotate(14deg)}54%,62%{transform:translate(6px,0)}80%,94%{transform:translate(64px,0) scale(.9)}100%{transform:translate(0,0)}')
key('dhd','0%,30%{transform:none}33%{transform:translate(-4px,0)}36%{transform:translate(4px,0)}39%,100%{transform:none}')
key('kb','0%,8%{transform:translate(-30px,14px) rotate(24deg)}18%,24%{transform:translate(10px,0) rotate(-8deg)}34%{transform:translate(-40px,-12px) rotate(50deg)}46%,100%{transform:translate(-60px,20px) rotate(40deg)}')
key('kw','0%,17%{transform:none}20%{transform:translate(5px,0) skewX(-9deg)}25%{transform:translate(0,0)}30%{transform:rotate(-5deg)}36%{transform:rotate(5deg)}42%{transform:rotate(-5deg)}48%,100%{transform:none}')
key('ks','0%,26%{opacity:0;transform:scale(.6)}31%,82%{opacity:1;transform:none}90%,100%{opacity:0}')
const arch=(x,f,s,a)=>{const d=`<path d="M${x-37} 138V78a37 37 0 0 1 74 0v60z" fill="${f}" stroke="${C.ink}" stroke-width="6"/>${T(x,104,s,30,f===C.b?'#fff':C.ink)}<circle cx="${x+25}" cy="112" r="4.500" fill="${f===C.b?C.y:C.ink}"/>`;return a?A(a,d):d}
const wheel=(x)=>`<circle cx="${x}" cy="118" r="19" fill="none" stroke="${C.ink}" stroke-width="5"/><circle cx="${x}" cy="118" r="3.500" fill="${C.ink}"/>`
const SCENES={
'de-het':[C.p,floor(138)+arch(58,C.b,'de','dhd')+arch(242,C.y,'het')+A('dh',W(150,135,'huis',66,C.o))],
kick:[C.y,floor(138)+A('kw',W(172,135,'ben',70,C.o,1))+A('ks',`<path d="M206 42l10 20 12-20z" fill="${C.ink}"/><rect x="176" y="10" width="112" height="36" rx="10" fill="${C.ink}"/>${T(232,35,'No! I stay.',19,'#fff')}`,'20% 100%')+A('kb',`<g transform="translate(46 50)">${boot}</g>`,'40% 0%')]}
document.head.append(Object.assign(document.createElement('style'), { textContent: Object.values(K).join('\n') }))
for (const box of document.querySelectorAll('[data-gm]')) {
  const [ground, inner] = SCENES[box.dataset.gm], calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const draw = (still) => { box.innerHTML = `<svg viewBox="0 0 300 160" aria-hidden="true"${still ? ' class="still"' : ''}><rect width="300" height="160" fill="${ground}"/>${inner}</svg>` }
  draw(true)
  if (calm) continue
  let at = 0
  const play = () => { if (Date.now() - at > 4200) { at = Date.now(); draw(false) } }
  new IntersectionObserver((seen, io) => { if (seen.some((s) => s.isIntersecting)) { io.disconnect(); play() } }, { threshold: 0.6 }).observe(box)
  ;(box.closest('a') || box).addEventListener('pointerenter', play)
}
}
