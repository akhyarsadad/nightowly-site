/* Theme switch. The head script already set data-theme before paint (stored
   choice, else the system setting). Here: the button, the stored choice, and
   following the system while no choice is stored. */
(function () {
  var d = document, root = d.documentElement, KEY = 'nightowly-theme';
  var btn = d.querySelector('.theme-btn');
  if (!btn) return;
  function stored() {
    try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : null; }
    catch (e) { return null; }
  }
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  function paint(t, fixed) {
    root.setAttribute('data-theme', t);
    btn.setAttribute('aria-label', btn.getAttribute(t === 'dark' ? 'data-to-light' : 'data-to-dark'));
    var m = d.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < m.length; i++) {
      var own = m[i].getAttribute('data-t');
      m[i].media = !fixed && !root.hasAttribute('data-default') ? '(prefers-color-scheme: ' + own + ')' : own === t ? 'all' : 'not all';
    }
  }
  btn.hidden = false;
  paint(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', !!stored());
  btn.addEventListener('click', function () {
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, t); } catch (e) {}
    paint(t, true);
  });
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () {
    if (!stored() && !root.hasAttribute('data-default')) paint(mq.matches ? 'dark' : 'light', false);
  });
})();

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
