(function () {
  document.documentElement.classList.add('js');
  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav-toggle');

  function onScroll() {
    if (!nav) return;
    nav.classList.toggle('scrolled', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('load', onScroll);
  window.addEventListener('hashchange', onScroll);

  function setMenu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    // Single page: every menu link is an in-page jump, so close the menu on tap
    nav.querySelectorAll('.nav-mobile a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
  }

  // Passage plan: the vessel marker travels from the first waypoint to the last.
  // The track is a row on desktop and a column on mobile, so measure it.
  var legs = document.querySelector('.legs');
  function measureRun() {
    if (!legs) return;
    var items = legs.querySelectorAll('li');
    if (items.length < 2) return;
    var a = items[0].getBoundingClientRect();
    var b = items[items.length - 1].getBoundingClientRect();
    legs.style.setProperty('--run-x', Math.round(b.left - a.left) + 'px');
    legs.style.setProperty('--run-y', Math.round(b.top - a.top) + 'px');
  }
  measureRun();
  window.addEventListener('resize', measureRun);
  window.addEventListener('load', measureRun);

  // Reveal on scroll
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }
})();
