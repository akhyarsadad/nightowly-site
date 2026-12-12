/* Header menu: below 900px the links sit behind one Menu button. Without
   JavaScript the links simply stay in view (the .js class is what hides them). */
(function () {
  var d = document, root = d.documentElement;
  var btn = d.querySelector('.menu-btn'), nav = d.getElementById('site-nav');
  if (!btn || !nav) return;
  root.classList.add('js');
  function set(open, focus) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('open', open);
    if (!open && focus) btn.focus();
  }
  btn.addEventListener('click', function () {
    set(btn.getAttribute('aria-expanded') !== 'true');
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      set(false, true);
    }
  });
  d.addEventListener('click', function (e) {
    if (btn.getAttribute('aria-expanded') !== 'true') return;
    var a = e.target.closest && e.target.closest('a');
    if ((a && nav.contains(a)) || !(nav.contains(e.target) || btn.contains(e.target))) set(false);
  });
  var mq = window.matchMedia('(min-width: 900px)');
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () {
    set(false);
  });
})();
